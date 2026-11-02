const { body } = require('express-validator');

const updateStatusValidator = [
  body('status_barang')
    .trim()
    .notEmpty()
    .withMessage('Status barang is required.')
    .isIn(['hilang', 'ditemukan', 'sudah_dikembalikan', 'dikembalikan', 'belum_ditemukan', 'spam'])
    .withMessage('Status barang must be either "hilang", "ditemukan", "dikembalikan", "sudah_dikembalikan", or "spam".')
];

const updateUserValidator = [
  body('nama_lengkap')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Nama lengkap cannot be empty.')
    .isLength({ min: 2, max: 255 })
    .withMessage('Nama lengkap must be between 2 and 255 characters.'),

  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .normalizeEmail(),

  body('password')
    .optional()
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long if provided.'),

  body('id_role')
    .optional()
    .isInt({ min: 1 })
    .withMessage('id_role must be a valid positive integer.')
];

module.exports = {
  updateStatusValidator,
  updateUserValidator
};