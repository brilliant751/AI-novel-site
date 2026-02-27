-- CreateTable
CREATE TABLE `ReadingProgress` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `clientId` VARCHAR(191) NOT NULL,
    `bookId` INTEGER NOT NULL,
    `chapterIndex` INTEGER NOT NULL DEFAULT 0,
    `scrollRatio` DOUBLE NOT NULL DEFAULT 0,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `ReadingProgress_clientId_bookId_idx`(`clientId`, `bookId`),
    UNIQUE INDEX `ReadingProgress_clientId_bookId_key`(`clientId`, `bookId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
