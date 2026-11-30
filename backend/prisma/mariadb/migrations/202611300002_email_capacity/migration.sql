-- Match the existing API's 254-character email limit without changing identity collation.
ALTER TABLE `User` MODIFY `email` VARCHAR(254) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL;
ALTER TABLE `Customer` MODIFY `email` VARCHAR(254) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL;
CREATE INDEX `Notification_claim_order_idx` ON `Notification` (`status`, `createdAt`, `id`);
