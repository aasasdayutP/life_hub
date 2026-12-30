import type { ReactNode } from "react";

// ลายกราฟิกของธีม ใช้สีจาก text-* ของตัวที่ครอบอยู่
const MOTIFS = {
  hub: (
    <>
      <g transform="rotate(-18 32 32)" fill="currentColor" stroke="none">
        <path d="M16.5 27.5a16 16 0 0 1 31 0Z" />
        <path d="M16.5 36.5a16 16 0 0 0 31 0Z" />
        <path d="M2 32q30-4 60 0q-30 4-60 0Z" />
      </g>
      <path
        d="M53 4q1 7 7 8q-6 1-7 8q-1-7-7-8q6-1 7-8Z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  tasks: (
    <>
      <path d="M54 30v24H10V10h32" />
      <path d="m20 30 11 12 23-30" />
    </>
  ),
  drink: (
    <>
      <path d="m14 10 5 44h26l5-44Z" />
      <path d="M17 32h30l-2 22H19Z" fill="currentColor" />
    </>
  ),
  habits: (
    <>
      <path d="M32 57V28" />
      <path d="M32 38C32 24 22 18 9 18c0 14 10 20 23 20Z" fill="currentColor" />
      <path d="M32 28C32 14 42 7 55 7c0 14-10 21-23 21Z" fill="currentColor" />
    </>
  ),
  wallet: (
    <>
      <path d="M8 18h48v36H8Zm0 0 36-10v10" />
      <path d="M38 30h18v12H38Z" fill="currentColor" />
    </>
  ),
  search: (
    <>
      <circle cx="28" cy="28" r="18" />
      <path d="m41 41 15 15" />
    </>
  ),
  bell: (
    <>
      <path d="M14 46V28a18 18 0 0 1 36 0v18l6 4H8Z" />
      <path d="M26 57h12" />
    </>
  ),
  user: (
    <>
      <circle cx="32" cy="20" r="12" />
      <path d="M8 56a24 18 0 0 1 48 0Z" />
    </>
  ),
  clock: (
    <>
      <circle cx="32" cy="32" r="24" />
      <path d="M32 16v16l11 8" />
    </>
  ),
  calendar: (
    <>
      <path d="M8 14h48v42H8ZM8 28h48M20 6v14M44 6v14" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type MotifName = keyof typeof MOTIFS;

export default function Motif({
  name,
  className = "h-5 w-5",
  strokeWidth = 4,
}: {
  name: MotifName;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {MOTIFS[name]}
    </svg>
  );
}
