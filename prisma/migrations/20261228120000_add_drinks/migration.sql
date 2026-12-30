-- CreateTable
CREATE TABLE "drinks" (
    "drink_id" SERIAL NOT NULL,
    "drink_uuid" UUID NOT NULL DEFAULT gen_random_uuid(),
    "drink_name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "rating" SMALLINT NOT NULL,
    "image_path" VARCHAR(255),
    "user_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "deleted_by" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "drinks_pkey" PRIMARY KEY ("drink_id"),
    CONSTRAINT "drinks_rating_check" CHECK ("rating" BETWEEN 1 AND 5)
);

-- CreateIndex
CREATE UNIQUE INDEX "drinks_drink_uuid_key" ON "drinks"("drink_uuid");
CREATE INDEX "idx_drinks_user_deleted" ON "drinks"("user_id", "deleted_at");

-- AddForeignKey
ALTER TABLE "drinks" ADD CONSTRAINT "fk_drinks_user" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION;
