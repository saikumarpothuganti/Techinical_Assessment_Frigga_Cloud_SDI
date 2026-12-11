const { body, param } = require('express-validator');
const { PROJECT_STATUSES, ROLES } = require('../utils/constants');

const createProjectValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Project name is required')
    .isLength({ min: 2, max: 120 })
    .withMessage('Project name must be between 2 and 120 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters'),
  body('status')
    .optional()
    .isIn(PROJECT_STATUSES)
    .withMessage('Invalid project status'),
  body('startDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid start date'),
  body('dueDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid due date'),
  body('managerId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid manager ID'),
];

const updateProjectValidator = [
  param('id').isMongoId().withMessage('Invalid project ID'),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Project name cannot be empty')
    .isLength({ min: 2, max: 120 })
    .withMessage('Project name must be between 2 and 120 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters'),
  body('status')
    .optional()
    .isIn(PROJECT_STATUSES)
    .withMessage('Invalid project status'),
  body('startDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid start date'),
  body('dueDate').optional({ values: 'null' }).isISO8601().withMessage('Invalid due date'),
];

const addMemberValidator = [
  param('id').isMongoId().withMessage('Invalid project ID'),
  body('userId').isMongoId().withMessage('Valid user ID is required'),
  body('role')
    .optional()
    .isIn([ROLES.PROJECT_MANAGER, ROLES.DEVELOPER])
    .withMessage('Member role must be PROJECT_MANAGER or DEVELOPER'),
];

module.exports = {
  createProjectValidator,
  updateProjectValidator,
  addMemberValidator,
};
