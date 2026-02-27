-- AlterTable
ALTER TABLE `Book` ADD COLUMN `category` VARCHAR(50) NULL,
    ADD COLUMN `coverUrl` VARCHAR(500) NULL,
    ADD COLUMN `hotScore` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `intro` TEXT NULL,
    ADD COLUMN `status` ENUM('SERIALIZING', 'FINISHED') NOT NULL DEFAULT 'SERIALIZING',
    ADD COLUMN `wordCount` INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX `Book_title_idx` ON `Book`(`title`);

-- CreateIndex
CREATE INDEX `Book_author_idx` ON `Book`(`author`);

-- CreateIndex
CREATE INDEX `Book_category_status_idx` ON `Book`(`category`, `status`);
