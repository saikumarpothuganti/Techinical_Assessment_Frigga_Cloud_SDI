const Task = require('../models/Task');
const Project = require('../models/Project');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const {
  isProjectMember,
  canManageProject,
  canCreateTask,
  canModifyTask,
  canUpdateTaskStatus,
  extractId,
} = require('../utils/permissions');
const { getAccessibleProjectIds } = require('../services/projectScopeService');
const { logActivity } = require('../services/activityService');
const { escapeRegex } = require('../utils/regex');

const populateTask = (query) =>
  query
    .populate('project', 'name status owner members')
    .populate('assignedTo', 'name email role avatarColor')
    .populate('createdBy', 'name email role');

const getTasks = asyncHandler(async (req, res, next) => {
  const { project, status, priority, assignedTo, search, page = 1, limit = 50 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));

  const accessibleIds = await getAccessibleProjectIds(req.user);

  const filter = {
    project: { $in: accessibleIds },
  };

  if (project) {
    if (!accessibleIds.some((id) => id.toString() === project)) {
      return next(new AppError('You are not authorized to access tasks for this project.', 403));
    }
    filter.project = project;
  }

  if (status && status !== 'ALL') filter.status = status;
  if (priority && priority !== 'ALL') filter.priority = priority;
  if (assignedTo && assignedTo !== 'ALL') filter.assignedTo = assignedTo;

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const [tasks, total] = await Promise.all([
    populateTask(
      Task.find(filter)
        .sort({ position: 1, createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
    ).lean(),
    Task.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    tasks,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

const createTask = asyncHandler(async (req, res, next) => {
  const { title, description, project: projectId, assignedTo, priority, status, dueDate } = req.body;

  const project = await Project.findById(projectId);
  if (!project) {
    return next(new AppError('Project not found.', 404));
  }

  if (!canCreateTask(req.user, project)) {
    return next(new AppError('You do not have permission to create tasks in this project.', 403));
  }

  if (assignedTo) {
    const isAssigneeInProject =
      extractId(project.owner) === assignedTo.toString() ||
      project.members.some((m) => extractId(m.user) === assignedTo.toString());
    if (!isAssigneeInProject) {
      return next(new AppError('Assignee must be a member of the project.', 400));
    }
  }

  const task = await Task.create({
    title,
    description: description || '',
    project: project._id,
    assignedTo: assignedTo || null,
    createdBy: req.user._id,
    priority: priority || 'MEDIUM',
    status: status || 'TODO',
    dueDate: dueDate || null,
  });

  await logActivity({
    user: req.user._id,
    project: project._id,
    action: 'TASK_CREATED',
    entityType: 'TASK',
    entityId: task._id,
    description: `Created task "${task.title}" in "${project.name}"`,
  });

  const populated = await populateTask(Task.findById(task._id)).lean();

  res.status(201).json({
    success: true,
    message: 'Task created successfully',
    task: populated,
  });
});

const getTaskById = asyncHandler(async (req, res, next) => {
  const task = await populateTask(Task.findById(req.params.id)).lean();
  if (!task) {
    return next(new AppError('Task not found.', 404));
  }

  if (!isProjectMember(req.user, task.project)) {
    return next(new AppError('You are not authorized to view this task.', 403));
  }

  res.status(200).json({
    success: true,
    task,
  });
});

const updateTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    return next(new AppError('Task not found.', 404));
  }

  const project = await Project.findById(task.project);
  if (!project) {
    return next(new AppError('Associated project not found.', 404));
  }

  if (!canModifyTask(req.user, task, project)) {
    return next(new AppError('You do not have permission to edit this task.', 403));
  }

  const { title, description, assignedTo, priority, status, dueDate } = req.body;

  if (assignedTo !== undefined && assignedTo !== null && assignedTo !== '') {
    const isAssigneeInProject =
      extractId(project.owner) === assignedTo.toString() ||
      project.members.some((m) => extractId(m.user) === assignedTo.toString());
    if (!isAssigneeInProject) {
      return next(new AppError('Assignee must be a member of the project.', 400));
    }
    task.assignedTo = assignedTo;
  } else if (assignedTo === null || assignedTo === '') {
    task.assignedTo = null;
  }

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (priority !== undefined) task.priority = priority;
  if (status !== undefined) task.status = status;
  if (dueDate !== undefined) task.dueDate = dueDate;

  await task.save();

  await logActivity({
    user: req.user._id,
    project: project._id,
    action: 'TASK_UPDATED',
    entityType: 'TASK',
    entityId: task._id,
    description: `Updated task "${task.title}"`,
  });

  const populated = await populateTask(Task.findById(task._id)).lean();

  res.status(200).json({
    success: true,
    message: 'Task updated successfully',
    task: populated,
  });
});

const updateTaskStatus = asyncHandler(async (req, res, next) => {
  const { status, position } = req.body;
  const task = await Task.findById(req.params.id);

  if (!task) {
    return next(new AppError('Task not found.', 404));
  }

  const project = await Project.findById(task.project);
  if (!project) {
    return next(new AppError('Associated project not found.', 404));
  }

  if (!canUpdateTaskStatus(req.user, task, project)) {
    return next(
      new AppError('You are only allowed to update status for tasks assigned to you or projects you manage.', 403)
    );
  }

  const previousStatus = task.status;
  task.status = status;
  if (position !== undefined) {
    task.position = position;
  }

  await task.save();

  if (previousStatus !== status) {
    await logActivity({
      user: req.user._id,
      project: project._id,
      action: 'TASK_STATUS_CHANGED',
      entityType: 'TASK',
      entityId: task._id,
      description: `Moved "${task.title}" from ${previousStatus} to ${status}`,
    });
  }

  const populated = await populateTask(Task.findById(task._id)).lean();

  res.status(200).json({
    success: true,
    message: 'Task status updated',
    task: populated,
  });
});

const deleteTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    return next(new AppError('Task not found.', 404));
  }

  const project = await Project.findById(task.project);
  if (!project || !canModifyTask(req.user, task, project)) {
    return next(new AppError('You do not have permission to delete this task.', 403));
  }

  await Task.deleteOne({ _id: task._id });

  await logActivity({
    user: req.user._id,
    project: project._id,
    action: 'TASK_DELETED',
    entityType: 'TASK',
    entityId: task._id,
    description: `Deleted task "${task.title}"`,
  });

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
  });
});

module.exports = {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
};
