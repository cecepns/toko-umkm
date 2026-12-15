-- ==========================================================
-- Migration v2 for existing `umkm_toko_online` database
-- Adds: product video, shipping options, tracking logs & barcode resi,
--       buyer reviews & ratings, order returns/refunds, shipping settings
-- ==========================================================

USE `umkm_toko_online`;

ALTER TABLE `products`
  ADD COLUMN `video_url` VARCHAR(255) DEFAULT NULL AFTER `weight_gram`;

ALTER TABLE `store_settings`
  ADD COLUMN `default_shipping_cost` DECIMAL(12, 2) NOT NULL DEFAULT 15000.00 AFTER `phone`,
  ADD COLUMN `free_shipping_min` DECIMAL(12, 2) NOT NULL DEFAULT 100000.00 AFTER `default_shipping_cost`,
  ADD COLUMN `gercep_fresh_min` DECIMAL(12, 2) NOT NULL DEFAULT 30000.00 AFTER `free_shipping_min`,
  ADD COLUMN `cod_admin_fee` DECIMAL(12, 2) NOT NULL DEFAULT 5000.00 AFTER `gercep_fresh_min`;

ALTER TABLE `orders`
  MODIFY COLUMN `payment_type` ENUM('bank_transfer', 'qris', 'cod') NOT NULL DEFAULT 'bank_transfer',
  MODIFY COLUMN `payment_bank_name` VARCHAR(100) NOT NULL DEFAULT 'COD',
  MODIFY COLUMN `status` ENUM('pending', 'waiting_verification', 'paid', 'processing', 'ready_to_ship', 'shipped', 'delivered', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  ADD COLUMN `tracking_number` VARCHAR(60) DEFAULT NULL AFTER `order_code`,
  ADD COLUMN `shipping_method` ENUM('cod', 'custom_shipping', 'member_free') NOT NULL DEFAULT 'custom_shipping' AFTER `payment_qris_image_url`,
  ADD COLUMN `courier_name` VARCHAR(80) DEFAULT NULL AFTER `shipping_method`,
  ADD COLUMN `cod_fee` DECIMAL(12, 2) NOT NULL DEFAULT 0.00 AFTER `shipping_cost`,
  ADD UNIQUE KEY `uk_orders_tracking_number` (`tracking_number`);

UPDATE `orders`
SET `tracking_number` = CONCAT('RESI-', `order_code`)
WHERE `tracking_number` IS NULL;

CREATE TABLE IF NOT EXISTS `order_tracking_logs` (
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

CREATE TABLE IF NOT EXISTS `product_reviews` (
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

CREATE TABLE IF NOT EXISTS `order_returns` (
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
