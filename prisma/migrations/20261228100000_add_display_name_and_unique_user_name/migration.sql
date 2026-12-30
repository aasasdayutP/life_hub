-- user_name ห้ามซ้ำ ไม่สนตัวพิมพ์เล็ก/ใหญ่ (ถ้ามีชื่อซ้ำอยู่ migration จะหยุดตรงนี้ ต้องแก้ข้อมูลก่อน)
CREATE UNIQUE INDEX "users_user_name_lower_key" ON "users" (LOWER("user_name"));

-- ชื่อที่แสดงในเว็บ ซ้ำกันได้ บัญชีเดิมใช้ค่าเดียวกับ user_name
ALTER TABLE "users" ADD COLUMN "display_name" VARCHAR(255);
UPDATE "users" SET "display_name" = "user_name";
ALTER TABLE "users" ALTER COLUMN "display_name" SET NOT NULL;
