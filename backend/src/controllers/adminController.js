const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const LaporanModel = require('../models/laporanModel');
const KlaimModel = require('../models/klaimModel');
const UserModel = require('../models/userModel');
const RoleModel = require('../models/roleModel');
const { successResponse, errorResponse } = require('../utils/response');
const { normalizeFullLocation } = require('../utils/locationHelper');

const removeFile = (filePath) => {
  if (!filePath) return;
  const fullPath = path.join(__dirname, '../../', filePath.replace(/^[/\\]/, ''));
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch (err) {
      console.error(`Failed to delete file ${fullPath}:`, err.message);
    }
  }
};

const AdminController = {
  async exportCSV(req, res, next) {
    try {
      const { search, kategori, lokasi, status, jenis_laporan } = req.query;
      const conditions = [];
      const params = [];

      if (search) {
        conditions.push(
          '(`l`.`nama_barang` LIKE ? OR `l`.`kategori` LIKE ? OR `l`.`lokasi_kejadian` LIKE ? OR `l`.`deskripsi` LIKE ? OR `u`.`nama_lengkap` LIKE ?)'
        );
        const searchParam = `%${search}%`;
        params.push(searchParam, searchParam, searchParam, searchParam, searchParam);
      }

      if (kategori) {
        conditions.push('`l`.`kategori` = ?');
        params.push(kategori);
      }

      if (lokasi) {
        conditions.push('`l`.`lokasi_kejadian` LIKE ?');
        params.push(`%${lokasi}%`);
      }

      if (status) {
        conditions.push('`l`.`status_barang` = ?');
        params.push(status);
      }

      if (jenis_laporan) {
        conditions.push('`l`.`jenis_laporan` = ?');
        params.push(jenis_laporan);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const [rows] = await pool.query(
        `SELECT l.id_laporan,
                l.nama_barang,
                l.jenis_laporan,
                l.kategori,
                l.lokasi_kejadian,
                l.tanggal_kejadian,
                l.status_barang,
                l.deskripsi,
                u.nama_lengkap AS nama_pelapor,
                u.email AS email_pelapor,
                l.created_at
         FROM \`laporan\` l
         JOIN \`user\` u ON l.id_user = u.id_user
         ${whereClause}
         ORDER BY l.id_laporan DESC`,
        params
      );

      const headers = [
        'ID Laporan',
        'Nama Barang',
        'Jenis Laporan',
        'Kategori',
        'Lokasi Kejadian',
        'Tanggal Kejadian',
        'Status',
        'Nama Pelapor',
        'Email Pelapor',
        'Deskripsi',
        'Waktu Dibuat'
      ];

      const escapeCSV = (val) => {
        if (val === null || val === undefined) return '""';
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      };

      const formatDate = (val) => {
        if (!val) return '-';
        const d = new Date(val);
        if (isNaN(d.getTime())) return String(val);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
      };

      const formatDateTime = (val) => {
        if (!val) return '-';
        const d = new Date(val);
        if (isNaN(d.getTime())) return String(val);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        const ss = String(d.getSeconds()).padStart(2, '0');
        return `${y}-${m}-${day} ${hh}:${mm}:${ss}`;
      };

      const formatStatus = (status) => {
        const s = String(status || '').toLowerCase();
        switch (s) {
          case 'hilang':
          case 'belum_ditemukan':
            return 'Hilang';
          case 'ditemukan':
            return 'Ditemukan';
          case 'sudah_dikembalikan':
          case 'dikembalikan':
            return 'Sudah Dikembalikan';
          case 'spam':
            return 'Spam';
          default:
            return status || '-';
        }
      };

      const csvLines = [
        'sep=,',
        headers.map(escapeCSV).join(','),
        ...rows.map((row) =>
          [
            escapeCSV(`#LF-${row.id_laporan}`),
            escapeCSV(row.nama_barang),
            escapeCSV(row.jenis_laporan === 'hilang' ? 'Barang Hilang' : 'Barang Ditemukan'),
            escapeCSV(row.kategori || 'Lainnya'),
            escapeCSV(row.lokasi_kejadian || '-'),
            escapeCSV(formatDate(row.tanggal_kejadian)),
            escapeCSV(formatStatus(row.status_barang)),
            escapeCSV(row.nama_pelapor || 'Anonim'),
            escapeCSV(row.email_pelapor || '-'),
            escapeCSV(row.deskripsi || '-'),
            escapeCSV(formatDateTime(row.created_at))
          ].join(',')
        )
      ];

      const csvString = '\uFEFF' + csvLines.join('\r\n');
      const filename = `laporan_lost_and_found_${new Date().toISOString().slice(0, 10)}.csv`;

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.status(200).send(csvString);
    } catch (error) {
      next(error);
    }
  },

  async getAllLaporan(req, res, next) {
    try {
      const {
        search,
        kategori,
        lokasi,
        tanggal,
        status,
        jenis_laporan,
        id_user,
        page,
        limit,
        sortBy,
        sortOrder
      } = req.query;

      const result = await LaporanModel.findAllWithFilters({
        search,
        kategori,
        lokasi,
        tanggal,
        status,
        jenis_laporan,
        id_user,
        page,
        limit,
        sortBy,
        sortOrder
      });

      return successResponse(res, 'Admin: All reports retrieved successfully.', result);
    } catch (error) {
      next(error);
    }
  },

  async updateLaporan(req, res, next) {
    try {
      const { id } = req.params;
      const laporan = await LaporanModel.findById(id);

      if (!laporan) {
        if (req.file) removeFile(`/uploads/${req.file.filename}`);
        return errorResponse(res, 'Laporan not found.', null, 404);
      }

      const {
        jenis_laporan,
        nama_barang,
        kategori,
        lokasi_kejadian,
        tanggal_kejadian,
        deskripsi,
        status_barang
      } = req.body;

      const updateData = {};
      if (jenis_laporan !== undefined) updateData.jenis_laporan = jenis_laporan;
      if (nama_barang !== undefined) updateData.nama_barang = nama_barang;
      if (kategori !== undefined) updateData.kategori = kategori;
      if (lokasi_kejadian !== undefined) {
        updateData.lokasi_kejadian = normalizeFullLocation(lokasi_kejadian) || String(lokasi_kejadian || '').trim();
      }
      if (tanggal_kejadian !== undefined) updateData.tanggal_kejadian = tanggal_kejadian;
      if (deskripsi !== undefined) updateData.deskripsi = deskripsi;
      if (status_barang !== undefined) updateData.status_barang = status_barang;

      if (req.file) {
        updateData.foto_barang = `/uploads/${req.file.filename}`;
        if (laporan.foto_barang) {
          removeFile(laporan.foto_barang);
        }
      }

      await LaporanModel.update(id, updateData);
      const updated = await LaporanModel.findById(id);

      return successResponse(res, 'Admin: Report updated successfully.', {
        laporan: updated
      });
    } catch (error) {
      if (req.file) removeFile(`/uploads/${req.file.filename}`);
      next(error);
    }
  },

  async updateStatus(req, res, next) {
    try {
      const { id } = req.params;
      let { status_barang } = req.body;

      const laporan = await LaporanModel.findById(id);
      if (!laporan) {
        return errorResponse(res, 'Laporan not found.', null, 404);
      }

      if (status_barang === 'belum_ditemukan') status_barang = 'hilang';
      if (status_barang === 'sudah_dikembalikan' || status_barang === 'selesai') status_barang = 'dikembalikan';

      await LaporanModel.updateStatus(id, status_barang);
      const updated = await LaporanModel.findById(id);

      return successResponse(res, 'Status laporan updated successfully.', {
        laporan: updated
      });
    } catch (error) {
      next(error);
    }
  },

  async deleteLaporan(req, res, next) {
    try {
      const { id } = req.params;
      const laporan = await LaporanModel.findById(id);

      if (!laporan) {
        return errorResponse(res, 'Laporan not found.', null, 404);
      }

      if (laporan.foto_barang) {
        removeFile(laporan.foto_barang);
      }

      await LaporanModel.delete(id);

      return successResponse(res, 'Admin: Report removed successfully.', {
        deleted_id: parseInt(id, 10)
      });
    } catch (error) {
      next(error);
    }
  },

  async getAllUsers(req, res, next) {
    try {
      const users = await UserModel.getAll();
      const sanitizedUsers = users.map((u) => ({
        id_user: u.id_user,
        id_role: u.id_role,
        nama_role: u.nama_role,
        nama_lengkap: u.nama_lengkap,
        email: u.email,
        created_at: u.created_at,
        updated_at: u.updated_at
      }));

      return successResponse(res, 'All users retrieved successfully.', {
        users: sanitizedUsers
      });
    } catch (error) {
      next(error);
    }
  },

  async updateUser(req, res, next) {
    try {
      const { id } = req.params;
      const user = await UserModel.findById(id);

      if (!user) {
        return errorResponse(res, 'User not found.', null, 404);
      }

      const { nama_lengkap, email, password, id_role } = req.body;
      const updateData = {};

      if (nama_lengkap !== undefined) updateData.nama_lengkap = nama_lengkap;

      if (email !== undefined && email !== user.email) {
        const existing = await UserModel.findByEmail(email);
        if (existing && existing.id_user !== parseInt(id, 10)) {
          return errorResponse(res, 'Email is already in use by another user.', null, 409);
        }
        updateData.email = email;
      }

      if (password) {
        const salt = await bcrypt.genSalt(10);
        updateData.password = await bcrypt.hash(password, salt);
      }

      if (id_role !== undefined) {
        const role = await RoleModel.findById(id_role);
        if (!role) {
          return errorResponse(res, 'Specified id_role does not exist.', null, 400);
        }
        updateData.id_role = id_role;
      }

      await UserModel.update(id, updateData);
      const updatedUser = await UserModel.findById(id);

      const sanitizedUser = {
        id_user: updatedUser.id_user,
        id_role: updatedUser.id_role,
        nama_role: updatedUser.nama_role,
        nama_lengkap: updatedUser.nama_lengkap,
        email: updatedUser.email,
        created_at: updatedUser.created_at,
        updated_at: updatedUser.updated_at
      };

      return successResponse(res, 'User updated successfully.', {
        user: sanitizedUser
      });
    } catch (error) {
      next(error);
    }
  },

  async deleteUser(req, res, next) {
    try {
      const { id } = req.params;

      if (parseInt(id, 10) === req.user.id_user) {
        return errorResponse(res, 'Cannot delete your own admin account.', null, 400);
      }

      const user = await UserModel.findById(id);
      if (!user) {
        return errorResponse(res, 'User not found.', null, 404);
      }

      await UserModel.delete(id);

      return successResponse(res, 'User deleted successfully.', {
        deleted_id: parseInt(id, 10)
      });
    } catch (error) {
      next(error);
    }
  },

  async getAllKlaim(req, res, next) {
    try {
      const { search, status_klaim, id_laporan, page, limit, sortBy, sortOrder } = req.query;
      const result = await KlaimModel.findAllWithFilters({
        search,
        status_klaim,
        id_laporan,
        page,
        limit,
        sortBy,
        sortOrder
      });
      return successResponse(res, 'Admin: Klaim list retrieved successfully.', result);
    } catch (error) {
      next(error);
    }
  },

  async getKlaimSummary(req, res, next) {
    try {
      const summary = await KlaimModel.getSummary();
      return successResponse(res, 'Admin: Klaim summary retrieved.', summary);
    } catch (error) {
      next(error);
    }
  },

  async getKlaimById(req, res, next) {
    try {
      const { id } = req.params;
      const klaim = await KlaimModel.findById(id);
      if (!klaim) {
        return errorResponse(res, 'Klaim not found.', null, 404);
      }
      return successResponse(res, 'Admin: Klaim detail retrieved.', klaim);
    } catch (error) {
      next(error);
    }
  },

  async getKlaimByTicket(req, res, next) {
    try {
      const { ticket } = req.params;
      const klaim = await KlaimModel.findByTicket(ticket);
      if (!klaim) {
        return errorResponse(res, `Tiket dengan nomor "${ticket}" tidak ditemukan.`, null, 404);
      }
      return successResponse(res, 'Admin: Klaim retrieved by ticket number.', klaim);
    } catch (error) {
      next(error);
    }
  },

  async updateKlaimStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status_klaim, catatan_admin, sync_laporan } = req.body;
      const klaim = await KlaimModel.findById(id);
      if (!klaim) {
        return errorResponse(res, 'Klaim not found.', null, 404);
      }

      const validStatuses = ['menunggu', 'diverifikasi', 'selesai', 'ditolak'];
      if (status_klaim && !validStatuses.includes(status_klaim)) {
        return errorResponse(
          res,
          'Status klaim tidak valid. Harus salah satu dari: menunggu, diverifikasi, selesai, ditolak.',
          null,
          400
        );
      }

      await KlaimModel.updateStatus(id, status_klaim || klaim.status_klaim, catatan_admin);

      if ((status_klaim === 'selesai' || status_klaim === 'diverifikasi') && sync_laporan !== false) {
        const nextReportStatus =
          klaim.jenis_laporan === 'hilang' && status_klaim === 'diverifikasi'
            ? 'ditemukan'
            : 'dikembalikan';
        await LaporanModel.update(klaim.id_laporan, {
          status_barang: nextReportStatus
        });
      }

      const updated = await KlaimModel.findById(id);
      return successResponse(res, 'Status tiket klaim berhasil diperbarui.', { klaim: updated });
    } catch (error) {
      next(error);
    }
  },

  async deleteKlaim(req, res, next) {
    try {
      const { id } = req.params;
      const klaim = await KlaimModel.findById(id);
      if (!klaim) {
        return errorResponse(res, 'Klaim not found.', null, 404);
      }

      await KlaimModel.delete(id);
      return successResponse(res, 'Tiket klaim berhasil dihapus.', { deleted_id: parseInt(id, 10) });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = AdminController;