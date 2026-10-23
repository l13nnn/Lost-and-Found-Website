const express = require('express');
const router = express.Router();
const DashboardController = require('../controllers/dashboardController');
const { authenticate } = require('../middlewares/authMiddleware');

const optionalAuthenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const { verifyToken } = require('../utils/jwt');
      const { pool } = require('../config/db');
      const token = authHeader.split(' ')[1];
      try {
        const decoded = verifyToken(token);
        const [rows] = await pool.query(
          'SELECT u.id_user, u.id_role, u.nama_lengkap, u.email, r.nama_role FROM `user` u JOIN `role` r ON u.id_role = r.id_role WHERE u.id_user = ?',
          [decoded.id_user]
        );
        if (rows.length > 0) req.user = rows[0];
      } catch (_) {  }
    }
    next();
  } catch (e) { next(); }
};

router.get('/summary', optionalAuthenticate, DashboardController.summary);

module.exports = router;
