const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const LaporanModel = require('../models/laporanModel');
const KlaimModel = require('../models/klaimModel');
const UserModel = require('../models/userModel');
const RoleModel = require('../models/roleModel');
const { successResponse, errorResponse } = require('../utils/response');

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
      if (lokasi_kejadian !== undefined) updateData.lokasi_kejadian = lokasi_kejadian;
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

      // Auto update report status if claim is completed or verified and sync is enabled
      if ((status_klaim === 'selesai' || status_klaim === 'diverifikasi') && sync_laporan !== false) {
        await LaporanModel.update(klaim.id_laporan, {
          status_barang: 'dikembalikan'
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