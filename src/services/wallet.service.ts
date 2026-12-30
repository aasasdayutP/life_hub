import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/request";
import {
  DEFAULT_CATEGORIES,
  type EntryType,
  MAX_AMOUNT,
  TYPE_LABEL,
  type WalletCategory,
  type WalletEntry,
} from "@/lib/wallet";
import { Prisma } from "../../generated/prisma";

const MAX_CATEGORIES = 100;
const MAX_RANGE_DAYS = 366;
const DAY_MS = 24 * 60 * 60 * 1000;

type Body = Record<string, unknown>;

// error ที่ส่งข้อความกลับไปให้ผู้ใช้เห็นได้
export class WalletError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

const CATEGORY_SELECT = {
  category_uuid: true,
  entry_type: true,
  category_name: true,
  icon: true,
} as const;

const ENTRY_SELECT = {
  entry_uuid: true,
  amount: true,
  entry_date: true,
  note: true,
  wallet_categories: { select: CATEGORY_SELECT },
} as const;

type CategoryRow = Prisma.wallet_categoriesGetPayload<{
  select: typeof CATEGORY_SELECT;
}>;

function toCategory(row: CategoryRow): WalletCategory {
  return { ...row, entry_type: row.entry_type as EntryType };
}

function toEntry(
  row: Prisma.wallet_entriesGetPayload<{ select: typeof ENTRY_SELECT }>
): WalletEntry {
  return {
    entry_uuid: row.entry_uuid,
    amount: row.amount.toNumber(),
    entry_date: row.entry_date.toISOString().slice(0, 10),
    note: row.note,
    category: toCategory(row.wallet_categories),
  };
}

function parseDay(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00Z`);
  const isReal =
    !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);

  return isReal ? date : null;
}

function readAmount(value: unknown) {
  const text =
    typeof value === "number" || typeof value === "string"
      ? String(value).trim()
      : "";
  const amount = Number(text);

  if (
    !/^\d+(\.\d{1,2})?$/.test(text) ||
    amount <= 0 ||
    amount > MAX_AMOUNT
  ) {
    throw new WalletError(
      "จำนวนเงินต้องมากกว่า 0 และมีทศนิยมไม่เกิน 2 ตำแหน่ง",
      400
    );
  }

  return amount;
}

function readEntryDate(value: unknown) {
  const date = parseDay(value);
  const year = date?.getUTCFullYear() ?? 0;

  // กันพิมพ์ปี พ.ศ. ลงไปตรงๆ
  if (!date || year < 2000 || year > 2100) {
    throw new WalletError("วันที่ไม่ถูกต้อง (ใช้ปี ค.ศ.)", 400);
  }

  return date;
}

function readText(value: unknown, label: string, maxLength: number) {
  if (value === null) return "";

  if (typeof value !== "string") {
    throw new WalletError(`${label}ไม่ถูกต้อง`, 400);
  }

  const text = value.trim();

  if (text.length > maxLength) {
    throw new WalletError(`${label}ต้องไม่เกิน ${maxLength} ตัวอักษร`, 400);
  }

  return text;
}

function readCategoryName(value: unknown) {
  const name = readText(value ?? null, "ชื่อหมวด", 50);

  if (!name) throw new WalletError("กรอกชื่อหมวดก่อน", 400);

  return name;
}

function readIcon(value: unknown) {
  return readText(value ?? null, "ไอคอน", 16) || "🏷️";
}

async function findCategoryId(
  userId: number,
  categoryUuid: unknown,
  currentId?: number
) {
  const category =
    typeof categoryUuid === "string" && isUuid(categoryUuid)
      ? await prisma.wallet_categories.findFirst({
          where: { category_uuid: categoryUuid, user_id: userId },
          select: { category_id: true, deleted_at: true },
        })
      : null;

  // หมวดที่ซ่อนแล้วใช้ต่อได้เฉพาะรายการที่ใช้หมวดนั้นอยู่เดิม
  if (
    !category ||
    (category.deleted_at && category.category_id !== currentId)
  ) {
    throw new WalletError("เลือกหมวดก่อน", 400);
  }

  return category.category_id;
}

export async function listEntries(
  userId: number,
  from: string | null,
  to: string | null
) {
  const start = parseDay(from);
  const end = parseDay(to);
  const days =
    start && end ? (end.getTime() - start.getTime()) / DAY_MS + 1 : 0;

  if (!start || !end || days < 1 || days > MAX_RANGE_DAYS) {
    throw new WalletError(
      `เลือกช่วงวันที่ได้ไม่เกิน ${MAX_RANGE_DAYS} วัน`,
      400
    );
  }

  const rows = await prisma.wallet_entries.findMany({
    where: {
      user_id: userId,
      deleted_at: null,
      entry_date: { gte: start, lte: end },
    },
    select: ENTRY_SELECT,
    orderBy: [{ entry_date: "desc" }, { entry_id: "desc" }],
  });

  return rows.map(toEntry);
}

export async function createEntry(userId: number, body: Body) {
  const amount = readAmount(body.amount);
  const entryDate = readEntryDate(body.entry_date);
  const note = readText(body.note ?? null, "โน้ต", 255) || null;
  const categoryId = await findCategoryId(userId, body.category_uuid);

  const row = await prisma.wallet_entries.create({
    data: {
      amount,
      entry_date: entryDate,
      note,
      category_id: categoryId,
      user_id: userId,
      created_by: userId,
      updated_by: userId,
    },
    select: ENTRY_SELECT,
  });

  return toEntry(row);
}

export async function updateEntry(
  userId: number,
  entryUuid: string,
  body: Body
) {
  const where = { entry_uuid: entryUuid, user_id: userId, deleted_at: null };
  const current = await prisma.wallet_entries.findFirst({
    where,
    select: { category_id: true },
  });

  if (!current) throw new WalletError("ไม่พบรายการนี้", 404);

  const row = await prisma.wallet_entries.update({
    where,
    data: {
      amount: body.amount === undefined ? undefined : readAmount(body.amount),
      entry_date:
        body.entry_date === undefined
          ? undefined
          : readEntryDate(body.entry_date),
      note:
        body.note === undefined
          ? undefined
          : readText(body.note, "โน้ต", 255) || null,
      category_id:
        body.category_uuid === undefined
          ? undefined
          : await findCategoryId(
              userId,
              body.category_uuid,
              current.category_id
            ),
      updated_by: userId,
      updated_at: new Date(),
    },
    select: ENTRY_SELECT,
  });

  return toEntry(row);
}

export async function deleteEntry(userId: number, entryUuid: string) {
  const { count } = await prisma.wallet_entries.updateMany({
    where: { entry_uuid: entryUuid, user_id: userId, deleted_at: null },
    data: {
      deleted_at: new Date(),
      deleted_by: userId,
      updated_at: new Date(),
    },
  });

  if (count === 0) throw new WalletError("ไม่พบรายการนี้", 404);
}

async function createDefaultCategories(userId: number) {
  const data = (["expense", "income"] as const).flatMap((type) =>
    DEFAULT_CATEGORIES[type].map(([icon, name], index) => ({
      entry_type: type,
      category_name: name,
      icon,
      sort_order: index,
      user_id: userId,
      created_by: userId,
      updated_by: userId,
    }))
  );

  // เปิดสองแท็บพร้อมกันก็ไม่ได้หมวดซ้ำ
  await prisma.wallet_categories.createMany({ data, skipDuplicates: true });
}

function findCategories(userId: number) {
  return prisma.wallet_categories.findMany({
    where: { user_id: userId },
    select: { ...CATEGORY_SELECT, deleted_at: true },
    orderBy: [{ sort_order: "asc" }, { category_id: "asc" }],
  });
}

export async function listCategories(userId: number) {
  let rows = await findCategories(userId);

  if (rows.length === 0) {
    await createDefaultCategories(userId);
    rows = await findCategories(userId);
  }

  return rows
    .filter((row) => !row.deleted_at)
    .map(({ category_uuid, entry_type, category_name, icon }) =>
      toCategory({ category_uuid, entry_type, category_name, icon })
    );
}

// ชื่อซ้ำกัน DB จะกันไว้ให้ (P2002)
async function saveCategory(save: () => Promise<CategoryRow>) {
  try {
    return toCategory(await save());
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new WalletError("มีหมวดชื่อนี้แล้ว หรือซ่อนไว้อยู่", 409);
    }

    throw error;
  }
}

export async function createCategory(userId: number, body: Body) {
  const type = body.entry_type;
  const name = readCategoryName(body.category_name);
  const icon = readIcon(body.icon);

  if (typeof type !== "string" || !Object.hasOwn(TYPE_LABEL, type)) {
    throw new WalletError("ประเภทไม่ถูกต้อง", 400);
  }

  const rows = await findCategories(userId);
  const hidden = rows.find(
    (row) =>
      row.deleted_at &&
      row.entry_type === type &&
      row.category_name.toLowerCase() === name.toLowerCase()
  );

  if (rows.filter((row) => !row.deleted_at).length >= MAX_CATEGORIES) {
    throw new WalletError(`มีได้ไม่เกิน ${MAX_CATEGORIES} หมวด`, 400);
  }

  // เพิ่มชื่อเดิมที่เคยซ่อน = เอากลับมาใช้
  if (hidden) {
    return saveCategory(() =>
      prisma.wallet_categories.update({
        where: { category_uuid: hidden.category_uuid },
        data: {
          category_name: name,
          icon,
          deleted_at: null,
          deleted_by: null,
          updated_by: userId,
          updated_at: new Date(),
        },
        select: CATEGORY_SELECT,
      })
    );
  }

  return saveCategory(() =>
    prisma.wallet_categories.create({
      data: {
        entry_type: type,
        category_name: name,
        icon,
        sort_order: rows.length,
        user_id: userId,
        created_by: userId,
        updated_by: userId,
      },
      select: CATEGORY_SELECT,
    })
  );
}

async function requireCategory(userId: number, categoryUuid: string) {
  const where = {
    category_uuid: categoryUuid,
    user_id: userId,
    deleted_at: null,
  };

  if (!(await prisma.wallet_categories.findFirst({ where }))) {
    throw new WalletError("ไม่พบหมวดนี้", 404);
  }

  return where;
}

export async function updateCategory(
  userId: number,
  categoryUuid: string,
  body: Body
) {
  const where = await requireCategory(userId, categoryUuid);
  const data = {
    category_name:
      body.category_name === undefined
        ? undefined
        : readCategoryName(body.category_name),
    icon: body.icon === undefined ? undefined : readIcon(body.icon),
    updated_by: userId,
    updated_at: new Date(),
  };

  return saveCategory(() =>
    prisma.wallet_categories.update({ where, data, select: CATEGORY_SELECT })
  );
}

export async function hideCategory(userId: number, categoryUuid: string) {
  const where = await requireCategory(userId, categoryUuid);

  await prisma.wallet_categories.update({
    where,
    data: {
      deleted_at: new Date(),
      deleted_by: userId,
      updated_at: new Date(),
    },
  });
}
