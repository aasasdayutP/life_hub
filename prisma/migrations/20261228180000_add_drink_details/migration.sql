-- AlterTable
ALTER TABLE "drinks"
    ADD COLUMN "brand" VARCHAR(100),
    ADD COLUMN "drink_type" VARCHAR(100),
    ADD COLUMN "abv" DECIMAL(5,2),
    ADD COLUMN "price" DECIMAL(10,2),
    ADD COLUMN "place" VARCHAR(255),
    ADD COLUMN "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    ADD CONSTRAINT "drinks_abv_check" CHECK ("abv" BETWEEN 0 AND 100),
    ADD CONSTRAINT "drinks_price_check" CHECK ("price" >= 0);
