const fs = require('fs');
const path = require('path');
const LaporanModel = require('../models/laporanModel');
const KlaimModel = require('../models/klaimModel');
const { successResponse, errorResponse } = require('../utils/response');
const {
  DEFAULT_SCHOOL_LOCATIONS,
  normalizeFullLocation,
  mergeAndDeduplicateLocations
} = require('../utils/locationHelper');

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

      const normalizedLocation = normalizeFullLocation(lokasi_kejadian) || String(lokasi_kejadian || '').trim();

      const newId = await LaporanModel.create({
        id_user: req.user.id_user,
        jenis_laporan,
        nama_barang,
        kategori,
        lokasi_kejadian: normalizedLocation,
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
      if (lokasi_kejadian !== undefined) {
        updateData.lokasi_kejadian = normalizeFullLocation(lokasi_kejadian) || String(lokasi_kejadian || '').trim();
      }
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

      let id_user = req.user?.id_user || null;
      if (!id_user && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
        try {
          const { verifyToken } = require('../utils/jwt');
          const token = req.headers.authorization.split(' ')[1];
          const decoded = verifyToken(token);
          if (decoded && decoded.id_user) id_user = decoded.id_user;
        } catch (_) {}
      }

      if (id_user && Number(laporan.id_user) === Number(id_user)) {
        return errorResponse(
          res,
          laporan.jenis_laporan === 'hilang'
            ? 'Anda tidak dapat mengirim informasi temuan pada laporan yang Anda buat sendiri.'
            : 'Anda tidak dapat mengklaim barang pada laporan yang Anda buat sendiri.',
          null,
          403
        );
      }

      const isFoundInfo = laporan.jenis_laporan === 'hilang';
      const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const recordCode = `${isFoundInfo ? 'INF' : 'TKT'}-${datePart}-${id}-${randomSuffix}`;

      const nama = pengirim_nama || req.user?.nama_lengkap || 'Siswa Tri Ratna';
      const kontak = pengirim_kontak || req.user?.email || 'Tidak dicantumkan';

      const klaimId = await KlaimModel.create({
        id_laporan: parseInt(id, 10),
        id_user,
        nomor_tiket: recordCode,
        nama_pengklaim: nama,
        kontak_pengklaim: kontak,
        pesan_klaim: pesan
      });

      const schoolEmail = process.env.SCHOOL_CONTACT_EMAIL || 'lostfound@triratna.sch.id';
      const schoolPhone = process.env.SCHOOL_CONTACT_PHONE || '+6281234567890';

      const contactResponseData = {
        id_klaim: klaimId,
        id_laporan: parseInt(id, 10),
        interaction_type: isFoundInfo ? 'info_temuan' : 'klaim',
        nama_barang: laporan.nama_barang,
        jenis_laporan: laporan.jenis_laporan,
        ticket_number: isFoundInfo ? null : recordCode,
        nomor_tiket: isFoundInfo ? null : recordCode,
        reference_code: recordCode,
        status_klaim: 'menunggu',
        pesan_klaim: pesan,
        pengirim: {
          nama: nama,
          kontak: kontak
        },
        pelapor: isFoundInfo
          ? {
              nama: laporan.nama_pelapor || 'Pembuat Laporan',
              email: laporan.email_pelapor || null
            }
          : undefined,
        kontak_resmi_sekolah: {
          petugas: 'Tim Tata Tertib / Kesiswaan SMK Tri Ratna',
          email: schoolEmail,
          whatsapp: schoolPhone,
          lokasi_pengambilan: 'Ruang Guru / Tata Usaha SMK Tri Ratna'
        },
        instruksi: isFoundInfo
          ? 'Terima kasih! Informasi temuan Anda telah diteruskan ke sistem admin. Jika Anda mengamankan barang fisiknya, silakan titipkan ke Ruang Guru / Pos Satpam SMK Tri Ratna.'
          : 'Nomor tiket klaim Anda telah dicatat di sistem admin. Silakan datangi Ruang Guru / Tata Usaha SMK Tri Ratna dengan menunjukkan nomor tiket ini untuk verifikasi barang.'
      };

      return successResponse(
        res,
        isFoundInfo
          ? 'Informasi temuan berhasil dikirim dan dicatat untuk diteruskan ke pelapor dan admin.'
          : 'Tiket klaim berhasil dibuat dan tersimpan di sistem admin. Tunjukkan tiket ini untuk verifikasi pengambilan barang.',
        contactResponseData,
        201
      );
    } catch (error) {
      next(error);
    }
  },

  async getLocations(req, res, next) {
    try {
      const rawLocations = await LaporanModel.getDistinctLocations();
      const locations = mergeAndDeduplicateLocations(rawLocations);
      const defaultKeys = new Set(DEFAULT_SCHOOL_LOCATIONS.map((l) => l.toLowerCase()));
      const customLocations = locations.filter((loc) => !defaultKeys.has(loc.toLowerCase()));

      return successResponse(res, 'Locations retrieved successfully.', {
        locations,
        defaultLocations: DEFAULT_SCHOOL_LOCATIONS,
        customLocations
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = LaporanController;