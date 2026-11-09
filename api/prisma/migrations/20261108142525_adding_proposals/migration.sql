-- CreateTable
CREATE TABLE "proposals" (
    "id" SERIAL NOT NULL,
    "order_id" INTEGER NOT NULL,
    "developer_id" INTEGER NOT NULL,
    "initiated_by" "ProposalInitiatedBy" NOT NULL,
    "status" "ProposalStatus" NOT NULL DEFAULT 'pending',
    "price_hour" DECIMAL(6,2) NOT NULL,
    "responded_at" TIMESTAMP(3),
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "proposals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "proposals_order_id_idx" ON "proposals"("order_id");

-- CreateIndex
CREATE INDEX "proposals_developer_id_idx" ON "proposals"("developer_id");

-- AddForeignKey
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_developer_id_fkey" FOREIGN KEY ("developer_id") REFERENCES "developer_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
