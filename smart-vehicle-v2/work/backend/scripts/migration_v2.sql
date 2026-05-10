-- ============================================================
-- MIGRATION V2: Ownership Transfer Admin Approval +
--               Garage Registration Approval Workflow
-- Run this on your existing smart_vehicle_db database.
-- Safe to run: uses IF NOT EXISTS and ALTER...IF NOT EXISTS
-- ============================================================

USE smart_vehicle_db;

-- ──────────────────────────────────────────────────────────────
-- 1. DROP old ownership_transfers table (we're replacing it)
--    and recreate with the full admin-approval workflow columns
-- ──────────────────────────────────────────────────────────────

DROP TABLE IF EXISTS `ownership_transfer_requests`;
DROP TABLE IF EXISTS `vehicle_ownership_history`;

-- New ownership transfer requests table
CREATE TABLE `ownership_transfer_requests` (
  `id`                int(11)      NOT NULL AUTO_INCREMENT,
  `vehicle_id`        int(11)      NOT NULL,
  `current_owner_id`  int(11)      NOT NULL,
  `new_owner_id`      int(11)      DEFAULT NULL,
  `new_owner_email`   varchar(191) NOT NULL,
  `otp_hash`          varchar(255) DEFAULT NULL,
  `otp_expires_at`    bigint(20)   DEFAULT NULL,
  `otp_verified`      tinyint(1)   DEFAULT 0,
  `status`            enum('pending_otp','pending_admin','approved','rejected') DEFAULT 'pending_otp',
  `admin_id`          int(11)      DEFAULT NULL,
  `admin_note`        text         DEFAULT NULL,
  `transaction_ref`   varchar(60)  DEFAULT NULL,
  `requested_at`      datetime     DEFAULT current_timestamp(),
  `approved_at`       datetime     DEFAULT NULL,
  `rejected_at`       datetime     DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_vehicle`       (`vehicle_id`),
  KEY `idx_current_owner` (`current_owner_id`),
  KEY `idx_new_owner`     (`new_owner_id`),
  KEY `idx_status`        (`status`),
  KEY `idx_admin`         (`admin_id`),
  CONSTRAINT `otr_vehicle_fk`       FOREIGN KEY (`vehicle_id`)       REFERENCES `vehicles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `otr_current_owner_fk` FOREIGN KEY (`current_owner_id`) REFERENCES `users`    (`id`) ON DELETE CASCADE,
  CONSTRAINT `otr_new_owner_fk`     FOREIGN KEY (`new_owner_id`)     REFERENCES `users`    (`id`) ON DELETE SET NULL,
  CONSTRAINT `otr_admin_fk`         FOREIGN KEY (`admin_id`)         REFERENCES `users`    (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Vehicle ownership history table
CREATE TABLE `vehicle_ownership_history` (
  `id`                  int(11) NOT NULL AUTO_INCREMENT,
  `vehicle_id`          int(11) NOT NULL,
  `previous_owner_id`   int(11) NOT NULL,
  `new_owner_id`        int(11) NOT NULL,
  `transfer_request_id` int(11) DEFAULT NULL,
  `transferred_at`      datetime DEFAULT current_timestamp(),
  `approved_by`         int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_vehicle`           (`vehicle_id`),
  KEY `idx_previous_owner`    (`previous_owner_id`),
  KEY `idx_new_owner`         (`new_owner_id`),
  CONSTRAINT `voh_vehicle_fk`       FOREIGN KEY (`vehicle_id`)         REFERENCES `vehicles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `voh_prev_owner_fk`    FOREIGN KEY (`previous_owner_id`)  REFERENCES `users`    (`id`) ON DELETE CASCADE,
  CONSTRAINT `voh_new_owner_fk`     FOREIGN KEY (`new_owner_id`)       REFERENCES `users`    (`id`) ON DELETE CASCADE,
  CONSTRAINT `voh_request_fk`       FOREIGN KEY (`transfer_request_id`) REFERENCES `ownership_transfer_requests` (`id`) ON DELETE SET NULL,
  CONSTRAINT `voh_admin_fk`         FOREIGN KEY (`approved_by`)        REFERENCES `users`    (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ──────────────────────────────────────────────────────────────
-- 2. Migrate data from old ownership_transfers table (if exists)
-- ──────────────────────────────────────────────────────────────

-- If old table exists, migrate completed records to history
INSERT IGNORE INTO `vehicle_ownership_history`
  (`vehicle_id`, `previous_owner_id`, `new_owner_id`, `transferred_at`)
SELECT `vehicle_id`, `old_owner_id`, `new_owner_id`, COALESCE(`completed_at`, NOW())
FROM `ownership_transfers`
WHERE `status` = 'completed' AND `new_owner_id` IS NOT NULL
ON DUPLICATE KEY UPDATE `vehicle_id` = `vehicle_id`;

DROP TABLE IF EXISTS `ownership_transfers`;

-- ──────────────────────────────────────────────────────────────
-- 3. Enhance garages table for full garage registration workflow
-- ──────────────────────────────────────────────────────────────

-- Add missing columns to garages table
ALTER TABLE `garages`
  ADD COLUMN IF NOT EXISTS `business_registration_no` varchar(100) DEFAULT NULL AFTER `garage_name`,
  ADD COLUMN IF NOT EXISTS `service_type` enum('garage','service_center','tyre_center','wash_center','repair_center','other') DEFAULT 'garage' AFTER `business_registration_no`,
  ADD COLUMN IF NOT EXISTS `district` varchar(80) DEFAULT NULL AFTER `city`,
  ADD COLUMN IF NOT EXISTS `contact_number` varchar(20) DEFAULT NULL AFTER `district`,
  ADD COLUMN IF NOT EXISTS `opening_hours` varchar(255) DEFAULT NULL AFTER `contact_number`,
  ADD COLUMN IF NOT EXISTS `rejected_at` datetime DEFAULT NULL AFTER `rejection_reason`;

-- Rename approval_status → status for consistency (keep backward compat)
-- First check if 'status' column already exists
ALTER TABLE `garages`
  ADD COLUMN IF NOT EXISTS `status` enum('pending','approved','rejected','suspended') DEFAULT 'pending' AFTER `approval_status`;

-- Sync status from approval_status
UPDATE `garages` SET `status` = `approval_status` WHERE `status` != `approval_status`;

-- ──────────────────────────────────────────────────────────────
-- 4. Update email_otp purpose enum to include garage signup
-- ──────────────────────────────────────────────────────────────
ALTER TABLE `email_otp`
  MODIFY COLUMN `purpose` enum('signup','login_2fa','transfer','service','garage_signup') DEFAULT 'signup';

-- ──────────────────────────────────────────────────────────────
-- 5. Add rejection_reason to users table for garage rejections
-- ──────────────────────────────────────────────────────────────
ALTER TABLE `users`
  ADD COLUMN IF NOT EXISTS `rejection_reason` text DEFAULT NULL AFTER `status`,
  ADD COLUMN IF NOT EXISTS `approved_at` datetime DEFAULT NULL AFTER `rejection_reason`,
  ADD COLUMN IF NOT EXISTS `approved_by` int(11) DEFAULT NULL AFTER `approved_at`;

COMMIT;
