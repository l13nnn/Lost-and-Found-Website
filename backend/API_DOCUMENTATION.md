# API Documentation — Lost & Found SMK Tri Ratna

**Version:** 1.0  
**Base URL:** `http://localhost:5000/api`  
**Format:** JSON  
**Tanggal:** 24 September 2026

---

## Daftar Isi

1. [Authentication](#authentication)
2. [Standard Response Format](#standard-response-format)
3. [Health Check](#health-check)
4. [Auth Endpoints](#auth-endpoints)
5. [Laporan Endpoints](#laporan-endpoints)
6. [Dashboard Endpoints](#dashboard-endpoints)
7. [Admin Endpoints](#admin-endpoints)
8. [Error Codes](#error-codes)

---

## Authentication

API menggunakan **JWT Bearer Token**.

Setelah login/register, simpan token yang dikembalikan dan sertakan di setiap request yang memerlukan autentikasi:

```
Authorization: Bearer <token>
```

Token berlaku selama **7 hari** (`JWT_EXPIRES_IN=7d`).

**Role yang tersedia:**
| Role | Keterangan |
|------|-----------|
| `user` | Pengguna biasa (default saat register) |
| `admin` | Administrator — akses penuh ke semua endpoint |

---

## Standard Response Format

### Success
```json
{
  "success": true,
  "message": "Pesan deskriptif",
  "data": { ... }
}
```

### Error
```json
{
  "success": false,
  "message": "Pesan error",
  "errors": null
}
```

---

## Health Check

### `GET /api/health`

**Auth:** Tidak diperlukan

**Response 200:**
```json
{
  "success": true,
  "message": "Lost and Found API is running healthy.",
  "data": {
    "timestamp": "2026-09-24T14:00:00.000Z"
  }
}
```

---

## Auth Endpoints

### `POST /api/auth/register`

Mendaftarkan akun pengguna baru. Role default: `user`.

**Auth:** Tidak diperlukan

**Request Body (application/json):**
| Field | Tipe | Wajib | Keterangan |
|-------|------|-------|-----------|
| `nama_lengkap` | string | Ya | Nama lengkap pengguna |
| `email` | string | Ya | Harus unik |
| `password` | string | Ya | Minimum 6 karakter |

**Response 201:**
```json
{
  "success": true,
  "message": "Account registered successfully.",
  "data": {
    "user": {
      "id_user": 5,
      "nama_lengkap": "Budi Santoso",
      "email": "budi@example.com",
      "id_role": 2,
      "nama_role": "user",
      "created_at": "2026-09-24T14:00:00.000Z",
      "updated_at": "2026-09-24T14:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error 409:** Email sudah terdaftar.

---

### `POST /api/auth/login`

Login dan mendapatkan JWT token.

**Auth:** Tidak diperlukan

**Request Body (application/json):**
| Field | Tipe | Wajib |
|-------|------|-------|
| `email` | string | Ya |
| `password` | string | Ya |

**Response 200:**
```json
{
  "success": true,
  "message": "Login successful.",
  "data": {
    "user": {
      "id_user": 5,
      "nama_lengkap": "Budi Santoso",
      "email": "budi@example.com",
      "id_role": 2,
      "nama_role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error 401:** Email atau password salah.

---

### `GET /api/auth/me`

Mengambil profil pengguna yang sedang login.

**Auth:** Bearer Token (semua role)

**Response 200:**
```json
{
  "success": true,
  "message": "User profile retrieved successfully.",
  "data": {
    "user": {
      "id_user": 5,
      "nama_lengkap": "Budi Santoso",
      "email": "budi@example.com",
      "id_role": 2,
      "nama_role": "user",
      "created_at": "2026-09-24T14:00:00.000Z",
      "updated_at": "2026-09-24T14:00:00.000Z"
    }
  }
}
```

---

## Laporan Endpoints

### `GET /api/laporan`

Mengambil daftar semua laporan dengan filter dan pagination.

**Auth:** Tidak diperlukan (public)

**Query Parameters:**
| Parameter | Tipe | Keterangan |
|-----------|------|-----------|
| `search` | string | Cari berdasarkan nama barang |
| `kategori` | string | Filter kategori |
| `lokasi` | string | Filter lokasi kejadian |
| `tanggal` | string (YYYY-MM-DD) | Filter tanggal kejadian |
| `status` | string | `hilang` / `ditemukan` / `dikembalikan` |
| `jenis_laporan` | string | `hilang` / `ditemukan` |
| `id_user` | integer | Filter laporan milik user tertentu |
| `page` | integer | Halaman (default: 1) |
| `limit` | integer | Jumlah per halaman (default: 10) |
| `sortBy` | string | Kolom sort (contoh: `created_at`) |
| `sortOrder` | string | `ASC` / `DESC` (default: `DESC`) |

**Response 200:**
```json
{
  "success": true,
  "message": "Laporan list retrieved successfully.",
  "data": {
    "data": [
      {
        "id": 1,
        "id_user": 5,
        "nama_lengkap": "Budi Santoso",
        "jenis_laporan": "hilang",
        "nama_barang": "Dompet Hitam",
        "kategori": "Dompet",
        "lokasi_kejadian": "Kelas 10A",
        "tanggal_kejadian": "2026-09-20",
        "deskripsi": "Dompet hitam kulit berisi KTP dan uang",
        "foto_barang": "/uploads/foto-1234567890.jpg",
        "status_barang": "hilang",
        "created_at": "2026-09-24T14:00:00.000Z",
        "updated_at": "2026-09-24T14:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 42,
      "totalPages": 5
    }
  }
}
```

---

### `GET /api/laporan/:id`

Mengambil detail satu laporan berdasarkan ID.

**Auth:** Tidak diperlukan (public)

**Response 200:**
```json
{
  "success": true,
  "message": "Laporan details retrieved successfully.",
  "data": {
    "laporan": { ... }
  }
}
```

**Error 404:** Laporan tidak ditemukan.

---

### `POST /api/laporan`

Membuat laporan barang hilang atau ditemukan.

**Auth:** Bearer Token (semua role)

**Request Body (multipart/form-data):**
| Field | Tipe | Wajib | Keterangan |
|-------|------|-------|-----------|
| `jenis_laporan` | string | Ya | `hilang` atau `ditemukan` |
| `nama_barang` | string | Ya | Maks. 255 karakter |
| `kategori` | string | Ya | Maks. 100 karakter |
| `lokasi_kejadian` | string | Ya | Maks. 255 karakter |
| `tanggal_kejadian` | string | Ya | Format: `YYYY-MM-DD` |
| `deskripsi` | string | Ya | Deskripsi barang |
| `foto_barang` | file | Tidak | Upload foto barang |

> `status_barang` otomatis diset dari `jenis_laporan`.

**Response 201:**
```json
{
  "success": true,
  "message": "Laporan created successfully.",
  "data": {
    "laporan": { ... }
  }
}
```

---

### `PUT /api/laporan/:id`

Mengupdate laporan. Hanya pemilik laporan atau admin yang bisa mengupdate.

**Auth:** Bearer Token (pemilik atau admin)

**Request Body (multipart/form-data):** *(semua opsional)*
| Field | Tipe | Keterangan |
|-------|------|-----------|
| `jenis_laporan` | string | `hilang` atau `ditemukan` |
| `nama_barang` | string | Maks. 255 karakter |
| `kategori` | string | Maks. 100 karakter |
| `lokasi_kejadian` | string | Maks. 255 karakter |
| `tanggal_kejadian` | string | Format: `YYYY-MM-DD` |
| `deskripsi` | string | Deskripsi barang |
| `foto_barang` | file | Foto baru (menggantikan foto lama) |

**Response 200:**
```json
{
  "success": true,
  "message": "Laporan updated successfully.",
  "data": {
    "laporan": { ... }
  }
}
```

**Error 403:** Bukan pemilik dan bukan admin.  
**Error 404:** Laporan tidak ditemukan.

---

### `DELETE /api/laporan/:id`

Menghapus laporan. Hanya pemilik atau admin.

**Auth:** Bearer Token (pemilik atau admin)

**Response 200:**
```json
{
  "success": true,
  "message": "Laporan deleted successfully.",
  "data": {
    "deleted_id": 1
  }
}
```

---

### `POST /api/laporan/:id/contact`

Mengirim permintaan kontak/klaim barang. Mengembalikan tiket klaim dan info kontak sekolah.

**Auth:** Tidak diperlukan (public)

**Request Body (application/json):**
| Field | Tipe | Wajib | Keterangan |
|-------|------|-------|-----------|
| `pesan` | string | Ya | Pesan atau keterangan klaim |
| `pengirim_nama` | string | Tidak | Nama pengirim |
| `pengirim_kontak` | string | Tidak | Kontak pengirim (WA/email) |

**Response 200:**
```json
{
  "success": true,
  "message": "Permintaan kontak/klaim barang telah dicatat...",
  "data": {
    "id_laporan": 1,
    "nama_barang": "Dompet Hitam",
    "ticket_number": "TKT-1727179200000-1",
    "pesan_klaim": "Saya yakin itu dompet milik saya...",
    "pengirim": {
      "nama": "Budi Santoso",
      "kontak": "08123456789"
    },
    "kontak_resmi_sekolah": {
      "petugas": "Tim Tata Tertib / Kesiswaan SMK Tri Ratna",
      "email": "lostfound@triratna.sch.id",
      "whatsapp": "+6281234567890",
      "lokasi_pengambilan": "Ruang Guru / Tata Usaha SMK Tri Ratna"
    },
    "instruksi": "Silakan hubungi kontak resmi sekolah di atas dengan menunjukkan nomor tiket klaim untuk verifikasi barang."
  }
}
```

---

## Dashboard Endpoints

### `GET /api/dashboard/summary`

Mengambil statistik ringkasan dashboard.

**Auth:** Opsional (public — `myCount: 0` jika tidak login)

**Response 200:**
```json
{
  "success": true,
  "message": "Dashboard summary retrieved.",
  "data": {
    "lostCount": 24,
    "foundCount": 18,
    "myCount": 3
  }
}
```

---

## Admin Endpoints

> **Semua endpoint `/api/admin` memerlukan role `admin`.**
> Request tanpa token atau role `user` akan mendapat 401 / 403.

---

### `GET /api/admin/laporan`

Mengambil semua laporan (sama seperti GET /api/laporan, akses admin).

**Auth:** Bearer Token (admin only)

**Query Parameters:** *(sama dengan GET /api/laporan)*

---

### `PUT /api/admin/laporan/:id`

Mengupdate laporan apapun termasuk `status_barang`.

**Auth:** Bearer Token (admin only)

**Request Body (multipart/form-data):** *(semua opsional)*
| Field | Tipe | Keterangan |
|-------|------|-----------|
| `jenis_laporan` | string | `hilang` atau `ditemukan` |
| `nama_barang` | string | Nama barang |
| `kategori` | string | Kategori |
| `lokasi_kejadian` | string | Lokasi kejadian |
| `tanggal_kejadian` | string | Format: `YYYY-MM-DD` |
| `deskripsi` | string | Deskripsi |
| `status_barang` | string | `hilang` / `ditemukan` / `dikembalikan` |
| `foto_barang` | file | Foto baru |

---

### `PATCH /api/admin/laporan/:id/status`

Update status barang saja.

**Auth:** Bearer Token (admin only)

**Request Body (application/json):**
| Field | Tipe | Wajib | Keterangan |
|-------|------|-------|-----------|
| `status_barang` | string | Ya | `hilang` / `ditemukan` / `dikembalikan` |

**Response 200:**
```json
{
  "success": true,
  "message": "Status laporan updated successfully.",
  "data": {
    "laporan": { ... }
  }
}
```

---

### `DELETE /api/admin/laporan/:id`

Menghapus laporan apapun (termasuk foto terkait).

**Auth:** Bearer Token (admin only)

---

### `GET /api/admin/users`

Mengambil semua pengguna yang terdaftar.

**Auth:** Bearer Token (admin only)

**Response 200:**
```json
{
  "success": true,
  "message": "All users retrieved successfully.",
  "data": {
    "users": [
      {
        "id_user": 1,
        "id_role": 1,
        "nama_role": "admin",
        "nama_lengkap": "Administrator Lost & Found",
        "email": "admin@triratna.sch.id",
        "created_at": "2026-09-01T00:00:00.000Z",
        "updated_at": "2026-09-01T00:00:00.000Z"
      }
    ]
  }
}
```

---

### `PUT /api/admin/users/:id`

Mengupdate data pengguna.

**Auth:** Bearer Token (admin only)

**Request Body (application/json):** *(semua opsional)*
| Field | Tipe | Keterangan |
|-------|------|-----------|
| `nama_lengkap` | string | Nama lengkap baru |
| `email` | string | Email baru (harus unik) |
| `password` | string | Password baru (akan di-hash) |
| `id_role` | integer | ID role baru |

**Error 409:** Email sudah digunakan user lain.  
**Error 400:** `id_role` tidak valid.

---

### `DELETE /api/admin/users/:id`

Menghapus pengguna. Admin tidak bisa menghapus akun sendiri.

**Auth:** Bearer Token (admin only)

**Response 200:**
```json
{
  "success": true,
  "message": "User deleted successfully.",
  "data": {
    "deleted_id": 5
  }
}
```

**Error 400:** Tidak bisa menghapus akun admin sendiri.

---

## Error Codes

| HTTP Status | Keterangan |
|-------------|-----------|
| `200` | OK — Request berhasil |
| `201` | Created — Resource berhasil dibuat |
| `400` | Bad Request — Input tidak valid |
| `401` | Unauthorized — Token tidak ada / tidak valid / expired |
| `403` | Forbidden — Tidak memiliki izin |
| `404` | Not Found — Resource tidak ditemukan |
| `409` | Conflict — Data duplikat (misal: email sudah dipakai) |
| `422` | Unprocessable Entity — Validasi field gagal |
| `500` | Internal Server Error — Error di sisi server |

---

## File Upload

Foto barang disimpan di folder `backend/uploads/` dan diakses via:

```
http://localhost:5000/uploads/<nama-file>
```

**Format:** JPG, JPEG, PNG, GIF, WEBP

---

## Catatan Pengembangan

- **Default Admin:** `admin@triratna.sch.id` / `Admin123`
- **Database:** MySQL — `lost_and_found_db`
- **Port Backend:** `5000` (ubah via `PORT` di `.env`)
