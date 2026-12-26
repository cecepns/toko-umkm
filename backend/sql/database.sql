-- ==========================================================
-- Database Schema & Sample Data: TOKO UMKM
-- Toko Online Kebutuhan Harian & Produk UMKM
-- Gang Nyilapda Kriya, RT.30/RW.07, Desa Tugu Lor, Kec. Sliyeg, Kab. Indramayu, Jawa Barat 45281
-- ==========================================================

CREATE DATABASE IF NOT EXISTS `umkm_toko_online`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `umkm_toko_online`;

-- ----------------------------------------------------------
-- Drop tables in reverse foreign-key order
-- ----------------------------------------------------------
DROP TABLE IF EXISTS `order_returns`;
DROP TABLE IF EXISTS `product_reviews`;
DROP TABLE IF EXISTS `order_tracking_logs`;
DROP TABLE IF EXISTS `banners`;
DROP TABLE IF EXISTS `memberships`;
DROP TABLE IF EXISTS `order_items`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `payment_accounts`;
DROP TABLE IF EXISTS `product_images`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `sub_categories`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `store_settings`;

-- ----------------------------------------------------------
-- 1. Users Table (Admin & Pembeli)
-- ----------------------------------------------------------
CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(30) DEFAULT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'buyer', 'courier') NOT NULL DEFAULT 'buyer',
  `branch_name` VARCHAR(100) DEFAULT NULL,
  `address` TEXT DEFAULT NULL,
  `reset_code` VARCHAR(10) DEFAULT NULL,
  `reset_expires_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 2. Categories Table (with icon upload & membership link)
-- ----------------------------------------------------------
CREATE TABLE `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `icon_name` VARCHAR(60) DEFAULT 'ShoppingBag',
  `image_url` VARCHAR(255) DEFAULT NULL,
  `has_membership` TINYINT(1) NOT NULL DEFAULT 0,
  `membership_fee` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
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
-- 4. Products Table (with optional max 1-minute video)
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
  `video_url` VARCHAR(255) DEFAULT NULL,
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
-- 7. Orders Table (with shipping method, resi/barcode & step tracking)
-- ----------------------------------------------------------
CREATE TABLE `orders` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_code` VARCHAR(40) NOT NULL,
  `tracking_number` VARCHAR(60) DEFAULT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `payment_account_id` INT UNSIGNED DEFAULT NULL,
  `payment_type` ENUM('bank_transfer', 'qris', 'cod') NOT NULL DEFAULT 'bank_transfer',
  `payment_bank_name` VARCHAR(100) NOT NULL DEFAULT 'COD',
  `payment_account_number` VARCHAR(80) DEFAULT NULL,
  `payment_account_holder` VARCHAR(120) DEFAULT NULL,
  `payment_qris_image_url` VARCHAR(255) DEFAULT NULL,
  `shipping_method` ENUM('cod', 'custom_shipping', 'member_free') NOT NULL DEFAULT 'custom_shipping',
  `courier_name` VARCHAR(80) DEFAULT NULL,
  `assigned_courier_id` INT UNSIGNED DEFAULT NULL,
  `branch_name` VARCHAR(100) DEFAULT NULL,
  `courier_state` ENUM('pending', 'loaded', 'in_transit', 'delivered', 'delayed', 'transferred') NOT NULL DEFAULT 'pending',
  `delivery_photo_url` VARCHAR(255) DEFAULT NULL,
  `delivery_note` VARCHAR(255) DEFAULT NULL,
  `delivered_at` TIMESTAMP NULL DEFAULT NULL,
  `recipient_name` VARCHAR(120) NOT NULL,
  `recipient_phone` VARCHAR(30) NOT NULL,
  `shipping_address` TEXT NOT NULL,
  `notes` TEXT DEFAULT NULL,
  `subtotal` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `shipping_cost` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `cod_fee` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `payment_proof_url` VARCHAR(255) DEFAULT NULL,
  `status` ENUM('pending', 'waiting_verification', 'paid', 'processing', 'ready_to_ship', 'shipped', 'delivered', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_orders_code` (`order_code`),
  UNIQUE KEY `uk_orders_tracking_number` (`tracking_number`),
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

-- ----------------------------------------------------------
-- 9. Order Tracking Logs (Step-by-Step Scan History)
-- ----------------------------------------------------------
CREATE TABLE `order_tracking_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` INT UNSIGNED NOT NULL,
  `status` VARCHAR(40) NOT NULL,
  `title` VARCHAR(120) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `location` VARCHAR(120) DEFAULT NULL,
  `scanned_by` INT UNSIGNED DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_tracking_logs_order` (`order_id`),
  CONSTRAINT `fk_tracking_logs_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 10. Product Reviews Table (Rating, Comment & Photo)
-- ----------------------------------------------------------
CREATE TABLE `product_reviews` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` INT UNSIGNED NOT NULL,
  `product_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `rating` TINYINT UNSIGNED NOT NULL,
  `comment` TEXT DEFAULT NULL,
  `photo_url` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_review_order_product` (`order_id`, `product_id`),
  KEY `idx_reviews_product` (`product_id`),
  CONSTRAINT `fk_reviews_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_reviews_product`
    FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_reviews_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 11. Order Returns / Refunds Table (Retur & Pengembalian Dana)
-- ----------------------------------------------------------
CREATE TABLE `order_returns` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `return_code` VARCHAR(40) NOT NULL,
  `order_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `reason` VARCHAR(160) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `refund_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `refund_method` VARCHAR(120) DEFAULT NULL,
  `evidence_url` VARCHAR(255) DEFAULT NULL,
  `status` ENUM('pending', 'approved', 'refunded', 'rejected') NOT NULL DEFAULT 'pending',
  `admin_notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_returns_code` (`return_code`),
  KEY `idx_returns_order` (`order_id`),
  KEY `idx_returns_user` (`user_id`),
  CONSTRAINT `fk_returns_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_returns_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 12. Memberships Table (Member Buah & Sayur - Rp 20.000/bulan)
-- ----------------------------------------------------------
CREATE TABLE `memberships` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `member_code` VARCHAR(40) NOT NULL,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `category_id` INT UNSIGNED DEFAULT NULL,
  `ktp_name` VARCHAR(120) NOT NULL,
  `nik` VARCHAR(16) NOT NULL,
  `phone` VARCHAR(30) DEFAULT NULL,
  `payment_method` ENUM('potongan_atm', 'potongan_manual') NOT NULL DEFAULT 'potongan_manual',
  `atm_bank_name` VARCHAR(80) DEFAULT NULL,
  `atm_account_number` VARCHAR(60) DEFAULT NULL,
  `payment_account_id` INT UNSIGNED DEFAULT NULL,
  `payment_proof_url` VARCHAR(255) DEFAULT NULL,
  `monthly_fee` DECIMAL(12, 2) NOT NULL DEFAULT 20000.00,
  `status` ENUM('pending', 'active', 'expired', 'rejected') NOT NULL DEFAULT 'pending',
  `notes` TEXT DEFAULT NULL,
  `started_at` TIMESTAMP NULL DEFAULT NULL,
  `expires_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_memberships_code` (`member_code`),
  UNIQUE KEY `uk_memberships_nik` (`nik`),
  KEY `idx_memberships_user` (`user_id`),
  KEY `idx_memberships_status` (`status`),
  CONSTRAINT `fk_memberships_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_memberships_category`
    FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_memberships_payment_account`
    FOREIGN KEY (`payment_account_id`) REFERENCES `payment_accounts` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `banners` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(160) DEFAULT NULL,
  `subtitle` VARCHAR(255) DEFAULT NULL,
  `image_url` VARCHAR(255) NOT NULL,
  `link_url` VARCHAR(255) DEFAULT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `store_settings` (
  `id` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `store_name` VARCHAR(120) NOT NULL DEFAULT 'TOKO UMKM',
  `tagline` VARCHAR(180) DEFAULT 'Belanja Kebutuhan Harian & Produk UMKM Terlengkap',
  `hero_badge` VARCHAR(120) DEFAULT 'TOKO UMKM • Sliyeg, Indramayu',
  `hero_title` VARCHAR(200) DEFAULT 'Belanja Kebutuhan Harian & Produk UMKM Terlengkap',
  `hero_subtitle` VARCHAR(300) DEFAULT NULL,
  `address` TEXT DEFAULT NULL,
  `phone` VARCHAR(40) DEFAULT NULL,
  `default_shipping_cost` DECIMAL(12, 2) NOT NULL DEFAULT 15000.00,
  `free_shipping_min` DECIMAL(12, 2) NOT NULL DEFAULT 100000.00,
  `gercep_fresh_min` DECIMAL(12, 2) NOT NULL DEFAULT 30000.00,
  `cod_admin_fee` DECIMAL(12, 2) NOT NULL DEFAULT 5000.00,
  `membership_fee` DECIMAL(12, 2) NOT NULL DEFAULT 20000.00,
  `instagram_url` VARCHAR(255) DEFAULT NULL,
  `tiktok_url` VARCHAR(255) DEFAULT NULL,
  `facebook_url` VARCHAR(255) DEFAULT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `store_settings` (`id`, `store_name`, `tagline`, `hero_badge`, `hero_title`, `hero_subtitle`, `address`, `phone`, `default_shipping_cost`, `free_shipping_min`, `gercep_fresh_min`, `cod_admin_fee`, `membership_fee`) VALUES
(1, 'TOKO UMKM', 'Belanja Kebutuhan Harian & Produk UMKM Terlengkap', 'TOKO UMKM • Sliyeg, Indramayu', 'Belanja Kebutuhan Harian & Produk UMKM Terlengkap', 'Buah & sayur segar, sembako, kuliner UMKM, fashion, hingga kebutuhan rumah siap kirim dari Indramayu.', 'Gang Nyilapda Kriya, RT.30/RW.07, Desa Tugu Lor, Kec. Sliyeg, Kab. Indramayu, Jawa Barat 45281, Indonesia', '081229001234', 15000.00, 100000.00, 30000.00, 5000.00, 20000.00);

-- ==========================================================
-- Sample Seed Data
-- ==========================================================

-- Password untuk admin@mahatani.id: admin123
-- Password untuk budi@petani.id: pembeli123
INSERT INTO `users` (`id`, `name`, `email`, `phone`, `password_hash`, `role`, `address`) VALUES
(1, 'Admin TOKO UMKM', 'admin@mahatani.id', '081229001234', '$2a$10$5kJcjwMfpacrAZgpgnkkjO9RAr7PMu.fudAJZk8ycZUWJZ6ML5ZaC', 'admin', 'Gang Nyilapda Kriya, RT.30/RW.07, Desa Tugu Lor, Kec. Sliyeg, Kab. Indramayu, Jawa Barat 45281, Indonesia'),
(2, 'Siti Aminah', 'budi@petani.id', '085641234567', '$2a$10$GtxH6T2vNKubbviD0LsOMO3yKWPHc1DB7sNchag/d7frE1RiH/JlK', 'buyer', 'Desa Tugu Lor, Kec. Sliyeg, Kab. Indramayu');

INSERT INTO `categories` (`id`, `name`, `slug`, `description`, `icon_name`, `image_url`, `has_membership`, `membership_fee`, `is_active`) VALUES
(1, 'Buah & Sayur', 'buah-sayur', 'Buah segar, sayuran harian, dan program member hemat bulanan', 'Apple', '/uploads/samples/cat-buah-sayur.png', 1, 20000.00, 1),
(2, 'Sembako & Harian', 'sembako-harian', 'Beras, minyak goreng, gula, telur, dan kebutuhan pokok', 'ShoppingBasket', '/uploads/samples/cat-sembako.png', 0, 0.00, 1),
(3, 'Makanan & Minuman', 'makanan-minuman', 'Kuliner UMKM, camilan khas, kopi, dan minuman segar', 'Utensils', '/uploads/samples/cat-kuliner.png', 0, 0.00, 1),
(4, 'Fashion & Aksesoris', 'fashion-aksesoris', 'Pakaian pria wanita, sepatu, tas, dan aksesoris harian', 'Shirt', '/uploads/samples/cat-fashion.png', 0, 0.00, 1),
(5, 'Rumah Tangga', 'rumah-tangga', 'Perlengkapan dapur, kebersihan, dan kebutuhan rumah', 'Home', '/uploads/samples/cat-rumah-tangga.png', 0, 0.00, 1),
(6, 'Elektronik & Gadget', 'elektronik-gadget', 'Aksesoris HP, lampu LED, dan peralatan elektronik praktis', 'Smartphone', '/uploads/samples/cat-elektronik.png', 0, 0.00, 1);

INSERT INTO `sub_categories` (`id`, `category_id`, `name`, `slug`, `description`, `is_active`) VALUES
(1, 1, 'Buah Segar', 'buah-segar', 'Mangga Indramayu, pisang, apel, jeruk, dan buah lokal segar', 1),
(2, 1, 'Sayuran Harian', 'sayuran-harian', 'Bayam, kangkung, wortel, tomat, dan bumbu dapur segar', 1),
(3, 2, 'Beras & Minyak', 'beras-minyak', 'Beras premium, minyak goreng kemasan, dan tepung', 1),
(4, 2, 'Gula, Kopi & Teh', 'gula-kopi-teh', 'Kebutuhan dapur harian keluarga', 1),
(5, 3, 'Camilan & Keripik UMKM', 'camilan-keripik-umkm', 'Keripik mangga, kerupuk melarat, dan aneka snack UMKM', 1),
(6, 3, 'Minuman Kemasan', 'minuman-kemasan', 'Sirup, sari buah, dan minuman siap saji', 1),
(7, 4, 'Pakaian & Kaos', 'pakaian-kaos', 'Kaos, kemeja, dan busana harian nyaman', 1),
(8, 4, 'Sepatu & Tas', 'sepatu-tas', 'Sneakers, sandal, dan tas kasual', 1),
(9, 5, 'Peralatan Dapur', 'peralatan-dapur', 'Wajan, panci, wadah makanan, dan alat masak', 1),
(10, 5, 'Kebersihan Rumah', 'kebersihan-rumah', 'Deterjen, sabun cuci piring, dan pewangi', 1),
(11, 6, 'Aksesoris HP', 'aksesoris-hp', 'Kabel data, charger, powerbank, dan headset', 1),
(12, 6, 'Peralatan Rumah Elektronik', 'peralatan-rumah-elektronik', 'Lampu LED, kipas mini, dan setrika', 1);

INSERT INTO `products` (`id`, `category_id`, `sub_category_id`, `name`, `slug`, `sku`, `price`, `discount_price`, `stock`, `unit`, `weight_gram`, `description`, `is_featured`, `is_active`, `sold_count`) VALUES
(1, 1, 1, 'Mangga Gedong Gincu Indramayu Segar 1 Kg', 'mangga-gedong-gincu-indramayu-1kg', 'BS-MGG-1K', 38000, 32000, 50, '1 Kg', 1000, 'Mangga Gedong Gincu asli Indramayu pilihan matang pohon, manis harum dan segar setiap hari.', 1, 1, 128),
(2, 1, 2, 'Paket Sayur Segar Harian + Tomat & Cabai', 'paket-sayur-segar-harian', 'BS-SYR-PKT', 28000, 24000, 65, '1 Paket', 800, 'Paket sayur segar petik harian berisi bayam, wortel, tomat, bawang merah, dan cabai merah.', 1, 1, 142),
(3, 2, 3, 'Beras Premium Pandan Wangi Pulen 5 Kg', 'beras-premium-pandan-wangi-5kg', 'SMB-BRS-5K', 78000, NULL, 120, '5 Kg', 5000, 'Beras pilihan berkualitas tinggi, pulen, putih bersih alami tanpa pemutih dan pewangi buatan.', 1, 1, 210),
(4, 2, 3, 'Minyak Goreng Kemasan Pouch 2 Liter', 'minyak-goreng-pouch-2l', 'SMB-MYK-2L', 38000, 35500, 85, '2 Liter', 2000, 'Minyak goreng kelapa sawit jernih 2 kali penyaringan, cocok untuk gorengan renyah.', 1, 1, 165),
(5, 3, 5, 'Keripik Mangga Renyah Khas Indramayu 200g', 'keripik-mangga-renyah-indramayu-200g', 'KUL-KRP-200', 25000, 21500, 80, '200 Gram', 250, 'Keripik buah mangga asli produksi UMKM Indramayu, diolah dengan vacuum frying tanpa pengawet.', 1, 1, 118),
(6, 4, 7, 'Kaos Katun Combed 30s Unisex Premium', 'kaos-katun-combed-30s-unisex', 'FSH-KOS-30S', 69000, 59000, 45, '1 Pcs', 250, 'Kaos harian bahan katun combed 30s adem, menyerap keringat, jahitan rapi cocok untuk santai.', 1, 1, 74),
(7, 5, 9, 'Set Wadah Penyimpanan Makanan Kedap Udara 5 Pcs', 'set-wadah-makanan-5pcs', 'RTG-WDH-5P', 65000, 54000, 40, '1 Set', 650, 'Set kotak makan food grade BPA Free isi 5 ukuran, rapat anti tumpah dan aman untuk kulkas.', 0, 1, 52),
(8, 6, 11, 'Kabel Data Fast Charging Type-C 1 Meter', 'kabel-data-fast-charging-type-c', 'ELK-KBL-TC', 29000, 24000, 90, '1 Pcs', 100, 'Kabel charger dan transfer data Type-C support fast charging hingga 3A dengan bahan braided kuat.', 0, 1, 91);

INSERT INTO `payment_accounts` (`id`, `type`, `bank_name`, `account_number`, `account_holder`, `qris_image_url`, `notes`, `is_active`) VALUES
(1, 'bank_transfer', 'Bank BRI', '5890-0101-2345-531', 'TOKO UMKM', NULL, 'Transfer sesuai nominal dan unggah bukti transfer.', 1),
(2, 'bank_transfer', 'Bank BCA', '3620-8812-90', 'TOKO UMKM', NULL, 'Bebas biaya admin antar sesama BCA.', 1),
(3, 'qris', 'QRIS TOKO UMKM', NULL, 'TOKO UMKM INDRAMAYU', '/uploads/samples/qris-mahatani.png', 'Scan QRIS melalui aplikasi e-wallet atau mobile banking apa saja.', 1);

INSERT INTO `orders` (`id`, `order_code`, `tracking_number`, `user_id`, `payment_account_id`, `payment_type`, `payment_bank_name`, `payment_account_number`, `payment_account_holder`, `shipping_method`, `courier_name`, `recipient_name`, `recipient_phone`, `shipping_address`, `notes`, `subtotal`, `shipping_cost`, `cod_fee`, `total_amount`, `status`) VALUES
(1, 'UMKM-20261201-001', 'RESI-UMKM-261201-001', 2, 1, 'bank_transfer', 'Bank BRI', '5890-0101-2345-531', 'TOKO UMKM', 'custom_shipping', 'Kurir Toko', 'Siti Aminah', '085641234567', 'Desa Tugu Lor RT 02 RW 01, Kec. Sliyeg, Kab. Indramayu', 'Kirim sore hari', 80000, 15000, 0, 95000, 'processing');

INSERT INTO `order_items` (`order_id`, `product_id`, `product_name`, `product_image`, `unit`, `price`, `quantity`, `subtotal`) VALUES
(1, 1, 'Mangga Gedong Gincu Indramayu Segar 1 Kg', NULL, '1 Kg', 32000, 1, 32000),
(1, 2, 'Paket Sayur Segar Harian + Tomat & Cabai', NULL, '1 Paket', 24000, 2, 48000);

INSERT INTO `order_tracking_logs` (`order_id`, `status`, `title`, `description`, `location`) VALUES
(1, 'paid', 'Pembayaran Dikonfirmasi', 'Pembayaran telah diterima oleh toko.', 'TOKO UMKM Sliyeg'),
(1, 'processing', 'Pesanan Sedang Diproses', 'Pesanan sedang disiapkan dan dikemas oleh tim toko.', 'Gudang TOKO UMKM Indramayu');

INSERT INTO `banners` (`id`, `title`, `subtitle`, `image_url`, `link_url`, `sort_order`, `is_active`) VALUES
(1, NULL, NULL, '/uploads/samples/banner-buah-sayur.jpeg', '/katalog?category_id=1', 1, 1),
(2, NULL, NULL, '/uploads/samples/banner-produk-umkm.jpeg', '/katalog?category_id=3', 2, 1),
(3, NULL, NULL, '/uploads/samples/banner-sembako.jpeg', '/katalog?category_id=2', 3, 1);
