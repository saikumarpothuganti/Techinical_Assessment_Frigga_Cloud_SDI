const express = require('express');
const { param } = require('express-validator');
const {
  getProjects,
  createProject,
  getProjectById,
  updateProject,
  deleteProject,
  getProjectMembers,
  addProjectMember,
  removeProjectMember,
} = require('../controllers/projectController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { ROLES } = require('../utils/constants');
const {
  createProjectValidator,
  updateProjectValidator,
  addMemberValidator,
} = require('../validators/projectValidator');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(getProjects)
  .post(authorize(ROLES.ADMIN, ROLES.PROJECT_MANAGER), createProjectValidator, validate, createProject);

router
  .route('/:id')
  .get([param('id').isMongoId().withMessage('Invalid project ID')], validate, getProjectById)
  .put(updateProjectValidator, validate, updateProject)
  .delete([param('id').isMongoId().withMessage('Invalid project ID')], validate, deleteProject);

router
  .route('/:id/members')
  .get([param('id').isMongoId().withMessage('Invalid project ID')], validate, getProjectMembers)
  .post(addMemberValidator, validate, addProjectMember);

router.delete(
  '/:id/members/:userId',
  [
    param('id').isMongoId().withMessage('Invalid project ID'),
    param('userId').isMongoId().withMessage('Invalid user ID'),
  ],
  validate,
  removeProjectMember
);

module.exports = router;
