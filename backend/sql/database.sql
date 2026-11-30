-- ==========================================================
-- Database Schema & Sample Data: UD. Maha Tani
-- Toko Obat dan Pupuk Pertanian - Siwatu, Wonotunggal, Batang
-- ==========================================================

CREATE DATABASE IF NOT EXISTS `ud_mahatani`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `ud_mahatani`;

-- ----------------------------------------------------------
-- 1. Users Table (Admin & Pembeli)
-- ----------------------------------------------------------
DROP TABLE IF EXISTS `order_items`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `payment_accounts`;
DROP TABLE IF EXISTS `product_images`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `sub_categories`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `users`;

CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(30) DEFAULT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'buyer') NOT NULL DEFAULT 'buyer',
  `address` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 2. Categories Table
-- ----------------------------------------------------------
CREATE TABLE `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `icon_name` VARCHAR(60) DEFAULT 'Sprout',
  `image_url` VARCHAR(255) DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_categories_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 3. Sub-Categories Table
-- ----------------------------------------------------------
CREATE TABLE `sub_categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_sub_categories_slug` (`slug`),
  KEY `idx_sub_categories_category_id` (`category_id`),
  CONSTRAINT `fk_sub_categories_category`
    FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 4. Products Table
-- ----------------------------------------------------------
CREATE TABLE `products` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` INT UNSIGNED NOT NULL,
  `sub_category_id` INT UNSIGNED DEFAULT NULL,
  `name` VARCHAR(180) NOT NULL,
  `slug` VARCHAR(200) NOT NULL,
  `sku` VARCHAR(60) DEFAULT NULL,
  `price` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `discount_price` DECIMAL(12, 2) DEFAULT NULL,
  `stock` INT NOT NULL DEFAULT 0,
  `unit` VARCHAR(40) NOT NULL DEFAULT 'Pcs',
  `weight_gram` INT NOT NULL DEFAULT 500,
  `description` TEXT DEFAULT NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `sold_count` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_products_slug` (`slug`),
  KEY `idx_products_category` (`category_id`),
  KEY `idx_products_sub_category` (`sub_category_id`),
  CONSTRAINT `fk_products_category`
    FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_products_sub_category`
    FOREIGN KEY (`sub_category_id`) REFERENCES `sub_categories` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 5. Product Images Table (Multiple Images Per Product)
-- ----------------------------------------------------------
CREATE TABLE `product_images` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `image_url` VARCHAR(255) NOT NULL,
  `is_primary` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_product_images_product` (`product_id`),
  CONSTRAINT `fk_product_images_product`
    FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 6. Payment Accounts Table (Bank Transfer & QRIS)
-- ----------------------------------------------------------
CREATE TABLE `payment_accounts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `type` ENUM('bank_transfer', 'qris') NOT NULL DEFAULT 'bank_transfer',
  `bank_name` VARCHAR(100) NOT NULL,
  `account_number` VARCHAR(80) DEFAULT NULL,
  `account_holder` VARCHAR(120) DEFAULT NULL,
  `qris_image_url` VARCHAR(255) DEFAULT NULL,
  `notes` VARCHAR(255) DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 7. Orders Table
-- ----------------------------------------------------------
CREATE TABLE `orders` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_code` VARCHAR(40) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `payment_account_id` INT UNSIGNED DEFAULT NULL,
  `payment_type` ENUM('bank_transfer', 'qris') NOT NULL DEFAULT 'bank_transfer',
  `payment_bank_name` VARCHAR(100) NOT NULL,
  `payment_account_number` VARCHAR(80) DEFAULT NULL,
  `payment_account_holder` VARCHAR(120) DEFAULT NULL,
  `payment_qris_image_url` VARCHAR(255) DEFAULT NULL,
  `recipient_name` VARCHAR(120) NOT NULL,
  `recipient_phone` VARCHAR(30) NOT NULL,
  `shipping_address` TEXT NOT NULL,
  `notes` TEXT DEFAULT NULL,
  `subtotal` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `shipping_cost` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `payment_proof_url` VARCHAR(255) DEFAULT NULL,
  `status` ENUM('pending', 'waiting_verification', 'paid', 'processing', 'shipped', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_orders_code` (`order_code`),
  KEY `idx_orders_user` (`user_id`),
  KEY `idx_orders_status` (`status`),
  CONSTRAINT `fk_orders_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_orders_payment_account`
    FOREIGN KEY (`payment_account_id`) REFERENCES `payment_accounts` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 8. Order Items Table
-- ----------------------------------------------------------
CREATE TABLE `order_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` INT UNSIGNED NOT NULL,
  `product_id` INT UNSIGNED DEFAULT NULL,
  `product_name` VARCHAR(180) NOT NULL,
  `product_image` VARCHAR(255) DEFAULT NULL,
  `unit` VARCHAR(40) NOT NULL DEFAULT 'Pcs',
  `price` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `quantity` INT NOT NULL DEFAULT 1,
  `subtotal` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  KEY `idx_order_items_order` (`order_id`),
  CONSTRAINT `fk_order_items_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_order_items_product`
    FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `banners` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(160) NOT NULL,
  `subtitle` VARCHAR(255) DEFAULT NULL,
  `image_url` VARCHAR(255) NOT NULL,
  `link_url` VARCHAR(255) DEFAULT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `store_settings` (
  `id` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `store_name` VARCHAR(120) NOT NULL DEFAULT 'UD. Maha Tani',
  `tagline` VARCHAR(180) DEFAULT 'Toko Obat & Pupuk Pertanian • Sejak 2019',
  `address` TEXT DEFAULT NULL,
  `phone` VARCHAR(40) DEFAULT NULL,
  `instagram_url` VARCHAR(255) DEFAULT NULL,
  `tiktok_url` VARCHAR(255) DEFAULT NULL,
  `facebook_url` VARCHAR(255) DEFAULT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `store_settings` (`id`, `store_name`, `tagline`, `address`, `phone`) VALUES
(1, 'UD. Maha Tani', 'Toko Obat & Pupuk Pertanian • Sejak 2019', 'Jl. Raya Siwatu, Wonotunggal, Kab. Batang, Jawa Tengah', '081229001234');

-- ==========================================================
-- Sample Seed Data
-- ==========================================================

-- Password untuk admin@mahatani.id: admin123
-- Password untuk budi@petani.id: pembeli123
INSERT INTO `users` (`id`, `name`, `email`, `phone`, `password_hash`, `role`, `address`) VALUES
(1, 'Admin UD. Maha Tani', 'admin@mahatani.id', '081229001234', '$2a$10$5kJcjwMfpacrAZgpgnkkjO9RAr7PMu.fudAJZk8ycZUWJZ6ML5ZaC', 'admin', 'Jl. Raya Siwatu, Wonotunggal, Kab. Batang, Jawa Tengah'),
(2, 'Budi Santoso', 'budi@petani.id', '085641234567', '$2a$10$GtxH6T2vNKubbviD0LsOMO3yKWPHc1DB7sNchag/d7frE1RiH/JlK', 'buyer', 'Desa Brokoh, Kec. Wonotunggal, Kab. Batang');

INSERT INTO `categories` (`id`, `name`, `slug`, `description`, `icon_name`, `is_active`) VALUES
(1, 'Pupuk & Nutrisi', 'pupuk-nutrisi', 'Pupuk makro, mikro, organik, dan ZPT tanaman', 'Sprout', 1),
(2, 'Obat Pertanian', 'obat-pertanian', 'Fungisida, insektisida, herbisida, dan bakterisida', 'ShieldCheck', 1),
(3, 'Benih Unggul', 'benih-unggul', 'Benih padi, hortikultura, dan sayuran berkualitas', 'Wheat', 1),
(4, 'Alat Semprot & Tani', 'alat-semprot-tani', 'Tangki sprayer elektrik, manual, dan perlengkapan kebun', 'Wrench', 1),
(5, 'Hidroponik', 'hidroponik', 'Nutrisi AB Mix, netpot, rockwool, dan instalasi', 'Droplets', 1),
(6, 'Mulsa & Media Tanam', 'mulsa-media-tanam', 'Plastik mulsa perak hitam, cocopeat, sekam bakar', 'Layers', 1);

INSERT INTO `sub_categories` (`id`, `category_id`, `name`, `slug`, `description`, `is_active`) VALUES
(1, 1, 'Pupuk NPK & Urea', 'pupuk-npk-urea', 'Pupuk majemuk NPK dan nitrogen untuk fase vegetatif & generatif', 1),
(2, 1, 'Pupuk Daun & ZPT', 'pupuk-daun-zpt', 'Pupuk cair daun dan zat pengatur tumbuh', 1),
(3, 2, 'Fungisida', 'fungisida', 'Pengendali penyakit jamur pada tanaman pangan & hortikultura', 1),
(4, 2, 'Insektisida', 'insektisida', 'Pengendali hama ulat, wereng, thrips, dan kutu daun', 1),
(5, 2, 'Herbisida', 'herbisida', 'Pembasmi gulma selektif dan non-selektif', 1),
(6, 3, 'Benih Sayuran', 'benih-sayuran', 'Benih cabai, bawang merah, tomat, dan terong', 1),
(7, 3, 'Benih Padi & Jagung', 'benih-padi-jagung', 'Benih padi hibrida dan inbrida tahan hama', 1),
(8, 4, 'Sprayer Elektrik', 'sprayer-elektrik', 'Tangki semprot baterai kapasitas 16 liter', 1),
(9, 4, 'Nozzle & Sparepart', 'nozzle-sparepart', 'Spuyer kabut, selang, dan aki sprayer', 1),
(10, 5, 'Nutrisi AB Mix', 'nutrisi-ab-mix', 'Nutrisi lengkap hidroponik daun dan buah', 1),
(11, 6, 'Plastik Mulsa', 'plastik-mulsa', 'Mulsa plastik perak hitam berbagai ukuran', 1),
(12, 6, 'Media Tanam Organik', 'media-tanam-organik', 'Cocopeat, kompos, dan sekam bakar steril', 1);

INSERT INTO `products` (`id`, `category_id`, `sub_category_id`, `name`, `slug`, `sku`, `price`, `discount_price`, `stock`, `unit`, `weight_gram`, `description`, `is_featured`, `is_active`, `sold_count`) VALUES
(1, 3, 6, 'Benih Bawang Merah Merdeka F1 50 Gram', 'benih-bawang-merah-merdeka-f1-50g', 'BNH-MRD-50', 225000, 210000, 42, '50 Gram', 100, 'Benih bawang merah unggulan tahan penyakit layu fusarium, umbi besar dan merah cerah. Cocok ditanam di dataran rendah hingga menengah.', 1, 1, 84),
(2, 2, 3, 'Abado 80 WP Fungisida Sistemik 100 Gram', 'abado-80-wp-fungisida-100g', 'OBT-ABD-100', 48000, 42000, 65, '100 Gram', 150, 'Fungisida protektif dan kuratif berbentuk tepung yang dapat disuspensikan untuk mengendalikan bercak daun, patek (antraknosa), dan busuk buah.', 1, 1, 142),
(3, 1, 1, 'Pupuk NPK Mutiara 16-16-16 Original 5 Kg', 'pupuk-npk-mutiara-16-16-16-5kg', 'PPK-NPK-5K', 98000, NULL, 120, '5 Kg', 5000, 'Pupuk majemuk seimbang dengan kandungan Nitrogen 16%, Fosfat 16%, dan Kalium 16% untuk merangsang pertumbuhan akar, batang, dan buah.', 1, 1, 210),
(4, 2, 4, 'Insektisida Prevathon 50 SC 250 ml', 'insektisida-prevathon-50-sc-250ml', 'OBT-PRV-250', 135000, 124000, 38, '250 ml', 350, 'Insektisida sistemik berbahan aktif klorantraniliprol efektif membasmi ulat grayak, penggerek batang padi, dan ulat buah tanpa merusak musuh alami.', 1, 1, 95),
(5, 1, 2, 'Pupuk Cair Gandasil B & D Paket Hemat', 'pupuk-cair-gandasil-paket-hemat', 'PPK-GND-PKT', 45000, 39000, 80, 'Paket 2x100g', 250, 'Paket pupuk daun lengkap Gandasil D (vegetatif) dan Gandasil B (pembungaan & pembuahan) dilengkapi unsur mikro.', 1, 1, 118),
(6, 4, 8, 'Tangki Sprayer Elektrik 16 Liter CBA Tipe 4', 'tangki-sprayer-elektrik-16l-cba', 'ALT-SPR-16L', 585000, 545000, 14, '1 Unit', 6500, 'Sprayer elektrik kapasitas 16 liter dengan baterai 12V 8Ah tahan lama, tekanan semprot stabil, dilengkapi 4 jenis nozzle.', 1, 1, 31),
(7, 2, 5, 'Herbisida Roundup 486 SL 1 Liter', 'herbisida-roundup-486-sl-1l', 'OBT-RND-1L', 115000, NULL, 54, '1 Liter', 1200, 'Herbisida purna tumbuh sistemik berbahan aktif glifosat untuk mengendalikan gulma berdaun lebar dan sempit sampai ke akar.', 0, 1, 77),
(8, 5, 10, 'Nutrisi Hidroponik AB Mix Sayuran Daun 5 Liter', 'nutrisi-hidroponik-ab-mix-5l', 'HDR-ABM-5L', 35000, 30000, 90, 'Pekat 5L', 600, 'Nutrisi hidroponik formulasi seimbang untuk selada, pakcoy, kangkung, dan bayam. Larut sempurna tanpa endapan.', 0, 1, 64);

-- Sample product_images dikosongkan agar card produk menampilkan placeholder soft-gray yang rapi
-- hingga admin mengunggah foto produk asli melalui panel admin.

INSERT INTO `payment_accounts` (`id`, `type`, `bank_name`, `account_number`, `account_holder`, `qris_image_url`, `notes`, `is_active`) VALUES
(1, 'bank_transfer', 'Bank BRI', '5890-01-012345-53-1', 'UD. MAHA TANI', NULL, 'Transfer sesuai nominal hingga 3 digit terakhir dan unggah bukti transfer.', 1),
(2, 'bank_transfer', 'Bank BCA', '3620-8812-90', 'UD. MAHA TANI', NULL, 'Bebas biaya admin antar sesama BCA.', 1),
(3, 'qris', 'QRIS UD. Maha Tani', NULL, 'UD. MAHA TANI BATANG', '/uploads/samples/qris-mahatani.png', 'Scan QRIS melalui aplikasi e-wallet atau mobile banking apa saja.', 1);

INSERT INTO `orders` (`id`, `order_code`, `user_id`, `payment_account_id`, `payment_type`, `payment_bank_name`, `payment_account_number`, `payment_account_holder`, `recipient_name`, `recipient_phone`, `shipping_address`, `notes`, `subtotal`, `shipping_cost`, `total_amount`, `status`) VALUES
(1, 'MT-20261130-001', 2, 1, 'bank_transfer', 'Bank BRI', '5890-01-012345-53-1', 'UD. MAHA TANI', 'Budi Santoso', '085641234567', 'Desa Brokoh RT 02 RW 01, Kec. Wonotunggal, Kab. Batang', 'Kirim sore hari', 294000, 15000, 309000, 'processing');

INSERT INTO `order_items` (`order_id`, `product_id`, `product_name`, `product_image`, `unit`, `price`, `quantity`, `subtotal`) VALUES
(1, 1, 'Benih Bawang Merah Merdeka F1 50 Gram', '/uploads/samples/benih-bawang-1.png', '50 Gram', 210000, 1, 210000),
(1, 2, 'Abado 80 WP Fungisida Sistemik 100 Gram', '/uploads/samples/fungisida-1.png', '100 Gram', 42000, 2, 84000);
