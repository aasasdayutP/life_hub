export type EntryType = "income" | "expense";

export const TYPE_LABEL: Record<EntryType, string> = {
  income: "รายรับ",
  expense: "รายจ่าย",
};

export const MAX_AMOUNT = 9_999_999_999.99;

export type WalletCategory = {
  category_uuid: string;
  entry_type: EntryType;
  category_name: string;
  icon: string;
};

export type WalletEntry = {
  entry_uuid: string;
  amount: number;
  /** YYYY-MM-DD */
  entry_date: string;
  note: string | null;
  category: WalletCategory;
};

// หมวดเริ่มต้น สร้างให้ตอนเปิด Wallet ครั้งแรก
export const DEFAULT_CATEGORIES: Record<EntryType, [string, string][]> = {
  expense: [
    ["🍚", "อาหาร"],
    ["☕", "กาแฟ/ขนม"],
    ["🍺", "เหล้า/เบียร์"],
    ["🚆", "เดินทาง"],
    ["⛽", "รถ/น้ำมัน"],
    ["🏠", "ค่าบ้าน/ค่าห้อง"],
    ["💡", "ค่าน้ำ/ค่าไฟ"],
    ["📱", "มือถือ/เน็ต"],
    ["🧻", "ของใช้ในบ้าน"],
    ["👕", "เสื้อผ้า"],
    ["💇", "ความงาม/ตัดผม"],
    ["🛒", "ช้อปปิ้ง"],
    ["💻", "ไอที/อุปกรณ์"],
    ["🎮", "เกม/บันเทิง"],
    ["📺", "Subscription"],
    ["💊", "สุขภาพ/ยา"],
    ["🏃", "ออกกำลังกาย"],
    ["🌴", "ท่องเที่ยว"],
    ["📚", "เรียน/หนังสือ"],
    ["👪", "ครอบครัว"],
    ["🎁", "ของขวัญ/ทำบุญ"],
    ["🐶", "สัตว์เลี้ยง"],
    ["💳", "ผ่อน/หนี้"],
    ["📄", "ประกัน/ภาษี"],
    ["🐷", "ออม/ลงทุน"],
    ["📦", "อื่นๆ"],
  ],
  income: [
    ["💼", "เงินเดือน"],
    ["🔧", "งานเสริม"],
    ["🎉", "โบนัส"],
    ["🏪", "ขายของ"],
    ["📈", "ดอกเบี้ย/ปันผล"],
    ["💸", "เงินคืน"],
    ["🎁", "มีคนให้"],
    ["📦", "อื่นๆ"],
  ],
};

// บวกเงินเป็นสตางค์ กันทศนิยมเพี้ยน
export function sumSatang(entries: { amount: number }[]) {
  return entries.reduce(
    (total, entry) => total + Math.round(entry.amount * 100),
    0
  );
}

export function formatBaht(satang: number) {
  return (satang / 100).toLocaleString("en-US", {
    minimumFractionDigits: satang % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

// วันที่ตามเวลาไทย
export function getToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function addDays(date: string, days: number) {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);

  return next.toISOString().slice(0, 10);
}

/** month = YYYY-MM */
export function addMonths(month: string, months: number) {
  const next = new Date(`${month}-01T00:00:00Z`);
  next.setUTCMonth(next.getUTCMonth() + months);

  return next.toISOString().slice(0, 7);
}

export function getMonthEnd(month: string) {
  return addDays(`${addMonths(month, 1)}-01`, -1);
}

export function formatDate(
  date: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }
) {
  return new Intl.DateTimeFormat("th-TH", {
    ...options,
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export function formatMonth(month: string) {
  return formatDate(`${month}-01`, { month: "long", year: "numeric" });
}
