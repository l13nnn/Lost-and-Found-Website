const { pool } = require('../config/db');

const RoleModel = {
  async findByName(nama_role) {
    const [rows] = await pool.query('SELECT * FROM `role` WHERE `nama_role` = ? LIMIT 1', [
      nama_role
    ]);
    return rows[0] || null;
  },

  async findById(id_role) {
    const [rows] = await pool.query('SELECT * FROM `role` WHERE `id_role` = ? LIMIT 1', [
      id_role
    ]);
    return rows[0] || null;
  },

  async getAll() {
    const [rows] = await pool.query('SELECT * FROM `role` ORDER BY `id_role` ASC');
    return rows;
  }
};

module.exports = RoleModel;