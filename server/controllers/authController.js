const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken, sendAuthCookie, clearAuthCookie } = require('../utils/token');
const { ROLES } = require('../utils/constants');

const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, jobTitle } = req.body;

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  // Public registration always assigns DEVELOPER role to prevent privilege escalation
  const user = await User.create({
    name,
    email,
    password,
    role: ROLES.DEVELOPER,
    jobTitle: jobTitle || 'Software Developer',
  });

  const token = signToken(user._id);
  sendAuthCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    token,
    user,
  });
});

const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !user.isActive) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const token = signToken(user._id);
  sendAuthCookie(res, token);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    token,
    user: user.toJSON(),
  });
});

const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
};
