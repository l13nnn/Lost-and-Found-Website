const express = require('express');
const router = express.Router();

const AuthController = require('../controllers/authController');
const {
  registerValidator,
  loginValidator,
  forgotPasswordValidator,
  resetPasswordValidator
} = require('../validators/authValidator');
const validate = require('../middlewares/validate');
const { authenticate } = require('../middlewares/authMiddleware');

router.post('/register', registerValidator, validate, AuthController.register);
router.post('/login', loginValidator, validate, AuthController.login);

router.post('/forgot-password', forgotPasswordValidator, validate, AuthController.forgotPassword);
router.post('/verify-reset-code', AuthController.verifyResetCode);
router.post('/reset-password', resetPasswordValidator, validate, AuthController.resetPassword);

router.get('/me', authenticate, AuthController.getMe);
router.put('/me', authenticate, AuthController.updateProfile);
router.put('/profile', authenticate, AuthController.updateProfile);

module.exports = router;