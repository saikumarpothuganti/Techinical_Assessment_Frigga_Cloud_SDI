const express = require('express');
const { param } = require('express-validator');
const {
  getUsers,
  getUserById,
  updateUser,
  updateUserPassword,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateUserValidator, changePasswordValidator } = require('../validators/userValidator');

const router = express.Router();

router.use(protect);

router.get('/', getUsers);

router
  .route('/:id')
  .get([param('id').isMongoId().withMessage('Invalid user ID')], validate, getUserById)
  .put(updateUserValidator, validate, updateUser);

router.patch('/:id/password', changePasswordValidator, validate, updateUserPassword);

module.exports = router;
