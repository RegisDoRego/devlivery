/*
  Warnings:

  - You are about to drop the column `developerProfileId` on the `orders` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "orders" DROP CONSTRAINT "orders_developerProfileId_fkey";

-- AlterTable
ALTER TABLE "orders" DROP COLUMN "developerProfileId",
ALTER COLUMN "deadline_at" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "started_at" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "completed_at" SET DATA TYPE TIMESTAMPTZ;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_developer_id_fkey" FOREIGN KEY ("developer_id") REFERENCES "developer_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_stack_id_fkey" FOREIGN KEY ("stack_id") REFERENCES "stacks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
