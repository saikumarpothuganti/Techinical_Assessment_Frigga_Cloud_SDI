const express = require('express');
const { param } = require('express-validator');
const {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
} = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createTaskValidator,
  updateTaskValidator,
  updateTaskStatusValidator,
} = require('../validators/taskValidator');

const router = express.Router();

router.use(protect);

router.route('/').get(getTasks).post(createTaskValidator, validate, createTask);

router
  .route('/:id')
  .get([param('id').isMongoId().withMessage('Invalid task ID')], validate, getTaskById)
  .put(updateTaskValidator, validate, updateTask)
  .delete([param('id').isMongoId().withMessage('Invalid task ID')], validate, deleteTask);

router.patch('/:id/status', updateTaskStatusValidator, validate, updateTaskStatus);

module.exports = router;
