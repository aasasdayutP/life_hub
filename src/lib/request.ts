import { z } from "zod";

const uuidSchema = z.guid();

export function isUuid(value: string) {
  return uuidSchema.safeParse(value).success;
}

export async function readJsonObject(request: Request) {
  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return null;
    }

    // Postgres เก็บ null byte ใน text ไม่ได้
    if (
      Object.values(body).some(
        (value) => typeof value === "string" && value.includes("\0")
      )
    ) {
      return null;
    }

    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function getString(body: Record<string, unknown>, key: string) {
  const value = body[key];

  return typeof value === "string" ? value : "";
}

// บน Vercel ค่า x-forwarded-for ถูกเขียนทับโดย Vercel ผู้ใช้ปลอมเองไม่ได้
export function getClientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0];

  return (forwarded?.trim() || "unknown").slice(0, 45);
}

// ค่าว่าง = null, วันที่ผิดรูปแบบ = undefined
export function parseDate(value: unknown): Date | null | undefined {
  const text = String(value || "").trim();

  if (!text) return null;

  const date = new Date(text);
  const year = date.getUTCFullYear();

  return year >= 1 && year <= 9999 ? date : undefined;
}
