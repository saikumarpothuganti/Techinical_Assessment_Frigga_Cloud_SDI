const Issue = require('../models/Issue');
const Project = require('../models/Project');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { isProjectMember, canManageProject, canModifyIssue, extractId } = require('../utils/permissions');
const { getAccessibleProjectIds } = require('../services/projectScopeService');
const { logActivity } = require('../services/activityService');
const { escapeRegex } = require('../utils/regex');

const populateIssue = (query) =>
  query
    .populate('project', 'name status owner members')
    .populate('reportedBy', 'name email role avatarColor')
    .populate('assignedTo', 'name email role avatarColor');

const getIssues = asyncHandler(async (req, res, next) => {
  const { project, severity, status, search, page = 1, limit = 25 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));

  const accessibleIds = await getAccessibleProjectIds(req.user);

  const filter = {
    project: { $in: accessibleIds },
  };

  if (project) {
    if (!accessibleIds.some((id) => id.toString() === project)) {
      return next(new AppError('You are not authorized to access issues for this project.', 403));
    }
    filter.project = project;
  }

  if (severity && severity !== 'ALL') filter.severity = severity;
  if (status && status !== 'ALL') filter.status = status;

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const [issues, total] = await Promise.all([
    populateIssue(
      Issue.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
    ).lean(),
    Issue.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    issues,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

const createIssue = asyncHandler(async (req, res, next) => {
  const { title, description, project: projectId, assignedTo, severity, status } = req.body;

  const project = await Project.findById(projectId);
  if (!project) {
    return next(new AppError('Project not found.', 404));
  }

  if (!isProjectMember(req.user, project)) {
    return next(new AppError('Only project members can report issues for this project.', 403));
  }

  if (assignedTo) {
    if (!canManageProject(req.user, project)) {
      return next(new AppError('Only project managers or admins can assign issues on creation.', 403));
    }
    const isAssigneeInProject =
      extractId(project.owner) === assignedTo.toString() ||
      project.members.some((m) => extractId(m.user) === assignedTo.toString());
    if (!isAssigneeInProject) {
      return next(new AppError('Assignee must be a member of the project.', 400));
    }
  }

  const issue = await Issue.create({
    title,
    description,
    project: project._id,
    reportedBy: req.user._id,
    assignedTo: assignedTo || null,
    severity: severity || 'MEDIUM',
    status: status || 'OPEN',
  });

  await logActivity({
    user: req.user._id,
    project: project._id,
    action: 'ISSUE_REPORTED',
    entityType: 'ISSUE',
    entityId: issue._id,
    description: `Reported ${issue.severity} issue "${issue.title}" in "${project.name}"`,
  });

  const populated = await populateIssue(Issue.findById(issue._id)).lean();

  res.status(201).json({
    success: true,
    message: 'Issue reported successfully',
    issue: populated,
  });
});

const getIssueById = asyncHandler(async (req, res, next) => {
  const issue = await populateIssue(Issue.findById(req.params.id)).lean();
  if (!issue) {
    return next(new AppError('Issue not found.', 404));
  }

  if (!isProjectMember(req.user, issue.project)) {
    return next(new AppError('You are not authorized to view this issue.', 403));
  }

  res.status(200).json({
    success: true,
    issue,
  });
});

const updateIssue = asyncHandler(async (req, res, next) => {
  const issue = await Issue.findById(req.params.id);
  if (!issue) {
    return next(new AppError('Issue not found.', 404));
  }

  const project = await Project.findById(issue.project);
  if (!project || !canModifyIssue(req.user, issue, project)) {
    return next(new AppError('You do not have permission to update this issue.', 403));
  }

  const { title, description, assignedTo, severity, status, resolutionNotes } = req.body;

  if (assignedTo !== undefined) {
    if (!canManageProject(req.user, project)) {
      return next(new AppError('Only project managers or admins can assign issues.', 403));
    }
    if (assignedTo) {
      const isAssigneeInProject =
        extractId(project.owner) === assignedTo.toString() ||
        project.members.some((m) => extractId(m.user) === assignedTo.toString());
      if (!isAssigneeInProject) {
        return next(new AppError('Assignee must be a member of the project.', 400));
      }
      issue.assignedTo = assignedTo;
    } else {
      issue.assignedTo = null;
    }
  }

  if (title !== undefined) issue.title = title;
  if (description !== undefined) issue.description = description;
  if (severity !== undefined) issue.severity = severity;
  if (status !== undefined) issue.status = status;
  if (resolutionNotes !== undefined) issue.resolutionNotes = resolutionNotes;

  await issue.save();

  await logActivity({
    user: req.user._id,
    project: project._id,
    action: 'ISSUE_UPDATED',
    entityType: 'ISSUE',
    entityId: issue._id,
    description: `Updated issue "${issue.title}" (${issue.status})`,
  });

  const populated = await populateIssue(Issue.findById(issue._id)).lean();

  res.status(200).json({
    success: true,
    message: 'Issue updated successfully',
    issue: populated,
  });
});

const updateIssueStatus = asyncHandler(async (req, res, next) => {
  const { status, resolutionNotes } = req.body;
  const issue = await Issue.findById(req.params.id);
  if (!issue) {
    return next(new AppError('Issue not found.', 404));
  }

  const project = await Project.findById(issue.project);
  if (!project || !canModifyIssue(req.user, issue, project)) {
    return next(new AppError('You do not have permission to change this issue status.', 403));
  }

  issue.status = status;
  if (resolutionNotes !== undefined) {
    issue.resolutionNotes = resolutionNotes;
  }

  await issue.save();

  await logActivity({
    user: req.user._id,
    project: project._id,
    action: 'ISSUE_STATUS_CHANGED',
    entityType: 'ISSUE',
    entityId: issue._id,
    description: `Marked issue "${issue.title}" as ${status}`,
  });

  const populated = await populateIssue(Issue.findById(issue._id)).lean();

  res.status(200).json({
    success: true,
    message: 'Issue status updated',
    issue: populated,
  });
});

const deleteIssue = asyncHandler(async (req, res, next) => {
  const issue = await Issue.findById(req.params.id);
  if (!issue) {
    return next(new AppError('Issue not found.', 404));
  }

  const project = await Project.findById(issue.project);
  if (!project || !canManageProject(req.user, project)) {
    return next(new AppError('Only project managers or admins can delete issues.', 403));
  }

  await Issue.deleteOne({ _id: issue._id });

  await logActivity({
    user: req.user._id,
    project: project._id,
    action: 'ISSUE_DELETED',
    entityType: 'ISSUE',
    entityId: issue._id,
    description: `Deleted issue "${issue.title}"`,
  });

  res.status(200).json({
    success: true,
    message: 'Issue deleted successfully',
  });
});

module.exports = {
  getIssues,
  createIssue,
  getIssueById,
  updateIssue,
  updateIssueStatus,
  deleteIssue,
};
