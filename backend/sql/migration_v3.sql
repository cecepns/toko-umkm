-- ==========================================================
-- Migration v3 for existing `umkm_toko_online` database
-- Adds: editable hero/announcement banner texts in store_settings,
--       password reset OTP columns on users
-- ==========================================================

USE `umkm_toko_online`;

ALTER TABLE `store_settings`
  ADD COLUMN `hero_badge` VARCHAR(120) DEFAULT 'TOKO UMKM • Sliyeg, Indramayu' AFTER `tagline`,
  ADD COLUMN `hero_title` VARCHAR(200) DEFAULT 'Belanja Kebutuhan Harian & Produk UMKM Terlengkap' AFTER `hero_badge`,
  ADD COLUMN `hero_subtitle` VARCHAR(300) DEFAULT NULL AFTER `hero_title`;

UPDATE `store_settings`
SET
  `hero_badge` = COALESCE(`hero_badge`, 'TOKO UMKM • Sliyeg, Indramayu'),
  `hero_title` = COALESCE(`hero_title`, 'Belanja Kebutuhan Harian & Produk UMKM Terlengkap'),
  `hero_subtitle` = COALESCE(
    `hero_subtitle`,
    'Buah & sayur segar, sembako, kuliner UMKM, fashion, hingga kebutuhan rumah siap kirim dari Indramayu.'
  )
WHERE `id` = 1;

ALTER TABLE `users`
  ADD COLUMN `reset_code` VARCHAR(10) DEFAULT NULL AFTER `address`,
  ADD COLUMN `reset_expires_at` TIMESTAMP NULL DEFAULT NULL AFTER `reset_code`;
