import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { Prisma } from "../../generated/prisma";
import {
  clearLoginAttempts,
  LOCK_MINUTES,
  reserveLoginAttempt,
} from "@/lib/login-limit";
import {
  createSession,
  getPasswordHashRounds,
  hashPassword,
  logout,
  verifyPassword,
} from "@/lib/auth";

const TARGET_PASSWORD_ROUNDS = 10;
const INVALID_LOGIN_MESSAGE = "Username อีเมล หรือรหัสผ่านไม่ถูกต้อง";

type AuthFailure = {
  success: false;
  message: string;
  status: number;
};

type AuthUser = {
  user_id: number;
  user_uuid: string;
  user_name: string;
  display_name: string;
  email: string;
  role_id: number;
  created_at?: Date;
};

type AuthResult =
  | AuthFailure
  | {
      success: true;
      user: AuthUser;
    };

function authFailure(message: string, status: number): AuthFailure {
  return {
    success: false,
    message,
    status,
  };
}

// คืนข้อความเมื่ออีเมลหรือ username ถูกใช้แล้ว
async function findRegisterConflict(userName: string, email: string) {
  const userByEmail = await prisma.users.findUnique({
    where: { email },
    select: { user_id: true },
  });

  if (userByEmail) {
    return "อีเมลนี้ถูกใช้งานแล้ว";
  }

  if (await findUserIdByName(userName)) {
    return "Username นี้ถูกใช้งานแล้ว";
  }

  return null;
}

// ใช้ lower() ให้ตรงกับ unique index ใน DB
async function findUserIdByName(userName: string) {
  const rows = await prisma.$queryRaw<{ user_id: number }[]>`
    SELECT user_id FROM users WHERE lower(user_name) = lower(${userName}) LIMIT 1
  `;

  return rows[0]?.user_id ?? null;
}

export async function registerUser(input: {
  user_name: string;
  display_name: string;
  email: string;
  password: string;
}): Promise<AuthResult> {
  const userName = input.user_name.trim();
  const displayName = input.display_name.trim() || userName;
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (!userName || !email || !password) {
    return authFailure("กรอกข้อมูลให้ครบ", 400);
  }

  if (userName.length > 255 || displayName.length > 255) {
    return authFailure("ชื่อต้องไม่เกิน 255 ตัวอักษร", 400);
  }

  if (email.length > 100 || !z.email().safeParse(email).success) {
    return authFailure("รูปแบบอีเมลไม่ถูกต้อง", 400);
  }

  if (password.length < 8) {
    return authFailure("รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร", 400);
  }

  const conflict = await findRegisterConflict(userName, email);

  if (conflict) {
    return authFailure(conflict, 409);
  }

  const role = await prisma.roles.upsert({
    where: {
      role_name: "user",
    },
    update: {},
    create: {
      role_name: "user",
    },
    select: {
      role_id: true,
    },
  });

  const hashedPassword = await hashPassword(password);
  let user;

  try {
    user = await prisma.users.create({
      data: {
        user_name: userName,
        display_name: displayName,
        email,
        password: hashedPassword,
        role_id: role.role_id,
        is_active: true,
      },
      select: {
        user_id: true,
        user_uuid: true,
        user_name: true,
        display_name: true,
        email: true,
        role_id: true,
        created_at: true,
      },
    });
  } catch (error) {
    // สมัครพร้อมกันด้วยชื่อ/อีเมลเดียวกัน: DB กันไว้ให้ คนที่ช้ากว่าได้ 409
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const message = await findRegisterConflict(userName, email);

      if (message) {
        return authFailure(message, 409);
      }
    }

    throw error;
  }

  await createSession({
    user_id: user.user_id,
    user_uuid: user.user_uuid,
  });

  return {
    success: true,
    user,
  };
}

const LOGIN_USER_SELECT = {
  user_id: true,
  user_uuid: true,
  user_name: true,
  display_name: true,
  email: true,
  password: true,
  role_id: true,
} as const;

// หาจากอีเมลก่อน ถ้าไม่เจอค่อยหาจาก username
async function findLoginUser(identifier: string) {
  const active = { is_active: true, deleted_at: null };

  const userByEmail = await prisma.users.findFirst({
    where: { email: identifier.toLowerCase(), ...active },
    select: LOGIN_USER_SELECT,
  });

  if (userByEmail) {
    return userByEmail;
  }

  const userId = await findUserIdByName(identifier);

  if (!userId) {
    return null;
  }

  return prisma.users.findFirst({
    where: { user_id: userId, ...active },
    select: LOGIN_USER_SELECT,
  });
}

export async function loginUser(input: {
  identifier: string;
  password: string;
  ip: string;
  remember_me: boolean;
}): Promise<AuthResult> {
  const identifier = input.identifier.trim();
  const password = input.password;

  if (!identifier || !password) {
    return authFailure("กรอก Username หรืออีเมล และรหัสผ่าน", 400);
  }

  if (identifier.length > 255) {
    return authFailure(INVALID_LOGIN_MESSAGE, 401);
  }

  const user = await findLoginUser(identifier);

  // นับรวมที่อีเมลของบัญชี เพื่อไม่ให้สลับชื่อ/อีเมลแล้วเดารหัสได้เกินจำนวน
  const attemptKey = user?.email ?? identifier.toLowerCase().slice(0, 100);

  if (!(await reserveLoginAttempt(attemptKey, input.ip))) {
    return authFailure(
      `ล็อกอินผิดเกินกำหนด กรุณาลองใหม่ใน ${LOCK_MINUTES} นาที`,
      429
    );
  }

  if (!user) {
    return authFailure(INVALID_LOGIN_MESSAGE, 401);
  }

  const passwordOk = await verifyPassword(password, user.password);

  if (!passwordOk) {
    return authFailure(INVALID_LOGIN_MESSAGE, 401);
  }

  await clearLoginAttempts(attemptKey, input.ip);

  const currentRounds = getPasswordHashRounds(user.password);
  if (currentRounds < TARGET_PASSWORD_ROUNDS) {
    await prisma.users.update({
      where: {
        user_id: user.user_id,
      },
      data: {
        password: await hashPassword(password),
        updated_at: new Date(),
      },
    });
  }

  await createSession(
    {
      user_id: user.user_id,
      user_uuid: user.user_uuid,
    },
    input.remember_me
  );

  return {
    success: true,
    user: {
      user_id: user.user_id,
      user_uuid: user.user_uuid,
      user_name: user.user_name,
      display_name: user.display_name,
      email: user.email,
      role_id: user.role_id,
    },
  };
}

export async function logoutUser() {
  await logout();

  return {
    success: true,
  };
}
