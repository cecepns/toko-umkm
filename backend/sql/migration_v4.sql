-- ==========================================================
-- Migration v4 for existing `umkm_toko_online` database
-- Adds: dynamic membership_fee in store_settings,
--       courier role + branch_name on users,
--       courier delivery fields (assigned_courier_id, branch_name,
--       courier_state, delivery_photo_url, delivery_note, delivered_at) on orders
-- ==========================================================

USE `umkm_toko_online`;

ALTER TABLE `store_settings`
  ADD COLUMN `membership_fee` DECIMAL(12, 2) NOT NULL DEFAULT 20000.00 AFTER `cod_admin_fee`;

ALTER TABLE `users`
  MODIFY COLUMN `role` ENUM('admin', 'buyer', 'courier') NOT NULL DEFAULT 'buyer',
  ADD COLUMN `branch_name` VARCHAR(100) DEFAULT NULL AFTER `role`;

ALTER TABLE `orders`
  ADD COLUMN `assigned_courier_id` INT UNSIGNED DEFAULT NULL AFTER `courier_name`,
  ADD COLUMN `branch_name` VARCHAR(100) DEFAULT NULL AFTER `assigned_courier_id`,
  ADD COLUMN `courier_state` ENUM('pending', 'loaded', 'in_transit', 'delivered', 'delayed', 'transferred') NOT NULL DEFAULT 'pending' AFTER `branch_name`,
  ADD COLUMN `delivery_photo_url` VARCHAR(255) DEFAULT NULL AFTER `courier_state`,
  ADD COLUMN `delivery_note` VARCHAR(255) DEFAULT NULL AFTER `delivery_photo_url`,
  ADD COLUMN `delivered_at` TIMESTAMP NULL DEFAULT NULL AFTER `delivery_note`,
  ADD KEY `idx_orders_assigned_courier` (`assigned_courier_id`),
  ADD KEY `idx_orders_courier_state` (`courier_state`);

UPDATE `orders`
SET `courier_state` = CASE
  WHEN `status` IN ('delivered', 'completed') THEN 'delivered'
  WHEN `status` = 'shipped' THEN 'in_transit'
  WHEN `status` = 'ready_to_ship' THEN 'loaded'
  ELSE 'pending'
END;
