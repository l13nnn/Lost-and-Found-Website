const express = require('express');
const router = express.Router();

const AdminController = require('../controllers/adminController');
const { updateLaporanValidator } = require('../validators/laporanValidator');
const { updateStatusValidator, updateUserValidator } = require('../validators/adminValidator');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const upload = require('../middlewares/upload');

router.use(authenticate, authorize('admin'));

router.get('/laporan', AdminController.getAllLaporan);

router.put(
  '/laporan/:id',
  upload.single('foto_barang'),
  updateLaporanValidator,
  validate,
  AdminController.updateLaporan
);

router.patch('/laporan/:id/status', updateStatusValidator, validate, AdminController.updateStatus);

router.delete('/laporan/:id', AdminController.deleteLaporan);

router.get('/users', AdminController.getAllUsers);

router.put('/users/:id', updateUserValidator, validate, AdminController.updateUser);

router.delete('/users/:id', AdminController.deleteUser);

module.exports = router;