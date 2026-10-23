const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const laporanRoutes = require('./laporanRoutes');
const adminRoutes = require('./adminRoutes');
const dashboardRoutes = require('./dashboardRoutes');

router.use('/auth', authRoutes);
router.use('/laporan', laporanRoutes);
router.use('/admin', adminRoutes);
router.use('/dashboard', dashboardRoutes);

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Lost and Found API is running healthy.',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;