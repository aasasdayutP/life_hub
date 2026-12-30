import crypto from "node:crypto";
import {
  cleanTag,
  type Drink,
  isSameTag,
  MAX_TAG_LENGTH,
  MAX_TAGS,
} from "@/lib/drink";
import { prisma } from "@/lib/prisma";
import {
  removeImage,
  StorageNotConfiguredError,
  uploadImage,
} from "@/lib/storage";

// Vercel รับ request ได้ไม่เกิน 4.5 MB (หน้าเว็บย่อรูปให้ก่อนส่งอยู่แล้ว)
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_DESCRIPTION_LENGTH = 5000;

type ImageFile = { bytes: Uint8Array; contentType: string; extension: string };

type DrinkInput = {
  drink_name?: string;
  brand?: string | null;
  drink_type?: string | null;
  abv?: number | null;
  price?: number | null;
  place?: string | null;
  tags?: string[];
  description?: string | null;
  rating?: number;
  image?: ImageFile;
  remove_image: boolean;
};

type CurrentUser = { user_id: number; user_uuid: string };

// error ที่ส่งข้อความกลับไปให้ผู้ใช้เห็นได้
export class DrinkError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

const DRINK_SELECT = {
  drink_uuid: true,
  drink_name: true,
  brand: true,
  drink_type: true,
  abv: true,
  price: true,
  place: true,
  tags: true,
  description: true,
  rating: true,
  image_path: true,
  created_at: true,
  updated_at: true,
} as const;

function toDrink(row: {
  drink_uuid: string;
  drink_name: string;
  brand: string | null;
  drink_type: string | null;
  abv: { toNumber(): number } | null;
  price: { toNumber(): number } | null;
  place: string | null;
  tags: string[];
  description: string | null;
  rating: number;
  image_path: string | null;
  created_at: Date;
  updated_at: Date;
}): Drink {
  const { image_path, abv, price, created_at, updated_at, ...drink } = row;
  // ใส่ชื่อไฟล์ใน v เพื่อให้ browser โหลดใหม่เมื่อเปลี่ยนรูป
  const version = image_path?.split("/").pop();

  return {
    ...drink,
    abv: abv?.toNumber() ?? null,
    price: price?.toNumber() ?? null,
    image_url: version
      ? `/api/drinks/${drink.drink_uuid}/image?v=${version}`
      : null,
    created_at: created_at.toISOString(),
    updated_at: updated_at.toISOString(),
  };
}

function getText(form: FormData, key: string) {
  const value = form.get(key);

  if (value === null) return undefined;

  if (typeof value !== "string" || value.includes("\0")) {
    throw new DrinkError("ข้อมูลไม่ถูกต้อง", 400);
  }

  return value.trim();
}

// ช่องที่ไม่บังคับ: ไม่ส่งมา = ไม่แก้, ส่งค่าว่าง = ล้างค่า
function getOptionalText(
  form: FormData,
  key: string,
  label: string,
  maxLength: number
) {
  const value = getText(form, key);

  if (value && value.length > maxLength) {
    throw new DrinkError(`${label}ต้องไม่เกิน ${maxLength} ตัวอักษร`, 400);
  }

  return value === undefined ? undefined : value || null;
}

function getOptionalNumber(
  form: FormData,
  key: string,
  label: string,
  max: number
) {
  const value = getText(form, key);

  if (value === undefined) return undefined;
  if (!value) return null;

  if (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) > max) {
    throw new DrinkError(
      `${label}ต้องเป็นตัวเลข 0-${max.toLocaleString("en-US")} ทศนิยมไม่เกิน 2 ตำแหน่ง`,
      400
    );
  }

  return Number(value);
}

// tags ส่งมาเป็น JSON array เช่น ["ขม","หอมส้ม"]
function getTags(form: FormData) {
  const value = getText(form, "tags");

  if (value === undefined) return undefined;

  let list: unknown;

  try {
    list = JSON.parse(value || "[]");
  } catch {
    throw new DrinkError("tag ไม่ถูกต้อง", 400);
  }

  if (!Array.isArray(list)) throw new DrinkError("tag ไม่ถูกต้อง", 400);

  const tags: string[] = [];

  for (const item of list) {
    if (typeof item !== "string" || item.includes("\0")) {
      throw new DrinkError("tag ไม่ถูกต้อง", 400);
    }

    const tag = cleanTag(item);

    if (tag.length > MAX_TAG_LENGTH) {
      throw new DrinkError(
        `tag ต้องไม่เกิน ${MAX_TAG_LENGTH} ตัวอักษร`,
        400
      );
    }

    if (tag && !tags.some((current) => isSameTag(current, tag))) {
      tags.push(tag);
    }
  }

  if (tags.length > MAX_TAGS) {
    throw new DrinkError(`ใส่ได้ไม่เกิน ${MAX_TAGS} tag`, 400);
  }

  return tags;
}

// ดูชนิดไฟล์จากเนื้อไฟล์จริง ไม่เชื่อนามสกุลที่ส่งมา
function detectImageType(bytes: Uint8Array) {
  const head = Buffer.from(bytes.subarray(0, 12));

  if (head.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) {
    return { contentType: "image/jpeg", extension: "jpg" };
  }

  if (head.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) {
    return { contentType: "image/png", extension: "png" };
  }

  if (
    head.toString("latin1", 0, 4) === "RIFF" &&
    head.toString("latin1", 8, 12) === "WEBP"
  ) {
    return { contentType: "image/webp", extension: "webp" };
  }

  return null;
}

export async function readDrinkForm(request: Request): Promise<DrinkInput> {
  let form: FormData;

  try {
    form = await request.formData();
  } catch {
    throw new DrinkError("รูปแบบข้อมูลไม่ถูกต้อง", 400);
  }

  const input: DrinkInput = {
    remove_image: form.get("remove_image") === "true",
  };

  const drinkName = getText(form, "drink_name");

  if (drinkName !== undefined) {
    if (!drinkName) throw new DrinkError("กรอกชื่อเครื่องดื่มก่อน", 400);
    if (drinkName.length > 255) {
      throw new DrinkError("ชื่อต้องไม่เกิน 255 ตัวอักษร", 400);
    }
    input.drink_name = drinkName;
  }

  input.brand = getOptionalText(form, "brand", "แบรนด์", 100);
  input.drink_type = getOptionalText(form, "drink_type", "ประเภท", 100);
  input.abv = getOptionalNumber(form, "abv", "แอลกอฮอล์", 100);
  input.price = getOptionalNumber(form, "price", "ราคา", 99_999_999);
  input.place = getOptionalText(form, "place", "ร้าน/ที่ซื้อ", 255);
  input.tags = getTags(form);

  const description = getText(form, "description");

  if (description !== undefined) {
    if (description.length > MAX_DESCRIPTION_LENGTH) {
      throw new DrinkError(
        `คำอธิบายต้องไม่เกิน ${MAX_DESCRIPTION_LENGTH} ตัวอักษร`,
        400
      );
    }
    input.description = description || null;
  }

  const rating = getText(form, "rating");

  if (rating !== undefined) {
    if (!/^[1-5]$/.test(rating)) {
      throw new DrinkError("ให้คะแนน 1-5 ดาวก่อน", 400);
    }
    input.rating = Number(rating);
  }

  const image = form.get("image");

  if (image instanceof File && image.size > 0) {
    if (image.size > MAX_IMAGE_BYTES) {
      throw new DrinkError("รูปต้องไม่เกิน 4 MB", 413);
    }

    const bytes = new Uint8Array(await image.arrayBuffer());
    const type = detectImageType(bytes);

    if (!type) {
      throw new DrinkError("ใช้ได้เฉพาะรูป JPG, PNG หรือ WebP", 400);
    }

    input.image = { bytes, ...type };
  }

  return input;
}

async function saveImage(
  user: CurrentUser,
  drinkUuid: string,
  image: ImageFile
) {
  const path = `drinks/${user.user_uuid}/${drinkUuid}/${crypto.randomUUID()}.${image.extension}`;

  try {
    await uploadImage(path, image.bytes, image.contentType);
  } catch (error) {
    if (error instanceof StorageNotConfiguredError) {
      throw new DrinkError("ยังไม่ได้ตั้งค่าที่เก็บรูป (Supabase Storage)", 503);
    }

    console.error("UPLOAD_IMAGE_ERROR", error);
    throw new DrinkError("อัปโหลดรูปไม่สำเร็จ ลองใหม่อีกครั้ง", 502);
  }

  return path;
}

export async function listDrinks(userId: number) {
  const rows = await prisma.drinks.findMany({
    where: { user_id: userId, deleted_at: null },
    select: DRINK_SELECT,
    orderBy: [{ created_at: "desc" }, { drink_id: "desc" }],
  });

  return rows.map(toDrink);
}

export async function findDrink(userId: number, drinkUuid: string) {
  const row = await prisma.drinks.findFirst({
    where: { drink_uuid: drinkUuid, user_id: userId, deleted_at: null },
    select: DRINK_SELECT,
  });

  if (!row) throw new DrinkError("ไม่พบเครื่องดื่มนี้", 404);

  return row;
}

export async function getDrink(userId: number, drinkUuid: string) {
  return toDrink(await findDrink(userId, drinkUuid));
}

export async function createDrink(user: CurrentUser, input: DrinkInput) {
  if (!input.drink_name) throw new DrinkError("กรอกชื่อเครื่องดื่มก่อน", 400);
  if (!input.rating) throw new DrinkError("ให้คะแนน 1-5 ดาวก่อน", 400);

  const drinkUuid = crypto.randomUUID();
  const imagePath = input.image
    ? await saveImage(user, drinkUuid, input.image)
    : null;

  try {
    const row = await prisma.drinks.create({
      data: {
        drink_uuid: drinkUuid,
        drink_name: input.drink_name,
        brand: input.brand,
        drink_type: input.drink_type,
        abv: input.abv,
        price: input.price,
        place: input.place,
        tags: input.tags,
        description: input.description ?? null,
        rating: input.rating,
        image_path: imagePath,
        user_id: user.user_id,
        created_by: user.user_id,
        updated_by: user.user_id,
      },
      select: DRINK_SELECT,
    });

    return toDrink(row);
  } catch (error) {
    if (imagePath) await removeImage(imagePath);
    throw error;
  }
}

export async function updateDrink(
  user: CurrentUser,
  drinkUuid: string,
  input: DrinkInput
) {
  const current = await findDrink(user.user_id, drinkUuid);
  const newImagePath = input.image
    ? await saveImage(user, drinkUuid, input.image)
    : input.remove_image
      ? null
      : undefined;

  let row;

  try {
    row = await prisma.drinks.update({
      where: { drink_uuid: drinkUuid, deleted_at: null },
      data: {
        drink_name: input.drink_name,
        brand: input.brand,
        drink_type: input.drink_type,
        abv: input.abv,
        price: input.price,
        place: input.place,
        tags: input.tags,
        description: input.description,
        rating: input.rating,
        image_path: newImagePath,
        updated_by: user.user_id,
        updated_at: new Date(),
      },
      select: DRINK_SELECT,
    });
  } catch (error) {
    if (newImagePath) await removeImage(newImagePath);
    throw error;
  }

  if (newImagePath !== undefined && current.image_path) {
    await removeImage(current.image_path);
  }

  return toDrink(row);
}

export async function deleteDrink(user: CurrentUser, drinkUuid: string) {
  const current = await findDrink(user.user_id, drinkUuid);

  await prisma.drinks.update({
    where: { drink_uuid: drinkUuid },
    data: {
      image_path: null,
      deleted_at: new Date(),
      deleted_by: user.user_id,
      updated_at: new Date(),
    },
  });

  if (current.image_path) await removeImage(current.image_path);
}
