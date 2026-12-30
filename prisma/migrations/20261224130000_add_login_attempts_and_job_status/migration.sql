-- CreateTable
CREATE TABLE "login_attempts" (
    "email" VARCHAR(100) NOT NULL,
    "ip" VARCHAR(45) NOT NULL,
    "failed_count" INTEGER NOT NULL DEFAULT 0,
    "last_failed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "login_attempts_pkey" PRIMARY KEY ("email","ip")
);

-- CreateIndex
CREATE INDEX "idx_login_attempts_last_failed" ON "login_attempts"("last_failed_at");

-- Seed job_status (ข้ามตัวที่มีอยู่แล้ว ไม่สนตัวพิมพ์เล็ก/ใหญ่)
INSERT INTO "job_status" ("status_name")
SELECT v.name
FROM (VALUES ('pending'), ('completed'), ('cancelled')) AS v(name)
WHERE NOT EXISTS (
    SELECT 1 FROM "job_status" s WHERE LOWER(s."status_name") = v.name
);
