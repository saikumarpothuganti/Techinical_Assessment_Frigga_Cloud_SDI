const { ROLES } = require('./constants');

const extractId = (entity) => {
  if (!entity) return null;
  if (typeof entity === 'string') return entity;
  if (entity._id) return entity._id.toString();
  return entity.toString();
};

const isAdmin = (user) => Boolean(user && user.role === ROLES.ADMIN);

const isProjectOwner = (user, project) => {
  if (!user || !project) return false;
  return extractId(project.owner) === extractId(user._id || user.id);
};

const getMemberEntry = (user, project) => {
  if (!user || !project || !Array.isArray(project.members)) return null;
  const userId = extractId(user._id || user.id);
  return project.members.find((m) => extractId(m.user) === userId) || null;
};

const isProjectMember = (user, project) => {
  return isAdmin(user) || isProjectOwner(user, project) || Boolean(getMemberEntry(user, project));
};

const canManageProject = (user, project) => {
  if (!user || !project) return false;
  if (isAdmin(user)) return true;
  if (isProjectOwner(user, project)) return true;
  if (user.role === ROLES.PROJECT_MANAGER) {
    const member = getMemberEntry(user, project);
    return Boolean(member && member.role === ROLES.PROJECT_MANAGER);
  }
  return false;
};

const canModifyTask = (user, task, project) => {
  if (!user || !task || !project) return false;
  if (canManageProject(user, project)) return true;
  return false;
};

const canUpdateTaskStatus = (user, task, project) => {
  if (!user || !task || !project) return false;
  if (canManageProject(user, project)) return true;
  const userId = extractId(user._id || user.id);
  return isProjectMember(user, project) && extractId(task.assignedTo) === userId;
};

const canModifyIssue = (user, issue, project) => {
  if (!user || !issue || !project) return false;
  if (canManageProject(user, project)) return true;
  const userId = extractId(user._id || user.id);
  const isReporter = extractId(issue.reportedBy) === userId;
  const isAssignee = extractId(issue.assignedTo) === userId;
  return isProjectMember(user, project) && (isReporter || isAssignee);
};

const canCreateTask = (user, project) => {
  if (!user || !project) return false;
  if (isAdmin(user)) return true;
  if (isProjectOwner(user, project)) return true;
  if (user.role === ROLES.PROJECT_MANAGER) {
    const member = getMemberEntry(user, project);
    return Boolean(member && member.role === ROLES.PROJECT_MANAGER);
  }
  // DEVELOPER members can also create tasks
  return isProjectMember(user, project);
};

module.exports = {
  extractId,
  isAdmin,
  isProjectOwner,
  getMemberEntry,
  isProjectMember,
  canManageProject,
  canCreateTask,
  canModifyTask,
  canUpdateTaskStatus,
  canModifyIssue,
};
