const { body } = require('express-validator');

const registerValidator = [
  body('nama_lengkap')
    .trim()
    .notEmpty()
    .withMessage('Nama lengkap is required.')
    .isLength({ min: 2, max: 255 })
    .withMessage('Nama lengkap must be between 2 and 255 characters.'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required.')
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required.')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long.')
];

const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required.')
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required.')
];

module.exports = {
  registerValidator,
  loginValidator
};