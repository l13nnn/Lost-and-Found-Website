const express = require('express');
const router = express.Router();

const LaporanController = require('../controllers/laporanController');
const {
  createLaporanValidator,
  updateLaporanValidator,
  contactLaporanValidator
} = require('../validators/laporanValidator');
const validate = require('../middlewares/validate');
const { authenticate } = require('../middlewares/authMiddleware');
const upload = require('../middlewares/upload');

router.get('/', LaporanController.getAll);
router.get('/locations', LaporanController.getLocations);

router.get('/:id', LaporanController.getById);

router.post('/:id/contact', contactLaporanValidator, validate, LaporanController.contact);

router.post(
  '/',
  authenticate,
  upload.single('foto_barang'),
  createLaporanValidator,
  validate,
  LaporanController.create
);

router.put(
  '/:id',
  authenticate,
  upload.single('foto_barang'),
  updateLaporanValidator,
  validate,
  LaporanController.update
);

router.delete('/:id', authenticate, LaporanController.delete);

module.exports = router;