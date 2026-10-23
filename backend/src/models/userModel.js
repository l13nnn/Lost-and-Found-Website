const { pool } = require('../config/db');

const UserModel = {
  async create({ id_role, nama_lengkap, email, password }) {
    const [result] = await pool.query(
      'INSERT INTO `user` (`id_role`, `nama_lengkap`, `email`, `password`) VALUES (?, ?, ?, ?)',
      [id_role, nama_lengkap, email, password]
    );
    return result.insertId;
  },

  async findByEmail(email) {
    const [rows] = await pool.query(
      `SELECT u.id_user, u.id_role, u.nama_lengkap, u.email, u.password, u.foto_profil, u.created_at, u.updated_at, r.nama_role
       FROM \`user\` u
       JOIN \`role\` r ON u.id_role = r.id_role
       WHERE u.email = ?
       LIMIT 1`,
      [email]
    );
    return rows[0] || null;
  },

  async findById(id_user) {
    const [rows] = await pool.query(
      `SELECT u.id_user, u.id_role, u.nama_lengkap, u.email, u.foto_profil, u.created_at, u.updated_at, r.nama_role
       FROM \`user\` u
       JOIN \`role\` r ON u.id_role = r.id_role
       WHERE u.id_user = ?
       LIMIT 1`,
      [id_user]
    );
    return rows[0] || null;
  },

  async getAll() {
    const [rows] = await pool.query(
      `SELECT u.id_user, u.id_role, u.nama_lengkap, u.email, u.foto_profil, u.created_at, u.updated_at, r.nama_role
       FROM \`user\` u
       JOIN \`role\` r ON u.id_role = r.id_role
       ORDER BY u.id_user DESC`
    );
    return rows;
  },

  async update(id_user, updateData) {
    const fields = [];
    const values = [];

    if (updateData.nama_lengkap !== undefined) {
      fields.push('`nama_lengkap` = ?');
      values.push(updateData.nama_lengkap);
    }
    if (updateData.email !== undefined) {
      fields.push('`email` = ?');
      values.push(updateData.email);
    }
    if (updateData.password !== undefined) {
      fields.push('`password` = ?');
      values.push(updateData.password);
    }
    if (updateData.id_role !== undefined) {
      fields.push('`id_role` = ?');
      values.push(updateData.id_role);
    }
    if (updateData.foto_profil !== undefined) {
      fields.push('`foto_profil` = ?');
      values.push(updateData.foto_profil);
    }

    if (fields.length === 0) return 0;

    values.push(id_user);
    const sql = `UPDATE \`user\` SET ${fields.join(', ')} WHERE \`id_user\` = ?`;
    const [result] = await pool.query(sql, values);
    return result.affectedRows;
  },

  async delete(id_user) {
    const [result] = await pool.query('DELETE FROM `user` WHERE `id_user` = ?', [id_user]);
    return result.affectedRows;
  }
};

module.exports = UserModel;