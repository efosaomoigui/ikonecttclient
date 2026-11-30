-- CreateTable
CREATE TABLE `User` (
    `id` CHAR(36) NOT NULL,
    `kind` ENUM('STAFF', 'CUSTOMER') NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `passwordHash` VARCHAR(191) NULL,
    `roles` JSON NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT true,
    `mustChangePassword` BOOLEAN NOT NULL DEFAULT false,
    `customerId` CHAR(36) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `User_email_key`(`email`),
    UNIQUE INDEX `User_customerId_key`(`customerId`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `Session` (
    `id` CHAR(36) NOT NULL,
    `tokenHash` VARCHAR(191) NOT NULL,
    `userId` CHAR(36) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `revokedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Session_tokenHash_key`(`tokenHash`),
    INDEX `Session_userId_expiresAt_idx`(`userId`, `expiresAt`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `PasswordReset` (
    `id` CHAR(36) NOT NULL,
    `tokenHash` VARCHAR(191) NOT NULL,
    `userId` CHAR(36) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `usedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `PasswordReset_tokenHash_key`(`tokenHash`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `Customer` (
    `id` CHAR(36) NOT NULL,
    `accountNumber` VARCHAR(191) NOT NULL,
    `accountNumberSimulated` BOOLEAN NOT NULL DEFAULT true,
    `kind` ENUM('RESIDENTIAL', 'BUSINESS') NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `status` ENUM('ACTIVE', 'SUSPENDED', 'CLOSED') NOT NULL DEFAULT 'ACTIVE',
    `buildingId` CHAR(36) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Customer_accountNumber_key`(`accountNumber`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `ExternalReference` (
    `id` CHAR(36) NOT NULL,
    `customerId` CHAR(36) NOT NULL,
    `system` VARCHAR(191) NOT NULL,
    `externalId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ExternalReference_system_externalId_key`(`system`, `externalId`),
    UNIQUE INDEX `ExternalReference_customerId_system_key`(`customerId`, `system`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `Plan` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `kind` ENUM('RESIDENTIAL', 'BUSINESS') NOT NULL,
    `renewalPriceMinor` BIGINT NULL,
    `priceMinor` BIGINT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'NGN',
    `speedMbps` INTEGER NOT NULL,
    `uploadMbps` INTEGER NULL,
    `billingDays` INTEGER NULL DEFAULT 30,
    `features` JSON NOT NULL,
    `published` BOOLEAN NOT NULL DEFAULT false,
    `simulated` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Plan_code_key`(`code`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `CoverageLocation` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `level` ENUM('COUNTRY', 'STATE', 'CITY_LGA', 'DISTRICT_AREA', 'STREET_ESTATE', 'BUILDING_ADDRESS') NOT NULL,
    `parentId` CHAR(36) NULL,
    `eligibility` ENUM('AVAILABLE', 'UNAVAILABLE', 'PLANNED', 'REQUIRES_REVIEW', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
    `evidence` LONGTEXT NULL,
    `verifiedAt` DATETIME(3) NULL,
    `simulated` BOOLEAN NOT NULL DEFAULT false,

    INDEX `CoverageLocation_parentId_level_idx`(`parentId`, `level`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `CoveragePlan` (
    `locationId` CHAR(36) NOT NULL,
    `planId` CHAR(36) NOT NULL,

    PRIMARY KEY (`locationId`, `planId`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `Lead` (
    `clientPlanReference` VARCHAR(191) NULL,
    `clientPlanName` VARCHAR(191) NULL,
    `category` VARCHAR(191) NOT NULL DEFAULT 'GENERAL',
    `sourceChannel` VARCHAR(191) NOT NULL DEFAULT 'LEGACY',
    `sourcePage` LONGTEXT NOT NULL DEFAULT '',
    `idempotencyKey` CHAR(36) NULL,
    `requestHash` VARCHAR(191) NULL,
    `assignedToId` CHAR(36) NULL,
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `kind` ENUM('RESIDENTIAL', 'BUSINESS') NOT NULL,
    `message` LONGTEXT NOT NULL,
    `consent` BOOLEAN NOT NULL,
    `status` ENUM('ASSIGNED', 'IN_PROGRESS', 'AWAITING_CUSTOMER', 'RESOLVED', 'NEW', 'CONTACTED', 'QUALIFIED', 'CLOSED') NOT NULL DEFAULT 'NEW',
    `customerId` CHAR(36) NULL,
    `planId` CHAR(36) NULL,
    `buildingId` CHAR(36) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Lead_idempotencyKey_key`(`idempotencyKey`),
    INDEX `Lead_category_status_createdAt_idx`(`category`, `status`, `createdAt`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `LeadActivity` (
    `id` CHAR(36) NOT NULL,
    `leadId` CHAR(36) NOT NULL,
    `actorId` CHAR(36) NULL,
    `action` VARCHAR(191) NOT NULL,
    `note` LONGTEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `LeadActivity_leadId_createdAt_idx`(`leadId`, `createdAt`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `Order` (
    `id` CHAR(36) NOT NULL,
    `customerId` CHAR(36) NOT NULL,
    `planId` CHAR(36) NOT NULL,
    `buildingId` CHAR(36) NOT NULL,
    `fundingSource` VARCHAR(191) NOT NULL DEFAULT 'ORDER_PAYMENT',
    `type` ENUM('NEW_CONNECTION', 'RENEWAL', 'PLAN_CHANGE') NOT NULL DEFAULT 'NEW_CONNECTION',
    `subscriptionId` CHAR(36) NULL,
    `status` ENUM('PENDING_PAYMENT', 'PAID', 'FULFILLING', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'PENDING_PAYMENT',
    `amountMinor` BIGINT NOT NULL,
    `currency` VARCHAR(191) NOT NULL,
    `planName` VARCHAR(191) NOT NULL,
    `billingDays` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Order_customerId_createdAt_idx`(`customerId`, `createdAt`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `Payment` (
    `id` CHAR(36) NOT NULL,
    `orderId` CHAR(36) NOT NULL,
    `customerId` CHAR(36) NOT NULL,
    `amountMinor` BIGINT NOT NULL,
    `currency` VARCHAR(191) NOT NULL,
    `method` ENUM('BANK_TRANSFER', 'OTHER') NOT NULL,
    `reference` VARCHAR(191) NOT NULL,
    `evidence` LONGTEXT NOT NULL,
    `verificationEvidence` LONGTEXT NULL,
    `status` ENUM('REPORTED', 'CONFIRMED', 'REJECTED') NOT NULL DEFAULT 'REPORTED',
    `verifiedById` CHAR(36) NULL,
    `verifiedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Payment_reference_key`(`reference`),
    INDEX `Payment_customerId_createdAt_idx`(`customerId`, `createdAt`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `Subscription` (
    `id` CHAR(36) NOT NULL,
    `customerId` CHAR(36) NOT NULL,
    `planId` CHAR(36) NOT NULL,
    `buildingId` CHAR(36) NOT NULL,
    `status` ENUM('PENDING', 'ACTIVE', 'SUSPENDED', 'FAILED', 'REQUIRES_REVIEW') NOT NULL DEFAULT 'PENDING',
    `renewalEnabled` BOOLEAN NOT NULL DEFAULT false,
    `startsAt` DATETIME(3) NULL,
    `endsAt` DATETIME(3) NULL,
    `externalServiceId` VARCHAR(191) NULL,
    `simulated` BOOLEAN NOT NULL DEFAULT false,

    INDEX `Subscription_customerId_idx`(`customerId`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `ProvisioningRequest` (
    `id` CHAR(36) NOT NULL,
    `orderId` CHAR(36) NOT NULL,
    `subscriptionId` CHAR(36) NOT NULL,
    `status` ENUM('PENDING', 'ACTIVE', 'FAILED', 'REQUIRES_REVIEW') NOT NULL DEFAULT 'PENDING',
    `mode` VARCHAR(191) NOT NULL,
    `reference` VARCHAR(191) NULL,
    `evidence` LONGTEXT NULL,
    `verifiedById` CHAR(36) NULL,
    `verifiedAt` DATETIME(3) NULL,
    `simulated` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ProvisioningRequest_orderId_key`(`orderId`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `Ticket` (
    `id` CHAR(36) NOT NULL,
    `customerId` CHAR(36) NOT NULL,
    `subscriptionId` CHAR(36) NULL,
    `subject` LONGTEXT NOT NULL,
    `status` ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NOT NULL DEFAULT 'OPEN',
    `assignedToId` CHAR(36) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Ticket_customerId_createdAt_idx`(`customerId`, `createdAt`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `TicketMessage` (
    `id` CHAR(36) NOT NULL,
    `ticketId` CHAR(36) NOT NULL,
    `authorId` CHAR(36) NOT NULL,
    `message` LONGTEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `Notification` (
    `id` CHAR(36) NOT NULL,
    `customerId` CHAR(36) NULL,
    `channel` ENUM('EMAIL', 'SMS') NOT NULL,
    `destination` LONGTEXT NOT NULL,
    `template` VARCHAR(191) NOT NULL,
    `encryptedPayload` LONGTEXT NOT NULL,
    `status` ENUM('QUEUED', 'SENT', 'FAILED', 'SIMULATED') NOT NULL DEFAULT 'QUEUED',
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `simulated` BOOLEAN NOT NULL DEFAULT false,
    `availableAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `leaseUntil` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Notification_status_availableAt_idx`(`status`, `availableAt`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `AuditLog` (
    `id` CHAR(36) NOT NULL,
    `actorId` CHAR(36) NULL,
    `action` VARCHAR(191) NOT NULL,
    `entityType` VARCHAR(191) NOT NULL,
    `entityId` VARCHAR(191) NOT NULL,
    `metadata` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AuditLog_entityType_entityId_createdAt_idx`(`entityType`, `entityId`, `createdAt`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `Wallet` (
    `id` CHAR(36) NOT NULL,
    `customerId` CHAR(36) NOT NULL,
    `postedMinor` BIGINT NOT NULL DEFAULT 0,
    `reservedMinor` BIGINT NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Wallet_customerId_key`(`customerId`),
    UNIQUE INDEX `Wallet_id_customerId_key`(`id`, `customerId`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `PaymentReference` (
    `reference` VARCHAR(191) NOT NULL,
    `allocation` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`reference`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `WalletTopUp` (
    `id` CHAR(36) NOT NULL,
    `walletId` CHAR(36) NOT NULL,
    `customerId` CHAR(36) NOT NULL,
    `allocation` VARCHAR(191) NOT NULL DEFAULT 'WALLET',
    `amountMinor` BIGINT NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'NGN',
    `reference` VARCHAR(191) NOT NULL,
    `method` ENUM('BANK_TRANSFER', 'OTHER') NOT NULL,
    `evidence` LONGTEXT NOT NULL,
    `status` ENUM('REPORTED', 'CONFIRMED', 'REJECTED') NOT NULL DEFAULT 'REPORTED',
    `verificationEvidence` LONGTEXT NULL,
    `verifiedById` CHAR(36) NULL,
    `verifiedAt` DATETIME(3) NULL,
    `idempotencyKey` CHAR(36) NOT NULL,
    `requestFingerprint` VARCHAR(191) NOT NULL,
    `simulated` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `WalletTopUp_reference_key`(`reference`),
    INDEX `WalletTopUp_customerId_createdAt_idx`(`customerId`, `createdAt`),
    UNIQUE INDEX `WalletTopUp_customerId_idempotencyKey_key`(`customerId`, `idempotencyKey`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `WalletRenewal` (
    `id` CHAR(36) NOT NULL,
    `walletId` CHAR(36) NOT NULL,
    `customerId` CHAR(36) NOT NULL,
    `subscriptionId` CHAR(36) NOT NULL,
    `orderId` CHAR(36) NOT NULL,
    `planId` CHAR(36) NOT NULL,
    `planName` VARCHAR(191) NOT NULL,
    `amountMinor` BIGINT NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'NGN',
    `billingDays` INTEGER NOT NULL,
    `priceVersion` DATETIME(3) NOT NULL,
    `previousEndsAt` DATETIME(3) NOT NULL,
    `expectedEndsAt` DATETIME(3) NOT NULL,
    `confirmedEndsAt` DATETIME(3) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'RESERVED',
    `providerMode` VARCHAR(191) NOT NULL,
    `providerReference` VARCHAR(191) NULL,
    `simulated` BOOLEAN NOT NULL DEFAULT false,
    `resolutionEvidence` LONGTEXT NULL,
    `resolvedById` CHAR(36) NULL,
    `idempotencyKey` CHAR(36) NOT NULL,
    `requestFingerprint` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `WalletRenewal_orderId_key`(`orderId`),
    INDEX `WalletRenewal_subscriptionId_status_idx`(`subscriptionId`, `status`),
    INDEX `WalletRenewal_customerId_createdAt_idx`(`customerId`, `createdAt`),
    UNIQUE INDEX `WalletRenewal_customerId_idempotencyKey_key`(`customerId`, `idempotencyKey`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `WalletEntry` (
    `id` CHAR(36) NOT NULL,
    `walletId` CHAR(36) NOT NULL,
    `customerId` CHAR(36) NOT NULL,
    `kind` VARCHAR(191) NOT NULL,
    `amountMinor` BIGINT NOT NULL,
    `postedDeltaMinor` BIGINT NOT NULL,
    `reservedDeltaMinor` BIGINT NOT NULL,
    `postedAfterMinor` BIGINT NOT NULL DEFAULT 0,
    `reservedAfterMinor` BIGINT NOT NULL DEFAULT 0,
    `reference` VARCHAR(191) NOT NULL,
    `operationKey` VARCHAR(191) NOT NULL,
    `requestFingerprint` VARCHAR(191) NOT NULL,
    `description` LONGTEXT NOT NULL,
    `actorId` CHAR(36) NULL,
    `topUpId` CHAR(36) NULL,
    `renewalId` CHAR(36) NULL,
    `reversalOfId` CHAR(36) NULL,
    `settlementPaymentId` CHAR(36) NULL,
    `simulated` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `WalletEntry_reference_key`(`reference`),
    UNIQUE INDEX `WalletEntry_operationKey_key`(`operationKey`),
    UNIQUE INDEX `WalletEntry_topUpId_key`(`topUpId`),
    UNIQUE INDEX `WalletEntry_reversalOfId_key`(`reversalOfId`),
    UNIQUE INDEX `WalletEntry_settlementPaymentId_key`(`settlementPaymentId`),
    INDEX `WalletEntry_customerId_createdAt_idx`(`customerId`, `createdAt`),
    UNIQUE INDEX `WalletEntry_renewalId_kind_key`(`renewalId`, `kind`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `SettlementPayment` (
    `id` CHAR(36) NOT NULL,
    `walletId` CHAR(36) NOT NULL,
    `customerId` CHAR(36) NOT NULL,
    `provider` VARCHAR(191) NOT NULL,
    `providerAccount` VARCHAR(191) NOT NULL,
    `providerPaymentId` VARCHAR(191) NOT NULL,
    `merchantReference` VARCHAR(191) NOT NULL,
    `amountMinor` BIGINT NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'NGN',
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `settledAt` DATETIME(3) NULL,
    `settlementReference` VARCHAR(191) NULL,
    `idempotencyKey` CHAR(36) NOT NULL,
    `requestFingerprint` VARCHAR(191) NOT NULL,
    `simulated` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `SettlementPayment_merchantReference_key`(`merchantReference`),
    INDEX `SettlementPayment_customerId_createdAt_idx`(`customerId`, `createdAt`),
    UNIQUE INDEX `SettlementPayment_customerId_idempotencyKey_key`(`customerId`, `idempotencyKey`),
    UNIQUE INDEX `SettlementPayment_provider_providerAccount_providerPaymentId_key`(`provider`, `providerAccount`, `providerPaymentId`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `SettlementEvent` (
    `id` CHAR(36) NOT NULL,
    `paymentId` CHAR(36) NOT NULL,
    `provider` VARCHAR(191) NOT NULL,
    `providerAccount` VARCHAR(191) NOT NULL,
    `eventId` VARCHAR(191) NOT NULL,
    `payloadDigest` VARCHAR(191) NOT NULL,
    `providerStatus` VARCHAR(191) NOT NULL,
    `outcome` VARCHAR(191) NOT NULL,
    `verifiedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `SettlementEvent_paymentId_idx`(`paymentId`),
    UNIQUE INDEX `SettlementEvent_provider_providerAccount_eventId_key`(`provider`, `providerAccount`, `eventId`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `ServiceArea` (
    `id` CHAR(36) NOT NULL,
    `sourceKey` VARCHAR(191) NOT NULL,
    `sourceName` LONGTEXT NOT NULL,
    `name` LONGTEXT NOT NULL,
    `scope` VARCHAR(191) NOT NULL,
    `aliases` JSON NOT NULL,
    `searchText` LONGTEXT NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `displayPrimary` BOOLEAN NOT NULL DEFAULT true,
    `duplicateGroup` VARCHAR(191) NULL,
    `reviewNote` LONGTEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ServiceArea_sourceKey_key`(`sourceKey`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `KnowledgeArticle` (
    `id` CHAR(36) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `question` LONGTEXT NOT NULL,
    `answer` LONGTEXT NOT NULL,
    `keywords` JSON NOT NULL,
    `published` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `KnowledgeArticle_key_key`(`key`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `AssistantSettings` (
    `retrievalArticleLimit` INTEGER NOT NULL DEFAULT 12,
    `id` VARCHAR(191) NOT NULL DEFAULT 'main',
    `enabled` BOOLEAN NOT NULL DEFAULT false,
    `provider` VARCHAR(191) NOT NULL DEFAULT 'openai',
    `model` VARCHAR(191) NOT NULL DEFAULT 'gpt-4.1-mini',
    `encryptedCredential` LONGTEXT NULL,
    `environmentRevoked` BOOLEAN NOT NULL DEFAULT false,
    `maxOutputTokens` INTEGER NOT NULL DEFAULT 300,
    `dailyRequestLimit` INTEGER NOT NULL DEFAULT 100,
    `lastTestStatus` VARCHAR(191) NOT NULL DEFAULT 'UNTESTED',
    `whatsappUrl` LONGTEXT NOT NULL DEFAULT 'https://api.whatsapp.com/send/?phone=2349168965000&text&type=phone_number&app_absent=0',
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `AssistantUsage` (
    `id` CHAR(36) NOT NULL,
    `day` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL,
    `inputTokens` INTEGER NOT NULL DEFAULT 0,
    `outputTokens` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AssistantUsage_day_idx`(`day`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `WebsitePromotion` (
    `id` VARCHAR(191) NOT NULL DEFAULT 'main',
    `version` CHAR(36) NOT NULL,
    `payload` JSON NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- AddForeignKey
CREATE TRIGGER `user_identity_insert` BEFORE INSERT ON `User` FOR EACH ROW BEGIN IF JSON_TYPE(NEW.`roles`) <> 'ARRAY' OR NOT ((NEW.`kind`='CUSTOMER' AND NEW.`customerId` IS NOT NULL AND JSON_LENGTH(NEW.`roles`)=0) OR (NEW.`kind`='STAFF' AND NEW.`customerId` IS NULL AND NEW.`email` IS NOT NULL AND JSON_LENGTH(NEW.`roles`)>0)) THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Invalid user identity'; END IF; END;
CREATE TRIGGER `user_identity_update` BEFORE UPDATE ON `User` FOR EACH ROW BEGIN IF JSON_TYPE(NEW.`roles`) <> 'ARRAY' OR NOT ((NEW.`kind`='CUSTOMER' AND NEW.`customerId` IS NOT NULL AND JSON_LENGTH(NEW.`roles`)=0) OR (NEW.`kind`='STAFF' AND NEW.`customerId` IS NULL AND NEW.`email` IS NOT NULL AND JSON_LENGTH(NEW.`roles`)>0)) THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Invalid user identity'; END IF; END;
ALTER TABLE `CoverageLocation` ADD CONSTRAINT `CoverageLocation_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `CoverageLocation`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CoveragePlan` ADD CONSTRAINT `CoveragePlan_locationId_fkey` FOREIGN KEY (`locationId`) REFERENCES `CoverageLocation`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CoveragePlan` ADD CONSTRAINT `CoveragePlan_planId_fkey` FOREIGN KEY (`planId`) REFERENCES `Plan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Lead` ADD CONSTRAINT `Lead_assignedToId_fkey` FOREIGN KEY (`assignedToId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Lead` ADD CONSTRAINT `Lead_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Lead` ADD CONSTRAINT `Lead_planId_fkey` FOREIGN KEY (`planId`) REFERENCES `Plan`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Lead` ADD CONSTRAINT `Lead_buildingId_fkey` FOREIGN KEY (`buildingId`) REFERENCES `CoverageLocation`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `LeadActivity` ADD CONSTRAINT `LeadActivity_leadId_fkey` FOREIGN KEY (`leadId`) REFERENCES `Lead`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_planId_fkey` FOREIGN KEY (`planId`) REFERENCES `Plan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_buildingId_fkey` FOREIGN KEY (`buildingId`) REFERENCES `CoverageLocation`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_subscriptionId_fkey` FOREIGN KEY (`subscriptionId`) REFERENCES `Subscription`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_verifiedById_fkey` FOREIGN KEY (`verifiedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Subscription` ADD CONSTRAINT `Subscription_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Subscription` ADD CONSTRAINT `Subscription_planId_fkey` FOREIGN KEY (`planId`) REFERENCES `Plan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Subscription` ADD CONSTRAINT `Subscription_buildingId_fkey` FOREIGN KEY (`buildingId`) REFERENCES `CoverageLocation`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProvisioningRequest` ADD CONSTRAINT `ProvisioningRequest_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProvisioningRequest` ADD CONSTRAINT `ProvisioningRequest_subscriptionId_fkey` FOREIGN KEY (`subscriptionId`) REFERENCES `Subscription`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProvisioningRequest` ADD CONSTRAINT `ProvisioningRequest_verifiedById_fkey` FOREIGN KEY (`verifiedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Ticket` ADD CONSTRAINT `Ticket_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Ticket` ADD CONSTRAINT `Ticket_subscriptionId_fkey` FOREIGN KEY (`subscriptionId`) REFERENCES `Subscription`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Ticket` ADD CONSTRAINT `Ticket_assignedToId_fkey` FOREIGN KEY (`assignedToId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TicketMessage` ADD CONSTRAINT `TicketMessage_ticketId_fkey` FOREIGN KEY (`ticketId`) REFERENCES `Ticket`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TicketMessage` ADD CONSTRAINT `TicketMessage_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notification` ADD CONSTRAINT `Notification_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditLog` ADD CONSTRAINT `AuditLog_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Wallet` ADD CONSTRAINT `Wallet_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WalletTopUp` ADD CONSTRAINT `WalletTopUp_walletId_customerId_fkey` FOREIGN KEY (`walletId`, `customerId`) REFERENCES `Wallet`(`id`, `customerId`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WalletTopUp` ADD CONSTRAINT `WalletTopUp_verifier_fkey` FOREIGN KEY (`verifiedById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `WalletRenewal` ADD CONSTRAINT `WalletRenewal_walletId_customerId_fkey` FOREIGN KEY (`walletId`, `customerId`) REFERENCES `Wallet`(`id`, `customerId`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WalletRenewal` ADD CONSTRAINT `WalletRenewal_subscriptionId_fkey` FOREIGN KEY (`subscriptionId`) REFERENCES `Subscription`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WalletRenewal` ADD CONSTRAINT `WalletRenewal_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WalletRenewal` ADD CONSTRAINT `WalletRenewal_resolver_fkey` FOREIGN KEY (`resolvedById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `WalletEntry` ADD CONSTRAINT `WalletEntry_walletId_customerId_fkey` FOREIGN KEY (`walletId`, `customerId`) REFERENCES `Wallet`(`id`, `customerId`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WalletEntry` ADD CONSTRAINT `WalletEntry_actor_fkey` FOREIGN KEY (`actorId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `WalletEntry` ADD CONSTRAINT `WalletEntry_topUpId_fkey` FOREIGN KEY (`topUpId`) REFERENCES `WalletTopUp`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WalletEntry` ADD CONSTRAINT `WalletEntry_renewalId_fkey` FOREIGN KEY (`renewalId`) REFERENCES `WalletRenewal`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WalletEntry` ADD CONSTRAINT `WalletEntry_settlementPaymentId_fkey` FOREIGN KEY (`settlementPaymentId`) REFERENCES `SettlementPayment`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `WalletEntry` ADD CONSTRAINT `WalletEntry_reversalOfId_fkey` FOREIGN KEY (`reversalOfId`) REFERENCES `WalletEntry`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SettlementPayment` ADD CONSTRAINT `SettlementPayment_walletId_customerId_fkey` FOREIGN KEY (`walletId`, `customerId`) REFERENCES `Wallet`(`id`, `customerId`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `SettlementEvent` ADD CONSTRAINT `SettlementEvent_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `SettlementPayment`(`id`) ON DELETE RESTRICT ON UPDATE NO ACTION;

-- Non-financial delivery profile: financial tables are retained for future compatibility, but cannot be mutated.
CREATE TRIGGER `disabled_Order_insert` BEFORE INSERT ON `Order` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_Order_update` BEFORE UPDATE ON `Order` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_Order_delete` BEFORE DELETE ON `Order` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_Payment_insert` BEFORE INSERT ON `Payment` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_Payment_update` BEFORE UPDATE ON `Payment` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_Payment_delete` BEFORE DELETE ON `Payment` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_Subscription_insert` BEFORE INSERT ON `Subscription` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_Subscription_update` BEFORE UPDATE ON `Subscription` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_Subscription_delete` BEFORE DELETE ON `Subscription` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_ProvisioningRequest_insert` BEFORE INSERT ON `ProvisioningRequest` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_ProvisioningRequest_update` BEFORE UPDATE ON `ProvisioningRequest` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_ProvisioningRequest_delete` BEFORE DELETE ON `ProvisioningRequest` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_Wallet_insert` BEFORE INSERT ON `Wallet` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_Wallet_update` BEFORE UPDATE ON `Wallet` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_Wallet_delete` BEFORE DELETE ON `Wallet` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_PaymentReference_insert` BEFORE INSERT ON `PaymentReference` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_PaymentReference_update` BEFORE UPDATE ON `PaymentReference` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_PaymentReference_delete` BEFORE DELETE ON `PaymentReference` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_WalletTopUp_insert` BEFORE INSERT ON `WalletTopUp` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_WalletTopUp_update` BEFORE UPDATE ON `WalletTopUp` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_WalletTopUp_delete` BEFORE DELETE ON `WalletTopUp` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_WalletRenewal_insert` BEFORE INSERT ON `WalletRenewal` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_WalletRenewal_update` BEFORE UPDATE ON `WalletRenewal` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_WalletRenewal_delete` BEFORE DELETE ON `WalletRenewal` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_WalletEntry_insert` BEFORE INSERT ON `WalletEntry` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_WalletEntry_update` BEFORE UPDATE ON `WalletEntry` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_WalletEntry_delete` BEFORE DELETE ON `WalletEntry` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_SettlementPayment_insert` BEFORE INSERT ON `SettlementPayment` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_SettlementPayment_update` BEFORE UPDATE ON `SettlementPayment` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_SettlementPayment_delete` BEFORE DELETE ON `SettlementPayment` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_SettlementEvent_insert` BEFORE INSERT ON `SettlementEvent` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_SettlementEvent_update` BEFORE UPDATE ON `SettlementEvent` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';
CREATE TRIGGER `disabled_SettlementEvent_delete` BEFORE DELETE ON `SettlementEvent` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Local financial operations are disabled';

CREATE TRIGGER `audit_no_update` BEFORE UPDATE ON `AuditLog` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Audit records are append-only';
CREATE TRIGGER `audit_no_delete` BEFORE DELETE ON `AuditLog` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Audit records are append-only';
ALTER TABLE `User` ADD CONSTRAINT `User_identity_kind` CHECK (
 JSON_TYPE(`roles`)='ARRAY' AND ((`kind`='CUSTOMER' AND `customerId` IS NOT NULL AND JSON_LENGTH(`roles`)=0)
 OR (`kind`='STAFF' AND `customerId` IS NULL AND `email` IS NOT NULL AND JSON_LENGTH(`roles`)>0)));
ALTER TABLE `CoverageLocation` ADD CONSTRAINT `Coverage_building_eligibility` CHECK (`level`='BUILDING_ADDRESS' OR `eligibility`='UNKNOWN');
-- Search fields are explicitly case-insensitive. Identifiers and transaction references retain binary collation.
ALTER TABLE `Lead` MODIFY `name` VARCHAR(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
 MODIFY `email` VARCHAR(254) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
 MODIFY `phone` VARCHAR(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
 MODIFY `message` LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
 MODIFY `sourcePage` LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL;
