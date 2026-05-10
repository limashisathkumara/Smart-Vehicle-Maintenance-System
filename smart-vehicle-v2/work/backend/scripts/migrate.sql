-- backend/scripts/migrate.sql
-- Run this against your smart_vehicle_db to apply all fixes

-- 1. Ensure email_otp has a proper unique key for ON DUPLICATE KEY UPDATE to work
ALTER TABLE `email_otp`
  ADD UNIQUE KEY `uq_email_purpose_active` (`email`, `purpose`);

-- (If above fails because key already exists, ignore it)

-- 2. Ensure ownership_transfers has proper columns
ALTER TABLE `ownership_transfers`
  MODIFY COLUMN `status` ENUM('pending','otp_sent','verified','completed','cancelled') DEFAULT 'pending';

-- 3. Make sure users.email is UNIQUE (enforces cross-role uniqueness)
-- (Check if constraint exists first; add only if not)
ALTER TABLE `users`
  ADD UNIQUE KEY `uq_users_email` (`email`);

-- 4. Fix: clear any old test data that has wrong defaults
-- Update any existing unverified owners to pending status (clean state)
UPDATE `users` SET `status` = 'pending' WHERE `is_verified` = 0 AND `role` = 'owner';
UPDATE `users` SET `status` = 'pending' WHERE `is_verified` = 0 AND `role` = 'garage_admin';

-- 5. Ensure system_admin accounts are approved and verified
UPDATE `users` SET `is_verified` = 1, `status` = 'approved'
WHERE `role` = 'system_admin';

SELECT 'Migration complete' AS result;
