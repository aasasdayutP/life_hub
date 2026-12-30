import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { cache } from "react";
import { decryptSessionToken, encryptSessionToken } from "./session-token";

const SESSION_COOKIE_NAME = "lifehub_session";
const SESSION_DAYS = 1;
const REMEMBER_ME_DAYS = 30;

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export function getPasswordHashRounds(hashedPassword: string) {
  return bcrypt.getRounds(hashedPassword);
}

export async function verifyPassword(password: string, hashedPassword: string) {
  return bcrypt.compare(password, hashedPassword);
}

export async function createSession(
  user: {
    user_id: number;
    user_uuid: string;
  },
  rememberMe = false
) {
  const tokenHash = crypto.randomBytes(32).toString("hex");

  const expiresAt = new Date();
  expiresAt.setDate(
    expiresAt.getDate() + (rememberMe ? REMEMBER_ME_DAYS : SESSION_DAYS)
  );

  // ลบ session ของ user นี้ที่หมดอายุหรือ logout ไปแล้ว
  await prisma.sessions.deleteMany({
    where: {
      user_id: user.user_id,
      OR: [{ expires_at: { lte: new Date() } }, { deleted_at: { not: null } }],
    },
  });

  const session = await prisma.sessions.create({
    data: {
      user_id: user.user_id,
      token_hash: tokenHash,
      remember_me: rememberMe,
      expires_at: expiresAt,
    },
    select: {
      session_id: true,
    },
  });

  const token = await encryptSessionToken(
    {
      session_id: session.session_id,
      user_id: user.user_id,
      user_uuid: user.user_uuid,
    },
    expiresAt
  );
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // ไม่ใส่ expires = cookie หายเมื่อปิดเบราว์เซอร์
    ...(rememberMe ? { expires: expiresAt } : {}),
  });
}

export const getCurrentUser = cache(async () => {
  const totalStart = Date.now();

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    console.log(`[AUTH] no token ${Date.now() - totalStart}ms`);
    return null;
  }

  let payload;
  try {
    payload = await decryptSessionToken(token);
  } catch {
    return null;
  }

  const session = await prisma.sessions.findFirst({
    where: {
      session_id: payload.session_id,
      user_id: payload.user_id,
      deleted_at: null,
      expires_at: {
        gt: new Date(),
      },
      users: {
        user_uuid: payload.user_uuid,
        deleted_at: null,
        is_active: true,
      },
    },
    select: {
      users: {
        select: {
          user_id: true,
          user_uuid: true,
          user_name: true,
          display_name: true,
          email: true,
          role_id: true,
          is_active: true,
          roles: {
            select: {
              role_name: true,
            },
          },
        },
      },
    },
  });

  console.log(`[AUTH] total ${Date.now() - totalStart}ms`);

  if (!session) return null;

  return session.users;
});

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function logout() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    try {
      const payload = await decryptSessionToken(token);

      await prisma.sessions.updateMany({
        where: {
          session_id: payload.session_id,
          user_id: payload.user_id,
          deleted_at: null,
        },
        data: {
          deleted_at: new Date(),
        },
      });
    } catch {
    }

    cookieStore.delete(SESSION_COOKIE_NAME);
  }
}
