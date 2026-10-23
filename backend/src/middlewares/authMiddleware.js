const { verifyToken } = require('../utils/jwt');
const { errorResponse } = require('../utils/response');
const { pool } = require('../config/db');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 'Authentication required. No token provided.', null, 401);
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return errorResponse(res, 'Authentication token is missing.', null, 401);
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return errorResponse(res, 'Token has expired. Please log in again.', null, 401);
      }
      return errorResponse(res, 'Invalid authentication token.', null, 401);
    }

    const [rows] = await pool.query(
      `SELECT u.id_user, u.id_role, u.nama_lengkap, u.email, u.created_at, u.updated_at, r.nama_role
       FROM \`user\` u
       JOIN \`role\` r ON u.id_role = r.id_role
       WHERE u.id_user = ?`,
      [decoded.id_user]
    );

    if (rows.length === 0) {
      return errorResponse(res, 'User belonging to this token no longer exists.', null, 401);
    }

    req.user = rows[0];
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return errorResponse(res, 'Internal authentication error.', null, 500);
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 'Unauthorized. Please authenticate first.', null, 401);
    }

    if (!roles.includes(req.user.nama_role)) {
      return errorResponse(
        res,
        `Forbidden. Access restricted to roles: [${roles.join(', ')}].`,
        null,
        403
      );
    }

    next();
  };
};

module.exports = {
  authenticate,
  authorize
};