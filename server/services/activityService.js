const Activity = require('../models/Activity');

const logActivity = async ({ user, project = null, action, entityType = 'PROJECT', entityId = null, description }) => {
  try {
    return await Activity.create({
      user,
      project,
      action,
      entityType,
      entityId,
      description,
    });
  } catch (error) {
    // Activity logging should not break primary mutations
    return null;
  }
};

module.exports = {
  logActivity,
};
