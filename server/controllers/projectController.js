const Project = require('../models/Project');
const Task = require('../models/Task');
const Issue = require('../models/Issue');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../utils/constants');
const { isProjectMember, canManageProject, extractId } = require('../utils/permissions');
const { getAccessibleProjectFilter } = require('../services/projectScopeService');
const { logActivity } = require('../services/activityService');
const { escapeRegex } = require('../utils/regex');

const populateProjectQuery = (query) =>
  query
    .populate('owner', 'name email role jobTitle avatarColor')
    .populate('members.user', 'name email role jobTitle avatarColor');

const getProjects = asyncHandler(async (req, res) => {
  const { search, status, page = 1, limit = 12 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));

  const scopeFilter = getAccessibleProjectFilter(req.user);
  const conditions = [scopeFilter];

  if (status && status !== 'ALL') {
    conditions.push({ status });
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    conditions.push({ $or: [{ name: regex }, { description: regex }] });
  }

  const finalFilter = conditions.length > 1 ? { $and: conditions } : scopeFilter;

  const [projects, total] = await Promise.all([
    populateProjectQuery(
      Project.find(finalFilter)
        .sort({ updatedAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
    ).lean(),
    Project.countDocuments(finalFilter),
  ]);

  // Attach task progress counts per project
  const projectIds = projects.map((p) => p._id);
  const taskCounts = await Task.aggregate([
    { $match: { project: { $in: projectIds } } },
    {
      $group: {
        _id: '$project',
        totalTasks: { $sum: 1 },
        completedTasks: {
          $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] },
        },
      },
    },
  ]);

  const countMap = new Map(taskCounts.map((c) => [c._id.toString(), c]));
  const enriched = projects.map((p) => {
    const counts = countMap.get(p._id.toString()) || { totalTasks: 0, completedTasks: 0 };
    const progress =
      counts.totalTasks > 0 ? Math.round((counts.completedTasks / counts.totalTasks) * 100) : 0;
    return {
      ...p,
      totalTasks: counts.totalTasks,
      completedTasks: counts.completedTasks,
      progress,
    };
  });

  res.status(200).json({
    success: true,
    projects: enriched,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

const createProject = asyncHandler(async (req, res, next) => {
  const { name, description, status, startDate, dueDate, managerId, memberIds } = req.body;

  let ownerId = req.user._id;
  if (managerId && req.user.role === ROLES.ADMIN) {
    const manager = await User.findById(managerId);
    if (!manager) {
      return next(new AppError('Selected project manager does not exist.', 404));
    }
    ownerId = manager._id;
  }

  const members = [
    {
      user: ownerId,
      role: ROLES.PROJECT_MANAGER,
    },
  ];

  if (Array.isArray(memberIds)) {
    for (const mid of memberIds) {
      if (mid && mid.toString() !== ownerId.toString() && !members.some((m) => m.user.toString() === mid.toString())) {
        members.push({ user: mid, role: ROLES.DEVELOPER });
      }
    }
  }

  const project = await Project.create({
    name,
    description: description || '',
    owner: ownerId,
    members,
    status: status || 'ACTIVE',
    startDate: startDate || new Date(),
    dueDate: dueDate || null,
  });

  await logActivity({
    user: req.user._id,
    project: project._id,
    action: 'PROJECT_CREATED',
    entityType: 'PROJECT',
    entityId: project._id,
    description: `Created project "${project.name}"`,
  });

  const populated = await populateProjectQuery(Project.findById(project._id)).lean();

  res.status(201).json({
    success: true,
    message: 'Project created successfully',
    project: {
      ...populated,
      totalTasks: 0,
      completedTasks: 0,
      progress: 0,
    },
  });
});

const getProjectById = asyncHandler(async (req, res, next) => {
  const project = await populateProjectQuery(Project.findById(req.params.id)).lean();

  if (!project) {
    return next(new AppError('Project not found.', 404));
  }

  if (!isProjectMember(req.user, project)) {
    return next(new AppError('You are not authorized to view this project.', 403));
  }

  const [tasks, issues] = await Promise.all([
    Task.find({ project: project._id })
      .populate('assignedTo', 'name email role avatarColor')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .lean(),
    Issue.find({ project: project._id })
      .populate('reportedBy', 'name email')
      .populate('assignedTo', 'name email role avatarColor')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  res.status(200).json({
    success: true,
    project: {
      ...project,
      totalTasks,
      completedTasks,
      progress,
    },
    tasks,
    issues,
  });
});

const updateProject = asyncHandler(async (req, res, next) => {
  const project = await Project.findById(req.params.id);

  if (!project) {
    return next(new AppError('Project not found.', 404));
  }

  if (!canManageProject(req.user, project)) {
    return next(new AppError('You do not have permission to update this project.', 403));
  }

  const { name, description, status, startDate, dueDate, owner } = req.body;
  if (name !== undefined) project.name = name;
  if (description !== undefined) project.description = description;
  if (status !== undefined) project.status = status;
  if (startDate !== undefined) project.startDate = startDate;
  if (dueDate !== undefined) project.dueDate = dueDate;

  if (owner && req.user.role === ROLES.ADMIN) {
    const newOwner = await User.findById(owner);
    if (!newOwner) {
      return next(new AppError('Specified project manager not found.', 404));
    }
    project.owner = newOwner._id;
    const existsInMembers = project.members.some((m) => extractId(m.user) === newOwner._id.toString());
    if (!existsInMembers) {
      project.members.push({ user: newOwner._id, role: ROLES.PROJECT_MANAGER });
    }
  }

  await project.save();

  await logActivity({
    user: req.user._id,
    project: project._id,
    action: 'PROJECT_UPDATED',
    entityType: 'PROJECT',
    entityId: project._id,
    description: `Updated project "${project.name}"`,
  });

  const populated = await populateProjectQuery(Project.findById(project._id)).lean();

  res.status(200).json({
    success: true,
    message: 'Project updated successfully',
    project: populated,
  });
});

const deleteProject = asyncHandler(async (req, res, next) => {
  const project = await Project.findById(req.params.id);

  if (!project) {
    return next(new AppError('Project not found.', 404));
  }

  if (!canManageProject(req.user, project)) {
    return next(new AppError('You do not have permission to delete this project.', 403));
  }

  await Promise.all([
    Task.deleteMany({ project: project._id }),
    Issue.deleteMany({ project: project._id }),
    Project.deleteOne({ _id: project._id }),
  ]);

  await logActivity({
    user: req.user._id,
    project: null,
    action: 'PROJECT_DELETED',
    entityType: 'PROJECT',
    entityId: project._id,
    description: `Deleted project "${project.name}"`,
  });

  res.status(200).json({
    success: true,
    message: 'Project and related tasks/issues deleted successfully',
  });
});

const getProjectMembers = asyncHandler(async (req, res, next) => {
  const project = await populateProjectQuery(Project.findById(req.params.id)).lean();

  if (!project) {
    return next(new AppError('Project not found.', 404));
  }

  if (!isProjectMember(req.user, project)) {
    return next(new AppError('You are not authorized to view members of this project.', 403));
  }

  const tasks = await Task.find({ project: project._id }).select('title status priority assignedTo').lean();

  const membersWithAssignments = project.members.map((member) => {
    const uid = extractId(member.user);
    const assignedTasks = tasks.filter((t) => extractId(t.assignedTo) === uid);
    return {
      ...member,
      assignedTasksCount: assignedTasks.length,
      completedTasksCount: assignedTasks.filter((t) => t.status === 'COMPLETED').length,
      assignedTasks,
    };
  });

  res.status(200).json({
    success: true,
    owner: project.owner,
    members: membersWithAssignments,
  });
});

const addProjectMember = asyncHandler(async (req, res, next) => {
  const { userId, role = ROLES.DEVELOPER } = req.body;
  const project = await Project.findById(req.params.id);

  if (!project) {
    return next(new AppError('Project not found.', 404));
  }

  if (!canManageProject(req.user, project)) {
    return next(new AppError('You do not have permission to manage project members.', 403));
  }

  const userToAdd = await User.findById(userId);
  if (!userToAdd || !userToAdd.isActive) {
    return next(new AppError('User not found or inactive.', 404));
  }

  const existingIndex = project.members.findIndex((m) => extractId(m.user) === userId.toString());
  if (existingIndex !== -1) {
    project.members[existingIndex].role = role;
  } else {
    project.members.push({ user: userToAdd._id, role });
  }

  await project.save();

  await logActivity({
    user: req.user._id,
    project: project._id,
    action: 'MEMBER_ADDED',
    entityType: 'MEMBER',
    entityId: userToAdd._id,
    description: `Added ${userToAdd.name} (${role}) to "${project.name}"`,
  });

  const populated = await populateProjectQuery(Project.findById(project._id)).lean();

  res.status(200).json({
    success: true,
    message: 'Project member updated successfully',
    members: populated.members,
  });
});

const removeProjectMember = asyncHandler(async (req, res, next) => {
  const { id, userId } = req.params;
  const project = await Project.findById(id);

  if (!project) {
    return next(new AppError('Project not found.', 404));
  }

  if (!canManageProject(req.user, project)) {
    return next(new AppError('You do not have permission to remove project members.', 403));
  }

  if (extractId(project.owner) === userId) {
    return next(new AppError('Cannot remove the project owner from the project.', 400));
  }

  const beforeCount = project.members.length;
  project.members = project.members.filter((m) => extractId(m.user) !== userId);

  if (project.members.length === beforeCount) {
    return next(new AppError('User is not a member of this project.', 404));
  }

  await project.save();

  const removedUser = await User.findById(userId).select('name').lean();
  await logActivity({
    user: req.user._id,
    project: project._id,
    action: 'MEMBER_REMOVED',
    entityType: 'MEMBER',
    entityId: userId,
    description: `Removed ${removedUser ? removedUser.name : 'member'} from "${project.name}"`,
  });

  const populated = await populateProjectQuery(Project.findById(project._id)).lean();

  res.status(200).json({
    success: true,
    message: 'Member removed from project',
    members: populated.members,
  });
});

module.exports = {
  getProjects,
  createProject,
  getProjectById,
  updateProject,
  deleteProject,
  getProjectMembers,
  addProjectMember,
  removeProjectMember,
};
