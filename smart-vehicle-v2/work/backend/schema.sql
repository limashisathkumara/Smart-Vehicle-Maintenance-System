-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Apr 28, 2026 at 07:38 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `smart_vehicle_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `appointments`
--

CREATE TABLE `appointments` (
  `id` int(11) NOT NULL,
  `service_request_id` int(11) NOT NULL,
  `garage_id` int(11) NOT NULL,
  `vehicle_id` int(11) NOT NULL,
  `owner_id` int(11) NOT NULL,
  `scheduled_date` date NOT NULL,
  `scheduled_time` time NOT NULL,
  `bay_number` tinyint(4) DEFAULT 1,
  `status` enum('scheduled','in_progress','completed','cancelled') DEFAULT 'scheduled',
  `notes` text DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` int(11) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `action` varchar(100) NOT NULL,
  `entity` varchar(50) DEFAULT NULL,
  `entity_id` int(11) DEFAULT NULL,
  `details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`details`)),
  `ip_address` varchar(45) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `audit_logs`
--

INSERT INTO `audit_logs` (`id`, `user_id`, `action`, `entity`, `entity_id`, `details`, `ip_address`, `created_at`) VALUES
(1, 4, 'REGISTER_OWNER', 'user', 4, NULL, '::1', '2026-04-28 10:16:34'),
(2, 4, 'LOGIN', 'user', 4, NULL, '::1', '2026-04-28 10:16:48'),
(3, 3, 'LOGIN', 'user', 3, NULL, '::1', '2026-04-28 10:48:00'),
(4, 4, 'LOGIN', 'user', 4, NULL, '::1', '2026-04-28 10:52:20'),
(5, 3, 'LOGIN', 'user', 3, NULL, '::1', '2026-04-28 10:54:28'),
(6, 2, 'LOGIN', 'user', 2, NULL, '::1', '2026-04-28 11:01:19'),
(7, 2, 'LOGIN', 'user', 2, NULL, '::1', '2026-04-28 11:04:34');

-- --------------------------------------------------------

--
-- Table structure for table `email_otp`
--

CREATE TABLE `email_otp` (
  `id` int(11) NOT NULL,
  `email` varchar(191) NOT NULL,
  `otp_hash` varchar(255) NOT NULL,
  `purpose` enum('signup','login_2fa','transfer','service') DEFAULT 'signup',
  `expires_at` bigint(20) NOT NULL,
  `attempts` tinyint(4) DEFAULT 0,
  `used` tinyint(1) DEFAULT 0,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `garages`
--

CREATE TABLE `garages` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `garage_name` varchar(150) NOT NULL,
  `business_registration_no` varchar(100) DEFAULT NULL,
  `service_type` enum('garage','service_center','tyre_center','wash_center','repair_center','other') DEFAULT 'garage',
  `owner_name` varchar(100) DEFAULT NULL,
  `email` varchar(191) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `city` varchar(80) DEFAULT NULL,
  `district` varchar(80) DEFAULT NULL,
  `contact_number` varchar(20) DEFAULT NULL,
  `opening_hours` varchar(255) DEFAULT NULL,
  `services_offered` text DEFAULT NULL,
  `description` text DEFAULT NULL,
  `approval_status` enum('pending','approved','rejected') DEFAULT 'pending',
  `status` enum('pending','approved','rejected','suspended') DEFAULT 'pending',
  `approved_by` int(11) DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `rejection_reason` text DEFAULT NULL,
  `rejected_at` datetime DEFAULT NULL,
  `rating` decimal(3,2) DEFAULT 0.00,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `garages`
--

INSERT INTO `garages` (`id`, `user_id`, `garage_name`, `business_registration_no`, `service_type`, `owner_name`, `email`, `phone`, `address`, `city`, `district`, `contact_number`, `opening_hours`, `services_offered`, `description`, `approval_status`, `status`, `approved_by`, `approved_at`, `rejection_reason`, `rejected_at`, `rating`, `created_at`, `updated_at`) VALUES
(1, 2, 'Lanka Motors Service Center', NULL, 'service_center', 'Lanka Motors', 'garage@example.com', '+94112345678', '45 Galle Road, Colombo 03', 'Colombo', 'Colombo', '+94112345678', 'Mon-Sat 8am-6pm', NULL, NULL, 'approved', 'approved', 3, '2026-04-27 13:33:51', NULL, NULL, 0.00, '2026-04-27 13:33:51', '2026-04-27 13:33:51');

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `type` enum('reminder','overdue','transfer','service','system','request','approval') DEFAULT 'system',
  `title` varchar(200) NOT NULL,
  `message` text NOT NULL,
  `is_read` tinyint(1) DEFAULT 0,
  `meta` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`meta`)),
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `ownership_transfers`
--

CREATE TABLE `ownership_transfers` (
  `id` int(11) NOT NULL,
  `vehicle_id` int(11) NOT NULL,
  `old_owner_id` int(11) NOT NULL,
  `new_owner_id` int(11) DEFAULT NULL,
  `new_owner_name` varchar(100) NOT NULL,
  `new_owner_email` varchar(191) NOT NULL,
  `new_owner_phone` varchar(20) DEFAULT NULL,
  `otp_hash` varchar(255) DEFAULT NULL,
  `reason` text DEFAULT NULL,
  `status` enum('pending','otp_sent','verified','completed','cancelled') DEFAULT 'pending',
  `transaction_ref` varchar(60) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `completed_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `service_intervals`
--

CREATE TABLE `service_intervals` (
  `id` int(11) NOT NULL,
  `service_type` varchar(100) NOT NULL,
  `interval_days` int(11) DEFAULT NULL,
  `interval_km` int(11) DEFAULT NULL,
  `description` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `service_intervals`
--

INSERT INTO `service_intervals` (`id`, `service_type`, `interval_days`, `interval_km`, `description`) VALUES
(1, 'Oil Change', 180, 5000, NULL),
(2, 'Tyre Rotation', 180, 8000, NULL),
(3, 'Air Filter', 365, 15000, NULL),
(4, 'Brake Inspection', 365, 20000, NULL),
(5, 'Full Service', 365, 10000, NULL),
(6, 'Transmission Service', 730, 40000, NULL),
(7, 'Battery Check', 365, 15000, NULL),
(8, 'Coolant Flush', 730, 40000, NULL),
(9, 'Spark Plugs', 365, 30000, NULL),
(10, 'Timing Belt', 1460, 80000, NULL),
(11, 'AC Repair', 365, 20000, NULL),
(12, 'Wheel Alignment', 180, 10000, NULL),
(13, 'Engine Diagnostics', 365, 15000, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `service_records`
--

CREATE TABLE `service_records` (
  `id` int(11) NOT NULL,
  `service_request_id` int(11) NOT NULL,
  `vehicle_id` int(11) NOT NULL,
  `owner_id` int(11) NOT NULL,
  `garage_id` int(11) DEFAULT NULL,
  `service_type` varchar(100) NOT NULL,
  `service_date` date NOT NULL,
  `mileage_at_service` int(11) DEFAULT NULL,
  `cost` decimal(10,2) DEFAULT 0.00,
  `parts_used` text DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `next_service_date` date DEFAULT NULL,
  `next_service_mileage` int(11) DEFAULT NULL,
  `payment_status` enum('unpaid','partial','paid') DEFAULT 'unpaid',
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `service_records`
--

INSERT INTO `service_records` (`id`, `service_request_id`, `vehicle_id`, `owner_id`, `garage_id`, `service_type`, `service_date`, `mileage_at_service`, `cost`, `parts_used`, `notes`, `next_service_date`, `next_service_mileage`, `payment_status`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 1, 1, 'Oil Change', '2025-01-15', 44500, 4500.00, NULL, 'Engine oil replaced. Filter changed.', NULL, NULL, 'paid', '2026-04-27 13:33:51', '2026-04-27 13:33:51'),
(2, 2, 2, 1, 1, 'Full Service', '2025-02-01', 61800, 18000.00, NULL, 'Full 60k service completed.', NULL, NULL, 'paid', '2026-04-27 13:33:51', '2026-04-27 13:33:51');

-- --------------------------------------------------------

--
-- Table structure for table `service_requests`
--

CREATE TABLE `service_requests` (
  `id` int(11) NOT NULL,
  `owner_id` int(11) NOT NULL,
  `vehicle_id` int(11) NOT NULL,
  `garage_id` int(11) DEFAULT NULL,
  `service_type` varchar(100) NOT NULL,
  `preferred_date` date DEFAULT NULL,
  `description` text DEFAULT NULL,
  `status` enum('pending','accepted','rejected','scheduled','in_progress','completed','cancelled') DEFAULT 'pending',
  `estimated_cost` decimal(10,2) DEFAULT NULL,
  `final_cost` decimal(10,2) DEFAULT NULL,
  `rejection_reason` text DEFAULT NULL,
  `garage_notes` text DEFAULT NULL,
  `scheduled_at` datetime DEFAULT NULL,
  `completed_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `service_requests`
--

INSERT INTO `service_requests` (`id`, `owner_id`, `vehicle_id`, `garage_id`, `service_type`, `preferred_date`, `description`, `status`, `estimated_cost`, `final_cost`, `rejection_reason`, `garage_notes`, `scheduled_at`, `completed_at`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 1, 'Oil Change', '2025-01-15', 'Regular oil change needed.', 'completed', NULL, 4500.00, NULL, NULL, NULL, '2025-01-15 14:00:00', '2026-04-27 13:33:51', '2026-04-27 13:33:51'),
(2, 1, 2, 1, 'Full Service', '2025-02-01', '60,000 km full service.', 'completed', NULL, 18000.00, NULL, NULL, NULL, '2025-02-01 17:00:00', '2026-04-27 13:33:51', '2026-04-27 13:33:51');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(191) NOT NULL,
  `password` varchar(255) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `role` enum('owner','garage_admin','system_admin') DEFAULT 'owner',
  `is_verified` tinyint(1) DEFAULT 0,
  `status` enum('pending','approved','rejected','blocked') DEFAULT 'pending',
  `rejection_reason` text DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `approved_by` int(11) DEFAULT NULL,
  `auth_provider` enum('local','google') DEFAULT 'local',
  `google_id` varchar(100) DEFAULT NULL,
  `avatar_url` varchar(500) DEFAULT NULL,
  `language` enum('en','si','ta') DEFAULT 'en',
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password`, `phone`, `role`, `is_verified`, `status`, `auth_provider`, `google_id`, `avatar_url`, `language`, `created_at`, `updated_at`) VALUES
(1, 'Kasun Perera', 'owner@example.com', '$2b$10$1MD1SNshZiQ21E4opf7Wf.gnE/KDy/Ptp2qdorVOkzY8a6ZOa.lZW', '+94771234567', 'owner', 1, 'approved', 'local', NULL, NULL, 'en', '2026-04-27 13:33:50', '2026-04-28 10:47:48'),
(2, 'Lanka Motors', 'garage@example.com', '$2b$10$1MD1SNshZiQ21E4opf7Wf.gnE/KDy/Ptp2qdorVOkzY8a6ZOa.lZW', '+94112345678', 'garage_admin', 1, 'approved', 'local', NULL, NULL, 'en', '2026-04-27 13:33:50', '2026-04-28 10:47:48'),
(3, 'System Admin', 'admin@example.com', '$2b$10$1MD1SNshZiQ21E4opf7Wf.gnE/KDy/Ptp2qdorVOkzY8a6ZOa.lZW', '+94777777777', 'system_admin', 1, 'approved', 'local', NULL, NULL, 'en', '2026-04-27 13:33:50', '2026-04-28 10:47:48'),
(4, 'Limashi Sathk', 'limashisathkumara@gmail.com', '$2b$10$1N5k/IOXrRAFiVmwOod.AuP7nGpKrc.G7Z7iKgI3x0SpgrAqFD/66', '0706966591', 'owner', 1, 'approved', 'local', NULL, NULL, 'en', '2026-04-28 10:16:34', '2026-04-28 10:16:34');

-- --------------------------------------------------------

--
-- Table structure for table `vehicles`
--

CREATE TABLE `vehicles` (
  `id` int(11) NOT NULL,
  `owner_id` int(11) NOT NULL,
  `make` varchar(80) NOT NULL,
  `model` varchar(80) NOT NULL,
  `year` year(4) NOT NULL,
  `license_plate` varchar(30) NOT NULL,
  `vin` varchar(50) DEFAULT NULL,
  `color` varchar(40) DEFAULT NULL,
  `fuel_type` enum('petrol','diesel','hybrid','electric','other') DEFAULT 'petrol',
  `engine_type` varchar(50) DEFAULT NULL,
  `transmission` enum('Automatic','Manual','CVT') DEFAULT 'Automatic',
  `mileage` int(11) DEFAULT 0,
  `registration_status` enum('pending','approved','rejected') DEFAULT 'pending',
  `approved_by` int(11) DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `rejection_reason` text DEFAULT NULL,
  `status` enum('active','inactive','transferred') DEFAULT 'inactive',
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `vehicles`
--

INSERT INTO `vehicles` (`id`, `owner_id`, `make`, `model`, `year`, `license_plate`, `vin`, `color`, `fuel_type`, `engine_type`, `transmission`, `mileage`, `registration_status`, `approved_by`, `approved_at`, `rejection_reason`, `status`, `created_at`, `updated_at`) VALUES
(1, 1, 'Toyota', 'Prius', '2020', 'CAB-1234', NULL, 'Silver', 'hybrid', NULL, 'Automatic', 45200, 'approved', 3, '2026-04-27 13:33:51', NULL, 'active', '2026-04-27 13:33:51', '2026-04-27 13:33:51'),
(2, 1, 'Honda', 'Vezel', '2019', 'WP-KJ-4521', NULL, 'White', 'petrol', NULL, 'Automatic', 62000, 'approved', 3, '2026-04-27 13:33:51', NULL, 'active', '2026-04-27 13:33:51', '2026-04-27 13:33:51'),
(3, 1, 'Suzuki', 'Alto', '2018', 'NW-5432', NULL, 'Red', 'petrol', NULL, 'Manual', 88000, 'approved', 3, '2026-04-27 13:33:51', NULL, 'active', '2026-04-27 13:33:51', '2026-04-27 13:33:51');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `appointments`
--
ALTER TABLE `appointments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `service_request_id` (`service_request_id`),
  ADD KEY `vehicle_id` (`vehicle_id`),
  ADD KEY `owner_id` (`owner_id`),
  ADD KEY `idx_garage` (`garage_id`),
  ADD KEY `idx_date` (`scheduled_date`);

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_user` (`user_id`),
  ADD KEY `idx_action` (`action`),
  ADD KEY `idx_created` (`created_at`);

--
-- Indexes for table `email_otp`
--
ALTER TABLE `email_otp`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_email_purpose` (`email`,`purpose`);

--
-- Indexes for table `garages`
--
ALTER TABLE `garages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `approved_by` (`approved_by`),
  ADD KEY `idx_user` (`user_id`),
  ADD KEY `idx_approval` (`approval_status`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_user_read` (`user_id`,`is_read`);

--
-- Indexes for table `ownership_transfers`
--
ALTER TABLE `ownership_transfers`
  ADD PRIMARY KEY (`id`),
  ADD KEY `vehicle_id` (`vehicle_id`),
  ADD KEY `old_owner_id` (`old_owner_id`),
  ADD KEY `new_owner_id` (`new_owner_id`);

--
-- Indexes for table `service_intervals`
--
ALTER TABLE `service_intervals`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `service_type` (`service_type`);

--
-- Indexes for table `service_records`
--
ALTER TABLE `service_records`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `service_request_id` (`service_request_id`),
  ADD KEY `garage_id` (`garage_id`),
  ADD KEY `idx_vehicle` (`vehicle_id`),
  ADD KEY `idx_owner` (`owner_id`);

--
-- Indexes for table `service_requests`
--
ALTER TABLE `service_requests`
  ADD PRIMARY KEY (`id`),
  ADD KEY `vehicle_id` (`vehicle_id`),
  ADD KEY `idx_owner` (`owner_id`),
  ADD KEY `idx_garage` (`garage_id`),
  ADD KEY `idx_status` (`status`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `google_id` (`google_id`),
  ADD KEY `idx_email` (`email`),
  ADD KEY `idx_role` (`role`),
  ADD KEY `idx_status` (`status`);

--
-- Indexes for table `vehicles`
--
ALTER TABLE `vehicles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `license_plate` (`license_plate`),
  ADD KEY `approved_by` (`approved_by`),
  ADD KEY `idx_owner` (`owner_id`),
  ADD KEY `idx_reg` (`registration_status`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `appointments`
--
ALTER TABLE `appointments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `audit_logs`
--
ALTER TABLE `audit_logs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `email_otp`
--
ALTER TABLE `email_otp`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `garages`
--
ALTER TABLE `garages`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `notifications`
--
ALTER TABLE `notifications`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `ownership_transfers`
--
ALTER TABLE `ownership_transfers`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `service_intervals`
--
ALTER TABLE `service_intervals`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=28;

--
-- AUTO_INCREMENT for table `service_records`
--
ALTER TABLE `service_records`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `service_requests`
--
ALTER TABLE `service_requests`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `vehicles`
--
ALTER TABLE `vehicles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `appointments`
--
ALTER TABLE `appointments`
  ADD CONSTRAINT `appointments_ibfk_1` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `appointments_ibfk_2` FOREIGN KEY (`garage_id`) REFERENCES `garages` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `appointments_ibfk_3` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `appointments_ibfk_4` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `garages`
--
ALTER TABLE `garages`
  ADD CONSTRAINT `garages_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `garages_ibfk_2` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `ownership_transfers`
--
ALTER TABLE `ownership_transfers`
  ADD CONSTRAINT `ownership_transfers_ibfk_1` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `ownership_transfers_ibfk_2` FOREIGN KEY (`old_owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `ownership_transfers_ibfk_3` FOREIGN KEY (`new_owner_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `service_records`
--
ALTER TABLE `service_records`
  ADD CONSTRAINT `service_records_ibfk_1` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `service_records_ibfk_2` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `service_records_ibfk_3` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `service_records_ibfk_4` FOREIGN KEY (`garage_id`) REFERENCES `garages` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `service_requests`
--
ALTER TABLE `service_requests`
  ADD CONSTRAINT `service_requests_ibfk_1` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `service_requests_ibfk_2` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `service_requests_ibfk_3` FOREIGN KEY (`garage_id`) REFERENCES `garages` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `vehicles`
--
ALTER TABLE `vehicles`
  ADD CONSTRAINT `vehicles_ibfk_1` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `vehicles_ibfk_2` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
