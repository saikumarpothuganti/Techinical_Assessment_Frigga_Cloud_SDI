const Project = require('../models/Project');
const Task = require('../models/Task');
const Issue = require('../models/Issue');
const Activity = require('../models/Activity');
const { getAccessibleProjectFilter, getAccessibleProjectIds } = require('./projectScopeService');
const { TASK_STATUSES } = require('../utils/constants');

const getDashboardStats = async (user) => {
  const projectFilter = getAccessibleProjectFilter(user);
  const projects = await Project.find(projectFilter)
    .select('name status dueDate startDate owner members')
    .populate('owner', 'name email')
    .sort({ updatedAt: -1 })
    .lean();

  const projectIds = projects.map((p) => p._id);
  const now = new Date();

  const [tasks, openIssuesCount, issueSeverityGroups] = await Promise.all([
    Task.find({ project: { $in: projectIds } }).select('project status priority dueDate').lean(),
    Issue.countDocuments({ project: { $in: projectIds }, status: { $in: ['OPEN', 'IN_PROGRESS'] } }),
    Issue.aggregate([
      { $match: { project: { $in: projectIds }, status: { $in: ['OPEN', 'IN_PROGRESS'] } } },
      { $group: { _id: '$severity', count: { $sum: 1 } } },
    ]),
  ]);

  const statusDistribution = TASK_STATUSES.reduce((acc, st) => {
    acc[st] = 0;
    return acc;
  }, {});

  const projectTaskStats = {};
  let completedTasks = 0;
  let pendingTasks = 0;
  let overdueTasks = 0;

  for (const task of tasks) {
    statusDistribution[task.status] = (statusDistribution[task.status] || 0) + 1;

    const pid = task.project.toString();
    if (!projectTaskStats[pid]) {
      projectTaskStats[pid] = { total: 0, completed: 0 };
    }
    projectTaskStats[pid].total += 1;

    if (task.status === 'COMPLETED') {
      completedTasks += 1;
      projectTaskStats[pid].completed += 1;
    } else {
      pendingTasks += 1;
      if (task.dueDate && new Date(task.dueDate) < now) {
        overdueTasks += 1;
      }
    }
  }

  const projectProgress = projects.slice(0, 6).map((project) => {
    const pid = project._id.toString();
    const counts = projectTaskStats[pid] || { total: 0, completed: 0 };
    const progress = counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0;
    return {
      _id: project._id,
      name: project.name,
      status: project.status,
      dueDate: project.dueDate,
      totalTasks: counts.total,
      completedTasks: counts.completed,
      progress,
    };
  });

  const activeProjects = projects.filter((p) => p.status === 'ACTIVE').length;

  return {
    totalProjects: projects.length,
    activeProjects,
    totalTasks: tasks.length,
    completedTasks,
    pendingTasks,
    overdueTasks,
    openIssues: openIssuesCount,
    taskStatusDistribution: statusDistribution,
    openIssuesBySeverity: issueSeverityGroups.reduce((acc, g) => {
      acc[g._id] = g.count;
      return acc;
    }, {}),
    projectProgress,
  };
};

const getRecentActivities = async (user, limit = 12) => {
  const projectIds = await getAccessibleProjectIds(user);
  return Activity.find({
    $or: [{ project: { $in: projectIds } }, { user: user._id }],
  })
    .populate('user', 'name email role avatarColor')
    .populate('project', 'name')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
};

module.exports = {
  getDashboardStats,
  getRecentActivities,
};
