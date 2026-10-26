-- CreateEnum
CREATE TYPE "Availability" AS ENUM ('available', 'unavailable');

-- CreateEnum
CREATE TYPE "Speciality" AS ENUM ('front', 'back', 'fullstack', 'mobile', 'devops', 'data');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "firstname" VARCHAR(100) NOT NULL,
    "lastname" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password" VARCHAR(255) NOT NULL,
    "stripe_customer_id" VARCHAR(255),
    "stripe_payment_method_id" VARCHAR(255),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "developer_profiles" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "price_hour" DECIMAL(6,2) NOT NULL,
    "availability" "Availability" NOT NULL DEFAULT 'unavailable',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "developer_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stacks" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,

    CONSTRAINT "stacks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "developer_stacks" (
    "developer_id" INTEGER NOT NULL,
    "stack_id" INTEGER NOT NULL,

    CONSTRAINT "developer_stacks_pkey" PRIMARY KEY ("developer_id","stack_id")
);

-- CreateTable
CREATE TABLE "developer_specialities" (
    "developer_id" INTEGER NOT NULL,
    "speciality" "Speciality" NOT NULL,

    CONSTRAINT "developer_specialities_pkey" PRIMARY KEY ("developer_id","speciality")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_stripe_customer_id_key" ON "users"("stripe_customer_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_stripe_payment_method_id_key" ON "users"("stripe_payment_method_id");

-- CreateIndex
CREATE UNIQUE INDEX "developer_profiles_user_id_key" ON "developer_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "stacks_name_key" ON "stacks"("name");

-- CreateIndex
CREATE INDEX "developer_stacks_stack_id_idx" ON "developer_stacks"("stack_id");

-- AddForeignKey
ALTER TABLE "developer_profiles" ADD CONSTRAINT "developer_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "developer_stacks" ADD CONSTRAINT "developer_stacks_developer_id_fkey" FOREIGN KEY ("developer_id") REFERENCES "developer_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "developer_stacks" ADD CONSTRAINT "developer_stacks_stack_id_fkey" FOREIGN KEY ("stack_id") REFERENCES "stacks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "developer_specialities" ADD CONSTRAINT "developer_specialities_developer_id_fkey" FOREIGN KEY ("developer_id") REFERENCES "developer_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
