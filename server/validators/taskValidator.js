const { body, param } = require('express-validator');
const { TASK_PRIORITIES, TASK_STATUSES } = require('../utils/constants');

const createTaskValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Task title is required')
    .isLength({ min: 2, max: 160 })
    .withMessage('Task title must be between 2 and 160 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 3000 })
    .withMessage('Task description cannot exceed 3000 characters'),
  body('project').isMongoId().withMessage('Valid project ID is required'),
  body('assignedTo').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid assignee user ID'),
  body('priority')
    .optional()
    .isIn(TASK_PRIORITIES)
    .withMessage('Invalid task priority'),
  body('status')
    .optional()
    .isIn(TASK_STATUSES)
    .withMessage('Invalid task status'),
  body('dueDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid due date'),
];

const updateTaskValidator = [
  param('id').isMongoId().withMessage('Invalid task ID'),
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Task title cannot be empty')
    .isLength({ min: 2, max: 160 })
    .withMessage('Task title must be between 2 and 160 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 3000 })
    .withMessage('Task description cannot exceed 3000 characters'),
  body('assignedTo').optional({ values: 'null' }).isMongoId().withMessage('Invalid assignee user ID'),
  body('priority')
    .optional()
    .isIn(TASK_PRIORITIES)
    .withMessage('Invalid task priority'),
  body('status')
    .optional()
    .isIn(TASK_STATUSES)
    .withMessage('Invalid task status'),
  body('dueDate').optional({ values: 'null' }).isISO8601().withMessage('Invalid due date'),
];

const updateTaskStatusValidator = [
  param('id').isMongoId().withMessage('Invalid task ID'),
  body('status').isIn(TASK_STATUSES).withMessage('Valid task status is required'),
  body('position').optional().isNumeric().withMessage('Position must be a number'),
];

module.exports = {
  createTaskValidator,
  updateTaskValidator,
  updateTaskStatusValidator,
};
