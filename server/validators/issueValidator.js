const { body, param } = require('express-validator');
const { ISSUE_SEVERITIES, ISSUE_STATUSES } = require('../utils/constants');

const createIssueValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Issue title is required')
    .isLength({ min: 3, max: 160 })
    .withMessage('Issue title must be between 3 and 160 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Issue description is required')
    .isLength({ max: 3000 })
    .withMessage('Issue description cannot exceed 3000 characters'),
  body('project').isMongoId().withMessage('Valid project ID is required'),
  body('assignedTo').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid assignee user ID'),
  body('severity')
    .optional()
    .isIn(ISSUE_SEVERITIES)
    .withMessage('Invalid issue severity'),
  body('status')
    .optional()
    .isIn(ISSUE_STATUSES)
    .withMessage('Invalid issue status'),
];

const updateIssueValidator = [
  param('id').isMongoId().withMessage('Invalid issue ID'),
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Issue title cannot be empty')
    .isLength({ min: 3, max: 160 })
    .withMessage('Issue title must be between 3 and 160 characters'),
  body('description')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Issue description cannot be empty')
    .isLength({ max: 3000 })
    .withMessage('Issue description cannot exceed 3000 characters'),
  body('assignedTo').optional({ values: 'null' }).isMongoId().withMessage('Invalid assignee user ID'),
  body('severity')
    .optional()
    .isIn(ISSUE_SEVERITIES)
    .withMessage('Invalid issue severity'),
  body('status')
    .optional()
    .isIn(ISSUE_STATUSES)
    .withMessage('Invalid issue status'),
  body('resolutionNotes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Resolution notes cannot exceed 1000 characters'),
];

const updateIssueStatusValidator = [
  param('id').isMongoId().withMessage('Invalid issue ID'),
  body('status').isIn(ISSUE_STATUSES).withMessage('Valid issue status is required'),
  body('resolutionNotes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Resolution notes cannot exceed 1000 characters'),
];

module.exports = {
  createIssueValidator,
  updateIssueValidator,
  updateIssueStatusValidator,
};
