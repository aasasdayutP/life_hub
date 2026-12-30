import { prisma } from "@/lib/prisma";

const MAX_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;

// จองสิทธิ์ 1 ครั้งก่อนตรวจรหัสผ่าน ทำใน query เดียวเพื่อกันยิงพร้อมกันหลาย request
// คืน false เมื่อผิดครบแล้วและยังไม่พ้นเวลาล็อก
export async function reserveLoginAttempt(email: string, ip: string) {
  const rows = await prisma.$queryRaw<{ failed_count: number }[]>`
    INSERT INTO login_attempts AS a (email, ip, failed_count, last_failed_at)
    VALUES (${email}, ${ip}, 1, now())
    ON CONFLICT (email, ip) DO UPDATE SET
      failed_count = CASE
        WHEN a.last_failed_at <= now() - make_interval(mins => ${LOCK_MINUTES}::int) THEN 1
        ELSE a.failed_count + 1
      END,
      last_failed_at = now()
    WHERE a.failed_count < ${MAX_ATTEMPTS}::int
      OR a.last_failed_at <= now() - make_interval(mins => ${LOCK_MINUTES}::int)
    RETURNING failed_count
  `;

  return rows.length > 0;
}

// ล็อกอินสำเร็จ: ล้างตัวนับของตัวเอง พร้อมเก็บกวาดแถวที่หมดอายุแล้ว
export async function clearLoginAttempts(email: string, ip: string) {
  await prisma.login_attempts.deleteMany({
    where: {
      OR: [
        { email, ip },
        {
          last_failed_at: {
            lt: new Date(Date.now() - LOCK_MINUTES * 60 * 1000),
          },
        },
      ],
    },
  });
}
