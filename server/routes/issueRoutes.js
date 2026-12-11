const express = require('express');
const { param } = require('express-validator');
const {
  getIssues,
  createIssue,
  getIssueById,
  updateIssue,
  updateIssueStatus,
  deleteIssue,
} = require('../controllers/issueController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createIssueValidator,
  updateIssueValidator,
  updateIssueStatusValidator,
} = require('../validators/issueValidator');

const router = express.Router();

router.use(protect);

router.route('/').get(getIssues).post(createIssueValidator, validate, createIssue);

router
  .route('/:id')
  .get([param('id').isMongoId().withMessage('Invalid issue ID')], validate, getIssueById)
  .put(updateIssueValidator, validate, updateIssue)
  .delete([param('id').isMongoId().withMessage('Invalid issue ID')], validate, deleteIssue);

router.patch('/:id/status', updateIssueStatusValidator, validate, updateIssueStatus);

module.exports = router;
