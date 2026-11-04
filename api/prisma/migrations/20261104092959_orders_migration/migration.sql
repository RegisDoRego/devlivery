-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('searching', 'in_progress', 'awaiting_validation', 'closed', 'cancelled');

-- CreateEnum
CREATE TYPE "CancelReason" AS ENUM ('client_cancelled', 'no_developer', 'payment_failed');

-- CreateEnum
CREATE TYPE "ProposalInitiatedBy" AS ENUM ('client', 'developer');

-- CreateEnum
CREATE TYPE "ProposalStatus" AS ENUM ('pending', 'accepted', 'declined', 'expired');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('authorized', 'captured', 'released', 'failed');

-- CreateTable
CREATE TABLE "orders" (
    "id" SERIAL NOT NULL,
    "client_id" INTEGER NOT NULL,
    "developer_id" INTEGER,
    "stack_id" INTEGER NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "description" TEXT NOT NULL,
    "price" DECIMAL(6,2),
    "status" "OrderStatus" NOT NULL DEFAULT 'searching',
    "is_open" BOOLEAN NOT NULL DEFAULT false,
    "cancel_reason" "CancelReason",
    "deadline_at" TIMESTAMP(3),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "developerProfileId" INTEGER,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_developerProfileId_fkey" FOREIGN KEY ("developerProfileId") REFERENCES "developer_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
