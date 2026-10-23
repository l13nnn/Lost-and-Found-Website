const { body } = require('express-validator');

const createLaporanValidator = [
  body('jenis_laporan')
    .trim()
    .notEmpty()
    .withMessage('Jenis laporan is required.')
    .isIn(['hilang', 'ditemukan'])
    .withMessage('Jenis laporan must be either "hilang" or "ditemukan".'),

  body('nama_barang')
    .trim()
    .notEmpty()
    .withMessage('Nama barang is required.')
    .isLength({ max: 255 })
    .withMessage('Nama barang cannot exceed 255 characters.'),

  body('kategori')
    .trim()
    .notEmpty()
    .withMessage('Kategori is required.')
    .isLength({ max: 100 })
    .withMessage('Kategori cannot exceed 100 characters.'),

  body('lokasi_kejadian')
    .trim()
    .notEmpty()
    .withMessage('Lokasi kejadian is required.')
    .isLength({ max: 255 })
    .withMessage('Lokasi kejadian cannot exceed 255 characters.'),

  body('tanggal_kejadian')
    .trim()
    .notEmpty()
    .withMessage('Tanggal kejadian is required.')
    .isISO8601()
    .withMessage('Tanggal kejadian must be a valid date in YYYY-MM-DD format.'),

  body('deskripsi')
    .trim()
    .notEmpty()
    .withMessage('Deskripsi is required.'),

  body('status_barang')
    .optional()
    .trim()
    .isIn(['hilang', 'belum_ditemukan', 'ditemukan', 'dikembalikan', 'sudah_dikembalikan'])
    .withMessage('Status barang must be "hilang", "ditemukan", or "dikembalikan".')
];

const updateLaporanValidator = [
  body('jenis_laporan')
    .optional()
    .trim()
    .isIn(['hilang', 'ditemukan'])
    .withMessage('Jenis laporan must be either "hilang" or "ditemukan".'),

  body('status_barang')
    .optional()
    .trim()
    .isIn(['hilang', 'belum_ditemukan', 'ditemukan', 'dikembalikan', 'sudah_dikembalikan'])
    .withMessage('Status barang must be "hilang", "ditemukan", or "dikembalikan".'),

  body('nama_barang')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Nama barang cannot be empty.')
    .isLength({ max: 255 })
    .withMessage('Nama barang cannot exceed 255 characters.'),

  body('kategori')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Kategori cannot be empty.')
    .isLength({ max: 100 })
    .withMessage('Kategori cannot exceed 100 characters.'),

  body('lokasi_kejadian')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Lokasi kejadian cannot be empty.')
    .isLength({ max: 255 })
    .withMessage('Lokasi kejadian cannot exceed 255 characters.'),

  body('tanggal_kejadian')
    .optional()
    .trim()
    .isISO8601()
    .withMessage('Tanggal kejadian must be a valid date in YYYY-MM-DD format.'),

  body('deskripsi')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Deskripsi cannot be empty.')
];

const contactLaporanValidator = [
  body('pesan')
    .trim()
    .notEmpty()
    .withMessage('Pesan/Keterangan klaim atau informasi is required.'),

  body('pengirim_nama')
    .optional()
    .trim()
    .isLength({ max: 255 }),

  body('pengirim_kontak')
    .optional()
    .trim()
    .isLength({ max: 255 })
];

module.exports = {
  createLaporanValidator,
  updateLaporanValidator,
  contactLaporanValidator
};