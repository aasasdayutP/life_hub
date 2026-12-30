export const TIERS = ["S", "A", "B", "C", "D"] as const;
export type Tier = (typeof TIERS)[number];

export const MAX_TAGS = 20;
export const MAX_TAG_LENGTH = 30;

export type Drink = {
  drink_uuid: string;
  drink_name: string;
  brand: string | null;
  drink_type: string | null;
  abv: number | null;
  price: number | null;
  place: string | null;
  tags: string[];
  description: string | null;
  rating: number;
  image_url: string | null;
  created_at: string;
  updated_at: string;
};

// ตัด # กับช่องว่างเกินออก
export function cleanTag(tag: string) {
  return tag.replace(/^[#\s]+/, "").replace(/\s+/g, " ").trim();
}

// ถือว่า IPA กับ ipa เป็น tag เดียวกัน
export function isSameTag(a: string, b: string) {
  return a.toLowerCase() === b.toLowerCase();
}

// 5 ดาว = S, 4 = A, 3 = B, 2 = C, 1 = D
export function getTier(rating: number): Tier {
  return TIERS[5 - rating];
}
