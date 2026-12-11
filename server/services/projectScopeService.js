const Project = require('../models/Project');
const { isAdmin } = require('../utils/permissions');

const getAccessibleProjectFilter = (user) => {
  if (isAdmin(user)) {
    return {};
  }
  return {
    $or: [{ owner: user._id }, { 'members.user': user._id }],
  };
};

const getAccessibleProjectIds = async (user) => {
  const filter = getAccessibleProjectFilter(user);
  const projects = await Project.find(filter).select('_id').lean();
  return projects.map((p) => p._id);
};

module.exports = {
  getAccessibleProjectFilter,
  getAccessibleProjectIds,
};
