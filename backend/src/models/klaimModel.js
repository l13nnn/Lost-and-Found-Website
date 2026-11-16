const { pool } = require('../config/db');

let tableChecked = false;
async function ensureTable() {
  if (tableChecked) return;
  try {
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS \`klaim\` (
        \`id_klaim\` INT AUTO_INCREMENT PRIMARY KEY,
        \`id_laporan\` INT NOT NULL,
        \`id_user\` INT NULL,
        \`nomor_tiket\` VARCHAR(50) NOT NULL UNIQUE,
        \`nama_pengklaim\` VARCHAR(255) NOT NULL,
        \`kontak_pengklaim\` VARCHAR(255) NOT NULL,
        \`pesan_klaim\` TEXT NOT NULL,
        \`status_klaim\` ENUM('menunggu', 'diverifikasi', 'selesai', 'ditolak') NOT NULL DEFAULT 'menunggu',
        \`catatan_admin\` TEXT NULL,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT \`fk_klaim_laporan\` FOREIGN KEY (\`id_laporan\`) REFERENCES \`laporan\` (\`id_laporan\`) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT \`fk_klaim_user\` FOREIGN KEY (\`id_user\`) REFERENCES \`user\` (\`id_user\`) ON DELETE SET NULL ON UPDATE CASCADE,
        INDEX \`idx_klaim_nomor_tiket\` (\`nomor_tiket\`),
        INDEX \`idx_klaim_id_laporan\` (\`id_laporan\`),
        INDEX \`idx_klaim_status_klaim\` (\`status_klaim\`),
        INDEX \`idx_klaim_created_at\` (\`created_at\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;
    await pool.query(createTableQuery);
    tableChecked = true;
  } catch (err) {
    // Ignore error if connection is not ready yet
  }
}

const KlaimModel = {
  async create({ id_laporan, id_user, nomor_tiket, nama_pengklaim, kontak_pengklaim, pesan_klaim }) {
    await ensureTable();
    const query = `
      INSERT INTO \`klaim\` 
        (\`id_laporan\`, \`id_user\`, \`nomor_tiket\`, \`nama_pengklaim\`, \`kontak_pengklaim\`, \`pesan_klaim\`, \`status_klaim\`)
      VALUES (?, ?, ?, ?, ?, ?, 'menunggu')
    `;
    const [result] = await pool.query(query, [
      id_laporan,
      id_user || null,
      nomor_tiket,
      nama_pengklaim,
      kontak_pengklaim,
      pesan_klaim
    ]);
    return result.insertId;
  },

  async findById(id_klaim) {
    await ensureTable();
    const query = `
      SELECT 
        k.id_klaim,
        k.id_laporan,
        k.id_user,
        k.nomor_tiket,
        k.nama_pengklaim,
        k.kontak_pengklaim,
        k.pesan_klaim,
        k.status_klaim,
        k.catatan_admin,
        k.created_at,
        k.updated_at,
        l.nama_barang,
        l.jenis_laporan,
        l.kategori,
        l.lokasi_kejadian,
        l.tanggal_kejadian,
        l.deskripsi AS deskripsi_barang,
        l.foto_barang,
        l.status_barang,
        u_pelapor.nama_lengkap AS nama_pelapor_barang,
        u_pelapor.email AS email_pelapor_barang
      FROM \`klaim\` k
      JOIN \`laporan\` l ON k.id_laporan = l.id_laporan
      LEFT JOIN \`user\` u_pelapor ON l.id_user = u_pelapor.id_user
      WHERE k.id_klaim = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [id_klaim]);
    return rows[0] || null;
  },

  async findByTicket(nomor_tiket) {
    await ensureTable();
    const query = `
      SELECT 
        k.id_klaim,
        k.id_laporan,
        k.id_user,
        k.nomor_tiket,
        k.nama_pengklaim,
        k.kontak_pengklaim,
        k.pesan_klaim,
        k.status_klaim,
        k.catatan_admin,
        k.created_at,
        k.updated_at,
        l.nama_barang,
        l.jenis_laporan,
        l.kategori,
        l.lokasi_kejadian,
        l.tanggal_kejadian,
        l.deskripsi AS deskripsi_barang,
        l.foto_barang,
        l.status_barang,
        u_pelapor.nama_lengkap AS nama_pelapor_barang,
        u_pelapor.email AS email_pelapor_barang
      FROM \`klaim\` k
      JOIN \`laporan\` l ON k.id_laporan = l.id_laporan
      LEFT JOIN \`user\` u_pelapor ON l.id_user = u_pelapor.id_user
      WHERE k.nomor_tiket = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [nomor_tiket.trim()]);
    return rows[0] || null;
  },

  async findAllWithFilters({
    search,
    status_klaim,
    id_laporan,
    page = 1,
    limit = 10,
    sortBy = 'created_at',
    sortOrder = 'DESC'
  }) {
    await ensureTable();

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push(
        `(k.nomor_tiket LIKE ? OR k.nama_pengklaim LIKE ? OR k.kontak_pengklaim LIKE ? OR l.nama_barang LIKE ? OR k.pesan_klaim LIKE ?)`
      );
      const searchWild = `%${search}%`;
      params.push(searchWild, searchWild, searchWild, searchWild, searchWild);
    }

    if (status_klaim && status_klaim !== 'semua') {
      conditions.push(`k.status_klaim = ?`);
      params.push(status_klaim);
    }

    if (id_laporan) {
      conditions.push(`k.id_laporan = ?`);
      params.push(parseInt(id_laporan, 10));
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countQuery = `
      SELECT COUNT(*) as total
      FROM \`klaim\` k
      JOIN \`laporan\` l ON k.id_laporan = l.id_laporan
      ${whereClause}
    `;
    const [countRows] = await pool.query(countQuery, params);
    const total = countRows[0].total;

    const allowedSortColumns = ['created_at', 'status_klaim', 'nomor_tiket'];
    const validSortBy = allowedSortColumns.includes(sortBy) ? `k.${sortBy}` : 'k.created_at';
    const validSortOrder = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const offset = (parsedPage - 1) * parsedLimit;

    const dataQuery = `
      SELECT 
        k.id_klaim,
        k.id_laporan,
        k.id_user,
        k.nomor_tiket,
        k.nama_pengklaim,
        k.kontak_pengklaim,
        k.pesan_klaim,
        k.status_klaim,
        k.catatan_admin,
        k.created_at,
        k.updated_at,
        l.nama_barang,
        l.jenis_laporan,
        l.kategori,
        l.lokasi_kejadian,
        l.tanggal_kejadian,
        l.foto_barang,
        l.status_barang,
        u_pelapor.nama_lengkap AS nama_pelapor_barang
      FROM \`klaim\` k
      JOIN \`laporan\` l ON k.id_laporan = l.id_laporan
      LEFT JOIN \`user\` u_pelapor ON l.id_user = u_pelapor.id_user
      ${whereClause}
      ORDER BY ${validSortBy} ${validSortOrder}
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.query(dataQuery, [...params, parsedLimit, offset]);

    return {
      data: rows,
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.ceil(total / parsedLimit)
      }
    };
  },

  async updateStatus(id_klaim, status_klaim, catatan_admin = null) {
    await ensureTable();
    const query = `
      UPDATE \`klaim\`
      SET \`status_klaim\` = ?, \`catatan_admin\` = COALESCE(?, \`catatan_admin\`)
      WHERE \`id_klaim\` = ?
    `;
    const [result] = await pool.query(query, [status_klaim, catatan_admin, id_klaim]);
    return result.affectedRows > 0;
  },

  async delete(id_klaim) {
    await ensureTable();
    const query = `DELETE FROM \`klaim\` WHERE \`id_klaim\` = ?`;
    const [result] = await pool.query(query, [id_klaim]);
    return result.affectedRows > 0;
  },

  async getSummary() {
    await ensureTable();
    const query = `
      SELECT 
        COUNT(*) AS total,
        SUM(CASE WHEN status_klaim = 'menunggu' THEN 1 ELSE 0 END) AS menunggu,
        SUM(CASE WHEN status_klaim = 'diverifikasi' THEN 1 ELSE 0 END) AS diverifikasi,
        SUM(CASE WHEN status_klaim = 'selesai' THEN 1 ELSE 0 END) AS selesai,
        SUM(CASE WHEN status_klaim = 'ditolak' THEN 1 ELSE 0 END) AS ditolak
      FROM \`klaim\`
    `;
    const [rows] = await pool.query(query);
    return {
      total: Number(rows[0]?.total || 0),
      menunggu: Number(rows[0]?.menunggu || 0),
      diverifikasi: Number(rows[0]?.diverifikasi || 0),
      selesai: Number(rows[0]?.selesai || 0),
      ditolak: Number(rows[0]?.ditolak || 0)
    };
  }
};

module.exports = KlaimModel;

