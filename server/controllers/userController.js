const User = require('../models/User');
const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../utils/constants');
const { logActivity } = require('../services/activityService');
const { escapeRegex } = require('../utils/regex');

const getUsers = asyncHandler(async (req, res) => {
  const { search, role } = req.query;
  const filter = {};

  if (req.user.role !== ROLES.ADMIN) {
    filter.isActive = true;
  }
  if (role && role !== 'ALL') {
    filter.role = role;
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { jobTitle: regex }];
  }

  const users = await User.find(filter)
    .select('name email role jobTitle bio avatarColor isActive createdAt')
    .sort({ name: 1 })
    .lean();

  res.status(200).json({
    success: true,
    users,
  });
});

const getUserById = asyncHandler(async (req, res, next) => {
  const isSelf = req.user._id.toString() === req.params.id;
  if (!isSelf && req.user.role !== ROLES.ADMIN) {
    return next(new AppError('You are not authorized to view this user profile.', 403));
  }

  const user = await User.findById(req.params.id).lean();
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  const assignedTasks = await Task.find({ assignedTo: user._id })
    .populate('project', 'name status')
    .sort({ dueDate: 1, createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    user,
    assignedTasks,
  });
});

const updateUser = asyncHandler(async (req, res, next) => {
  const isSelf = req.user._id.toString() === req.params.id;
  const isAdminUser = req.user.role === ROLES.ADMIN;

  if (!isSelf && !isAdminUser) {
    return next(new AppError('You are not authorized to update this profile.', 403));
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  const { name, jobTitle, bio, avatarColor, role, isActive } = req.body;

  if (name !== undefined) user.name = name;
  if (jobTitle !== undefined) user.jobTitle = jobTitle;
  if (bio !== undefined) user.bio = bio;
  if (avatarColor !== undefined) user.avatarColor = avatarColor;

  // Only ADMIN may change role or active status
  if ((role !== undefined || isActive !== undefined) && !isAdminUser) {
    return next(new AppError('Only administrators can change user roles or account status.', 403));
  }

  if (isAdminUser) {
    if (role !== undefined) user.role = role;
    if (isActive !== undefined) {
      if (isSelf && isActive === false) {
        return next(new AppError('Administrators cannot deactivate their own account.', 400));
      }
      user.isActive = isActive;
    }
  }

  await user.save();

  await logActivity({
    user: req.user._id,
    action: 'USER_UPDATED',
    entityType: 'USER',
    entityId: user._id,
    description: `Updated profile for ${user.name}`,
  });

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    user,
  });
});

const updateUserPassword = asyncHandler(async (req, res, next) => {
  if (req.user._id.toString() !== req.params.id) {
    return next(new AppError('You can only change your own password.', 403));
  }

  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.params.id).select('+password');

  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return next(new AppError('Current password is incorrect.', 400));
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully',
  });
});

module.exports = {
  getUsers,
  getUserById,
  updateUser,
  updateUserPassword,
};
