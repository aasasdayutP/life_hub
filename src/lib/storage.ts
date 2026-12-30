import { createClient } from "@supabase/supabase-js";

export class StorageNotConfiguredError extends Error {}

// ใช้ secret key ฝั่ง server เท่านั้น ห้ามส่งไปหน้าเว็บ
function getBucket() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new StorageNotConfiguredError("Supabase Storage is not configured.");
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return supabase.storage.from(process.env.SUPABASE_BUCKET || "life-hub");
}

export async function uploadImage(
  path: string,
  bytes: Uint8Array,
  contentType: string
) {
  const { error } = await getBucket().upload(path, bytes, { contentType });

  if (error) throw error;
}

export async function downloadImage(path: string) {
  const { data, error } = await getBucket().download(path);

  if (error) throw error;

  return data;
}

// ลบไม่สำเร็จก็ไม่ให้กระทบผู้ใช้ แค่มีไฟล์ค้างใน bucket
export async function removeImage(path: string) {
  try {
    const { error } = await getBucket().remove([path]);

    if (error) throw error;
  } catch (error) {
    console.error("REMOVE_IMAGE_ERROR", path, error);
  }
}
