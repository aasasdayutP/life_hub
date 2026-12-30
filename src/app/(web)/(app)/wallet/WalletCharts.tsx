import { useState } from "react";
import {
  type EntryType,
  formatBaht,
  formatDate,
  getMonthEnd,
  sumSatang,
  type WalletCategory,
  type WalletEntry,
} from "@/lib/wallet";

// สีตามประเภทเสมอ รับ = น้ำเงิน จ่าย = ส้ม
const BAR_COLOR: Record<EntryType, string> = {
  income: "bg-indigo",
  expense: "bg-rust",
};

const MAX_CATEGORIES = 8;

// ปัดขึ้นเป็นเลขกลมๆ ให้แกนอ่านง่าย
function getAxisMax(satang: number) {
  const baht = Math.max(satang / 100, 1);
  const power = 10 ** Math.floor(Math.log10(baht));
  const step = [1, 2, 4, 5, 10].find((value) => value * power >= baht) ?? 10;

  return step * power * 100;
}

export function DailyChart({
  month,
  type,
  entries,
}: {
  month: string;
  type: EntryType;
  entries: WalletEntry[];
}) {
  const [activeDay, setActiveDay] = useState<number | null>(null);

  const dayCount = Number(getMonthEnd(month).slice(8));
  const totals = Array.from({ length: dayCount }, (_, index) =>
    sumSatang(
      entries.filter((entry) => Number(entry.entry_date.slice(8)) === index + 1)
    )
  );
  const axisMax = getAxisMax(Math.max(...totals));

  return (
    <div className="flex">
      <div
        aria-hidden="true"
        className="relative mr-2 h-52 w-14 lg:h-80 shrink-0 text-right text-xs text-muted tabular-nums"
      >
        {[1, 0.5, 0].map((ratio) => (
          <span
            key={ratio}
            className="absolute right-0 -translate-y-1/2"
            style={{ top: `${(1 - ratio) * 100}%` }}
          >
            {(axisMax * ratio) / 100 >= 10_000
              ? `${((axisMax * ratio) / 100_000).toLocaleString("en-US")}k`
              : ((axisMax * ratio) / 100).toLocaleString("en-US")}
          </span>
        ))}
      </div>

      <div className="min-w-0 flex-1">
        <div className="relative h-52 border-b lg:h-80 border-faint">
          <div className="absolute inset-x-0 top-0 border-t border-line" />
          <div className="absolute inset-x-0 top-1/2 border-t border-line" />

          <div className="absolute inset-0 flex">
            {totals.map((total, index) => {
              const day = index + 1;
              const label = `${formatDate(`${month}-${String(day).padStart(2, "0")}`, { day: "numeric", month: "short" })}: ${formatBaht(total)} บาท`;

              return (
                <button
                  key={day}
                  type="button"
                  aria-label={label}
                  onMouseEnter={() => setActiveDay(day)}
                  onMouseLeave={() => setActiveDay(null)}
                  onFocus={() => setActiveDay(day)}
                  onBlur={() => setActiveDay(null)}
                  onClick={() => setActiveDay(day)}
                  className="relative flex h-full min-w-0 flex-1 cursor-default items-end justify-center px-px outline-none hover:bg-canvas focus-visible:bg-canvas"
                >
                  {total > 0 ? (
                    <span
                      className={`block w-full max-w-4 rounded-t-[4px] ${BAR_COLOR[type]}`}
                      style={{ height: `max(2px, ${(total / axisMax) * 100}%)` }}
                    />
                  ) : null}
                  {activeDay === day ? (
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-0 z-10 bg-ink px-2 py-1 text-xs font-medium whitespace-nowrap text-white ${
                        day > dayCount / 2 ? "right-full" : "left-full"
                      }`}
                    >
                      {label}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <div aria-hidden="true" className="mt-2 flex text-xs text-muted">
          {totals.map((_, index) => (
            <span key={index} className="flex min-w-0 flex-1 justify-center">
              {index === 0 || (index + 1) % 5 === 0 ? index + 1 : null}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CategoryBars({
  type,
  entries,
  selectedUuid,
  onSelect,
}: {
  type: EntryType;
  entries: WalletEntry[];
  selectedUuid: string | null;
  onSelect: (categoryUuid: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);

  const groups = new Map<
    string,
    { category: WalletCategory; entries: WalletEntry[] }
  >();

  for (const entry of entries) {
    const group = groups.get(entry.category.category_uuid);

    if (group) group.entries.push(entry);
    else {
      groups.set(entry.category.category_uuid, {
        category: entry.category,
        entries: [entry],
      });
    }
  }

  const total = sumSatang(entries);
  const rows = [...groups.values()]
    .map((group) => ({ ...group, satang: sumSatang(group.entries) }))
    .sort((a, b) => b.satang - a.satang);

  if (rows.length === 0) {
    return <p className="text-sm text-muted">เดือนนี้ยังไม่มีรายการประเภทนี้</p>;
  }

  return (
    <div className="space-y-1">
      {rows
        .slice(0, showAll ? undefined : MAX_CATEGORIES)
        .map(({ category, satang }) => (
          <button
            key={category.category_uuid}
            type="button"
            onClick={() => onSelect(category.category_uuid)}
            aria-pressed={selectedUuid === category.category_uuid}
            className={`block w-full px-2 py-2 text-left hover:bg-canvas ${
              selectedUuid === category.category_uuid ? "bg-canvas" : ""
            }`}
          >
            <span className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium">
                {category.icon} {category.category_name}
              </span>
              <span className="shrink-0 tabular-nums">
                {formatBaht(satang)}
                <span className="ml-2 inline-block w-9 text-right text-muted">
                  {formatPercent(satang / total)}
                </span>
              </span>
            </span>
            <span
              className={`mt-1.5 block h-2 rounded-r-[4px] ${BAR_COLOR[type]}`}
              style={{ width: `max(2px, ${(satang / rows[0].satang) * 100}%)` }}
            />
          </button>
        ))}

      {rows.length > MAX_CATEGORIES ? (
        <button
          type="button"
          onClick={() => setShowAll(!showAll)}
          className="px-2 py-2 text-sm font-semibold text-forest hover:text-forest-dark"
        >
          {showAll ? "ย่อ" : `ดูทั้งหมด ${rows.length} หมวด`}
        </button>
      ) : null}
    </div>
  );
}

function formatPercent(ratio: number) {
  const percent = Math.round(ratio * 100);

  return percent === 0 ? "<1%" : `${percent}%`;
}
