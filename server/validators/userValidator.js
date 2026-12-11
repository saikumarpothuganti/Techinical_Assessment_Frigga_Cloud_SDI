const { body, param } = require('express-validator');
const { ROLES } = require('../utils/constants');

const updateUserValidator = [
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),
  body('jobTitle')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Job title cannot exceed 100 characters'),
  body('bio')
    .optional()
    .trim()
    .isLength({ max: 400 })
    .withMessage('Bio cannot exceed 400 characters'),
  body('avatarColor')
    .optional()
    .matches(/^#[0-9A-Fa-f]{6}$/)
    .withMessage('Avatar color must be a valid hex color'),
  body('role')
    .optional()
    .isIn(Object.values(ROLES))
    .withMessage('Invalid user role'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
];

const changePasswordValidator = [
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 6, max: 128 })
    .withMessage('New password must be at least 6 characters'),
];

module.exports = {
  updateUserValidator,
  changePasswordValidator,
};
