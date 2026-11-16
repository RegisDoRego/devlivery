/*
  Warnings:

  - You are about to alter the column `price_hour` on the `developer_profiles` table. The data in that column could be lost. The data in that column will be cast from `Decimal(6,2)` to `Integer`.
  - You are about to alter the column `price_hour` on the `proposals` table. The data in that column could be lost. The data in that column will be cast from `Decimal(6,2)` to `Integer`.

*/
-- AlterTable
ALTER TABLE "developer_profiles" ALTER COLUMN "price_hour" SET DATA TYPE INTEGER;

-- AlterTable
ALTER TABLE "proposals" ALTER COLUMN "price_hour" SET DATA TYPE INTEGER;
