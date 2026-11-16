const fs = require('fs');
const path = require('path');
const LaporanModel = require('../models/laporanModel');
const KlaimModel = require('../models/klaimModel');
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

const LaporanController = {
  async create(req, res, next) {
    try {
      const {
        jenis_laporan,
        nama_barang,
        kategori,
        lokasi_kejadian,
        tanggal_kejadian,
        deskripsi,
        status_barang: incoming_status
      } = req.body;

      let status_barang = incoming_status || (jenis_laporan === 'hilang' ? 'hilang' : 'ditemukan');
      if (status_barang === 'belum_ditemukan') status_barang = 'hilang';
      if (status_barang === 'sudah_dikembalikan') status_barang = 'dikembalikan';
      const foto_barang = req.file ? `/uploads/${req.file.filename}` : null;

      const newId = await LaporanModel.create({
        id_user: req.user.id_user,
        jenis_laporan,
        nama_barang,
        kategori,
        lokasi_kejadian,
        tanggal_kejadian,
        deskripsi,
        foto_barang,
        status_barang
      });

      const createdLaporan = await LaporanModel.findById(newId);

      return successResponse(
        res,
        'Laporan created successfully.',
        {
          laporan: createdLaporan
        },
        201
      );
    } catch (error) {
      if (req.file) {
        removeFile(`/uploads/${req.file.filename}`);
      }
      next(error);
    }
  },

  async getAll(req, res, next) {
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

      return successResponse(res, 'Laporan list retrieved successfully.', result);
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const laporan = await LaporanModel.findById(id);

      if (!laporan) {
        return errorResponse(res, 'Laporan not found.', null, 404);
      }

      return successResponse(res, 'Laporan details retrieved successfully.', {
        laporan
      });
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const { id } = req.params;
      const laporan = await LaporanModel.findById(id);

      if (!laporan) {
        if (req.file) removeFile(`/uploads/${req.file.filename}`);
        return errorResponse(res, 'Laporan not found.', null, 404);
      }

      if (req.user.nama_role !== 'admin' && laporan.id_user !== req.user.id_user) {
        if (req.file) removeFile(`/uploads/${req.file.filename}`);
        return errorResponse(
          res,
          'Forbidden. You do not have permission to edit this report.',
          null,
          403
        );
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
      if (status_barang !== undefined) {
        let normalized = status_barang;
        if (normalized === 'belum_ditemukan') normalized = 'hilang';
        if (normalized === 'sudah_dikembalikan') normalized = 'dikembalikan';
        updateData.status_barang = normalized;
      }

      if (req.file) {
        updateData.foto_barang = `/uploads/${req.file.filename}`;
        if (laporan.foto_barang) {
          removeFile(laporan.foto_barang);
        }
      }

      await LaporanModel.update(id, updateData);
      const updatedLaporan = await LaporanModel.findById(id);

      return successResponse(res, 'Laporan updated successfully.', {
        laporan: updatedLaporan
      });
    } catch (error) {
      if (req.file) removeFile(`/uploads/${req.file.filename}`);
      next(error);
    }
  },

  async delete(req, res, next) {
    try {
      const { id } = req.params;
      const laporan = await LaporanModel.findById(id);

      if (!laporan) {
        return errorResponse(res, 'Laporan not found.', null, 404);
      }

      if (req.user.nama_role !== 'admin' && laporan.id_user !== req.user.id_user) {
        return errorResponse(
          res,
          'Forbidden. You do not have permission to delete this report.',
          null,
          403
        );
      }

      if (laporan.foto_barang) {
        removeFile(laporan.foto_barang);
      }

      await LaporanModel.delete(id);

      return successResponse(res, 'Laporan deleted successfully.', {
        deleted_id: parseInt(id, 10)
      });
    } catch (error) {
      next(error);
    }
  },

  async contact(req, res, next) {
    try {
      const { id } = req.params;
      const laporan = await LaporanModel.findById(id);

      if (!laporan) {
        return errorResponse(res, 'Laporan not found.', null, 404);
      }

      const { pesan, pengirim_nama, pengirim_kontak } = req.body;

      // Extract user id if logged in
      let id_user = req.user?.id_user || null;
      if (!id_user && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
        try {
          const { verifyToken } = require('../utils/jwt');
          const token = req.headers.authorization.split(' ')[1];
          const decoded = verifyToken(token);
          if (decoded && decoded.id_user) id_user = decoded.id_user;
        } catch (_) {}
      }

      // Generate clean unique ticket code: TKT-YYYYMMDD-ID-RANDOM
      const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const ticketNumber = `TKT-${datePart}-${id}-${randomSuffix}`;

      const nama = pengirim_nama || req.user?.nama_lengkap || 'Siswa Tri Ratna';
      const kontak = pengirim_kontak || req.user?.email || 'Tidak dicantumkan';

      const klaimId = await KlaimModel.create({
        id_laporan: parseInt(id, 10),
        id_user,
        nomor_tiket: ticketNumber,
        nama_pengklaim: nama,
        kontak_pengklaim: kontak,
        pesan_klaim: pesan
      });

      const schoolEmail = process.env.SCHOOL_CONTACT_EMAIL || 'lostfound@triratna.sch.id';
      const schoolPhone = process.env.SCHOOL_CONTACT_PHONE || '+6281234567890';

      const claimTicket = {
        id_klaim: klaimId,
        id_laporan: parseInt(id, 10),
        nama_barang: laporan.nama_barang,
        jenis_laporan: laporan.jenis_laporan,
        ticket_number: ticketNumber,
        nomor_tiket: ticketNumber,
        status_klaim: 'menunggu',
        pesan_klaim: pesan,
        pengirim: {
          nama: nama,
          kontak: kontak
        },
        kontak_resmi_sekolah: {
          petugas: 'Tim Tata Tertib / Kesiswaan SMK Tri Ratna',
          email: schoolEmail,
          whatsapp: schoolPhone,
          lokasi_pengambilan: 'Ruang Guru / Tata Usaha SMK Tri Ratna'
        },
        instruksi:
          'Nomor tiket klaim Anda telah dicatat di sistem admin. Silakan datangi Ruang Guru / Tata Usaha SMK Tri Ratna dengan menunjukkan nomor tiket ini untuk verifikasi barang.'
      };

      return successResponse(
        res,
        'Tiket klaim berhasil dibuat dan tersimpan di sistem admin. Tunjukkan tiket ini untuk verifikasi pengambilan barang.',
        claimTicket,
        201
      );
    } catch (error) {
      next(error);
    }
  }
};

module.exports = LaporanController;