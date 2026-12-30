-- CreateTable
CREATE TABLE "wallet_categories" (
    "category_id" SERIAL NOT NULL,
    "category_uuid" UUID NOT NULL DEFAULT gen_random_uuid(),
    "entry_type" VARCHAR(10) NOT NULL,
    "category_name" VARCHAR(50) NOT NULL,
    "icon" VARCHAR(16) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "user_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "deleted_by" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "wallet_categories_pkey" PRIMARY KEY ("category_id"),
    CONSTRAINT "wallet_categories_entry_type_check" CHECK ("entry_type" IN ('income', 'expense'))
);

-- CreateTable
CREATE TABLE "wallet_entries" (
    "entry_id" SERIAL NOT NULL,
    "entry_uuid" UUID NOT NULL DEFAULT gen_random_uuid(),
    "amount" DECIMAL(12,2) NOT NULL,
    "entry_date" DATE NOT NULL,
    "note" VARCHAR(255),
    "category_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "deleted_by" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "wallet_entries_pkey" PRIMARY KEY ("entry_id"),
    CONSTRAINT "wallet_entries_amount_check" CHECK ("amount" > 0)
);

-- CreateIndex
CREATE UNIQUE INDEX "wallet_categories_category_uuid_key" ON "wallet_categories"("category_uuid");
CREATE UNIQUE INDEX "wallet_categories_user_type_name_key" ON "wallet_categories"("user_id", "entry_type", LOWER("category_name"));
CREATE UNIQUE INDEX "wallet_entries_entry_uuid_key" ON "wallet_entries"("entry_uuid");
CREATE INDEX "idx_wallet_entries_user_date" ON "wallet_entries"("user_id", "entry_date");

-- AddForeignKey
ALTER TABLE "wallet_categories" ADD CONSTRAINT "fk_wallet_categories_user" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "wallet_entries" ADD CONSTRAINT "fk_wallet_entries_category" FOREIGN KEY ("category_id") REFERENCES "wallet_categories"("category_id") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "wallet_entries" ADD CONSTRAINT "fk_wallet_entries_user" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION;
