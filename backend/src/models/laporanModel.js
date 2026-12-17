const { pool } = require('../config/db');

const LaporanModel = {
  async create({
    id_user,
    jenis_laporan,
    nama_barang,
    kategori,
    lokasi_kejadian,
    tanggal_kejadian,
    deskripsi,
    foto_barang,
    status_barang = 'hilang'
  }) {
    const [result] = await pool.query(
      `INSERT INTO \`laporan\` 
      (\`id_user\`, \`jenis_laporan\`, \`nama_barang\`, \`kategori\`, \`lokasi_kejadian\`, \`tanggal_kejadian\`, \`deskripsi\`, \`foto_barang\`, \`status_barang\`) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id_user,
        jenis_laporan,
        nama_barang,
        kategori,
        lokasi_kejadian,
        tanggal_kejadian,
        deskripsi,
        foto_barang,
        status_barang
      ]
    );
    return result.insertId;
  },

  async findById(id_laporan) {
    const [rows] = await pool.query(
      `SELECT l.*, 
              u.nama_lengkap AS nama_pelapor,
              u.email AS email_pelapor,
              r.nama_role AS role_pelapor
       FROM \`laporan\` l
       JOIN \`user\` u ON l.id_user = u.id_user
       JOIN \`role\` r ON u.id_role = r.id_role
       WHERE l.id_laporan = ?
       LIMIT 1`,
      [id_laporan]
    );
    return rows[0] || null;
  },

  async findAllWithFilters({
    search,
    kategori,
    lokasi,
    tanggal,
    status,
    jenis_laporan,
    id_user,
    page = 1,
    limit = 10,
    sortBy = 'created_at',
    sortOrder = 'DESC'
  } = {}) {
    const conditions = [];
    const params = [];

    if (search) {
      conditions.push(
        '(`l`.`nama_barang` LIKE ? OR `l`.`kategori` LIKE ? OR `l`.`lokasi_kejadian` LIKE ? OR `l`.`deskripsi` LIKE ?)'
      );
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam, searchParam);
    }

    if (kategori) {
      conditions.push('`l`.`kategori` = ?');
      params.push(kategori);
    }

    if (lokasi) {
      conditions.push('`l`.`lokasi_kejadian` LIKE ?');
      params.push(`%${lokasi}%`);
    }

    if (tanggal) {
      conditions.push('`l`.`tanggal_kejadian` = ?');
      params.push(tanggal);
    }

    if (status) {
      conditions.push('`l`.`status_barang` = ?');
      params.push(status);
    }

    if (jenis_laporan) {
      conditions.push('`l`.`jenis_laporan` = ?');
      params.push(jenis_laporan);
    }

    if (id_user) {
      conditions.push('`l`.`id_user` = ?');
      params.push(id_user);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const allowedSortColumns = [
      'id_laporan',
      'nama_barang',
      'kategori',
      'lokasi_kejadian',
      'tanggal_kejadian',
      'status_barang',
      'jenis_laporan',
      'created_at'
    ];
    const safeSortBy = allowedSortColumns.includes(sortBy) ? `l.${sortBy}` : 'l.created_at';
    const safeSortOrder = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM \`laporan\` l ${whereClause}`,
      params
    );
    const total = countRows[0].total;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const offset = (pageNum - 1) * limitNum;

    const [rows] = await pool.query(
      `SELECT l.*, 
              u.nama_lengkap AS nama_pelapor,
              u.email AS email_pelapor,
              r.nama_role AS role_pelapor
       FROM \`laporan\` l
       JOIN \`user\` u ON l.id_user = u.id_user
       JOIN \`role\` r ON u.id_role = r.id_role
       ${whereClause}
       ORDER BY ${safeSortBy} ${safeSortOrder}
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    return {
      data: rows,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    };
  },

  async update(id_laporan, updateData) {
    const fields = [];
    const values = [];

    if (updateData.jenis_laporan !== undefined) {
      fields.push('`jenis_laporan` = ?');
      values.push(updateData.jenis_laporan);
    }
    if (updateData.nama_barang !== undefined) {
      fields.push('`nama_barang` = ?');
      values.push(updateData.nama_barang);
    }
    if (updateData.kategori !== undefined) {
      fields.push('`kategori` = ?');
      values.push(updateData.kategori);
    }
    if (updateData.lokasi_kejadian !== undefined) {
      fields.push('`lokasi_kejadian` = ?');
      values.push(updateData.lokasi_kejadian);
    }
    if (updateData.tanggal_kejadian !== undefined) {
      fields.push('`tanggal_kejadian` = ?');
      values.push(updateData.tanggal_kejadian);
    }
    if (updateData.deskripsi !== undefined) {
      fields.push('`deskripsi` = ?');
      values.push(updateData.deskripsi);
    }
    if (updateData.foto_barang !== undefined) {
      fields.push('`foto_barang` = ?');
      values.push(updateData.foto_barang);
    }
    if (updateData.status_barang !== undefined) {
      fields.push('`status_barang` = ?');
      values.push(updateData.status_barang);
    }

    if (fields.length === 0) return 0;

    values.push(id_laporan);
    const sql = `UPDATE \`laporan\` SET ${fields.join(', ')} WHERE \`id_laporan\` = ?`;
    const [result] = await pool.query(sql, values);
    return result.affectedRows;
  },

  async updateStatus(id_laporan, status_barang) {
    const [result] = await pool.query(
      'UPDATE `laporan` SET `status_barang` = ? WHERE `id_laporan` = ?',
      [status_barang, id_laporan]
    );
    return result.affectedRows;
  },

  async delete(id_laporan) {
    const [result] = await pool.query('DELETE FROM `laporan` WHERE `id_laporan` = ?', [id_laporan]);
    return result.affectedRows;
  },

  async getDistinctLocations() {
    const [rows] = await pool.query(
      "SELECT DISTINCT `lokasi_kejadian` FROM `laporan` WHERE `lokasi_kejadian` IS NOT NULL AND TRIM(`lokasi_kejadian`) != ''"
    );
    return rows.map((row) => row.lokasi_kejadian);
  }
};

module.exports = LaporanModel;