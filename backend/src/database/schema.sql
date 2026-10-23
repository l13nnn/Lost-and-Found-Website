CREATE TABLE IF NOT EXISTS `role` (
  `id_role` INT AUTO_INCREMENT PRIMARY KEY,
  `nama_role` VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user` (
  `id_user` INT AUTO_INCREMENT PRIMARY KEY,
  `id_role` INT NOT NULL,
  `nama_lengkap` VARCHAR(255) NOT NULL,
  `foto_profil` LONGTEXT NULL,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_user_role` FOREIGN KEY (`id_role`) REFERENCES `role` (`id_role`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `laporan` (
  `id_laporan` INT AUTO_INCREMENT PRIMARY KEY,
  `id_user` INT NOT NULL,
  `jenis_laporan` ENUM('hilang', 'ditemukan') NOT NULL,
  `nama_barang` VARCHAR(255) NOT NULL,
  `kategori` VARCHAR(100) NOT NULL,
  `lokasi_kejadian` VARCHAR(255) NOT NULL,
  `tanggal_kejadian` DATE NOT NULL,
  `deskripsi` TEXT NOT NULL,
  `foto_barang` VARCHAR(255) DEFAULT NULL,
  `status_barang` ENUM('hilang', 'belum_ditemukan', 'ditemukan', 'dikembalikan', 'sudah_dikembalikan') NOT NULL DEFAULT 'hilang',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_laporan_user` FOREIGN KEY (`id_user`) REFERENCES `user` (`id_user`) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_laporan_nama_barang` (`nama_barang`),
  INDEX `idx_laporan_kategori` (`kategori`),
  INDEX `idx_laporan_status_barang` (`status_barang`),
  INDEX `idx_laporan_jenis_laporan` (`jenis_laporan`),
  INDEX `idx_laporan_tanggal_kejadian` (`tanggal_kejadian`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;