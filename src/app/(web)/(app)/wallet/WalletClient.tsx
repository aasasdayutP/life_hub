"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  addMonths,
  type EntryType,
  formatBaht,
  formatDate,
  formatMonth,
  getMonthEnd,
  getToday,
  sumSatang,
  TYPE_LABEL,
  type WalletCategory,
  type WalletEntry,
} from "@/lib/wallet";
import CategoryManager from "./CategoryManager";
import EntryForm from "./EntryForm";
import ExportButtons from "./ExportButtons";
import { CategoryBars, DailyChart } from "./WalletCharts";

type Popup =
  | { type: "new" }
  | { type: "edit"; entry: WalletEntry }
  | { type: "categories" }
  | null;

const TYPES: EntryType[] = ["expense", "income"];

export default function WalletClient() {
  const router = useRouter();

  const [today] = useState(getToday);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [categories, setCategories] = useState<WalletCategory[]>([]);
  // เก็บเดือนที่ดูอยู่กับเดือนก่อนหน้าไว้เทียบกัน
  const [loaded, setLoaded] = useState<{
    month: string;
    entries: WalletEntry[];
  } | null>(null);
  const [failedMonth, setFailedMonth] = useState<string | null>(null);
  const [chartType, setChartType] = useState<EntryType>("expense");
  const [listType, setListType] = useState<EntryType | null>(null);
  const [categoryUuid, setCategoryUuid] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [popup, setPopup] = useState<Popup>(null);
  const [notice, setNotice] = useState("");

  const previousMonth = addMonths(month, -1);

  useEffect(() => {
    let cancelled = false;

    async function loadEntries() {
      try {
        const response = await fetch(
          `/api/wallet/entries?from=${addMonths(month, -1)}-01&to=${getMonthEnd(month)}`,
          { cache: "no-store" }
        );

        if (response.status === 401) {
          router.replace("/login");
          return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) throw new Error(result.message);

        if (!cancelled) {
          setLoaded({ month, entries: result.data.entries });
          setFailedMonth(null);
        }
      } catch {
        if (!cancelled) setFailedMonth(month);
      }
    }

    loadEntries();

    return () => {
      cancelled = true;
    };
  }, [month, router]);

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      try {
        const response = await fetch("/api/wallet/categories", {
          cache: "no-store",
        });
        const result = await response.json();

        if (!cancelled && response.ok && result.success) {
          setCategories(result.data.categories);
        }
      } catch {
        // ฟอร์มจะบอกเองว่าโหลดหมวดไม่ได้
      }
    }

    loadCategories();

    return () => {
      cancelled = true;
    };
  }, []);

  const allEntries = loaded?.month === month ? loaded.entries : null;
  const entries = (allEntries ?? []).filter((entry) =>
    entry.entry_date.startsWith(month)
  );

  // เดือนนี้ยังไม่จบ จึงเทียบกับเดือนก่อนถึงวันที่เดียวกัน
  const isCurrentMonth = month === today.slice(0, 7);
  const compareUntil = isCurrentMonth ? today.slice(8) : "31";
  const previousExpense = sumSatang(
    (allEntries ?? []).filter(
      (entry) =>
        entry.entry_date.startsWith(previousMonth) &&
        entry.entry_date.slice(8) <= compareUntil &&
        entry.category.entry_type === "expense"
    )
  );

  const total = {
    income: sumSatang(entries.filter(isType("income"))),
    expense: sumSatang(entries.filter(isType("expense"))),
  };
  const chartEntries = entries.filter(isType(chartType));

  const query = search.trim().toLowerCase();
  const listEntries = entries.filter(
    (entry) =>
      (!listType || entry.category.entry_type === listType) &&
      (!categoryUuid || entry.category.category_uuid === categoryUuid) &&
      (entry.note?.toLowerCase().includes(query) ||
        entry.category.category_name.toLowerCase().includes(query))
  );
  const selectedCategory = entries.find(
    (entry) => entry.category.category_uuid === categoryUuid
  )?.category;
  const isFiltered = Boolean(listType || categoryUuid || query);

  function changeMonth(value: string) {
    if (!/^\d{4}-\d{2}$/.test(value)) return;

    setMonth(value);
    setCategoryUuid(null);
    setNotice("");
  }

  function selectCategory(uuid: string) {
    setCategoryUuid((current) => (current === uuid ? null : uuid));
    setListType(null);
  }

  function handleSaved(saved: WalletEntry, keepOpen: boolean) {
    setLoaded((current) => {
      if (!current) return current;

      const isInRange =
        saved.entry_date >= `${addMonths(current.month, -1)}-01` &&
        saved.entry_date <= getMonthEnd(current.month);
      const others = current.entries.filter(
        (entry) => entry.entry_uuid !== saved.entry_uuid
      );

      return {
        ...current,
        entries: (isInRange ? [saved, ...others] : others).sort((a, b) =>
          b.entry_date.localeCompare(a.entry_date)
        ),
      };
    });
    setNotice(
      saved.entry_date.startsWith(month)
        ? ""
        : `บันทึกลงวันที่ ${formatDate(saved.entry_date)} แล้ว ซึ่งอยู่คนละเดือนกับที่ดูอยู่`
    );
    if (!keepOpen) setPopup(null);
  }

  function handleDeleted(entryUuid: string) {
    setLoaded(
      (current) =>
        current && {
          ...current,
          entries: current.entries.filter(
            (entry) => entry.entry_uuid !== entryUuid
          ),
        }
    );
    setPopup(null);
  }

  function handleCategoryChanged(category: WalletCategory) {
    setCategories((current) =>
      current.some((item) => item.category_uuid === category.category_uuid)
        ? current.map((item) =>
            item.category_uuid === category.category_uuid ? category : item
          )
        : [...current, category]
    );
    setLoaded(
      (current) =>
        current && {
          ...current,
          entries: current.entries.map((entry) =>
            entry.category.category_uuid === category.category_uuid
              ? { ...entry, category }
              : entry
          ),
        }
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] p-4 lg:p-8">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl text-ink lg:text-3xl">
              Wallet
            </h1>
            <p className="mt-2 text-muted">จดรายรับรายจ่าย ดูสรุปแต่ละเดือน</p>
          </div>

          <button
            type="button"
            onClick={() => setPopup({ type: "new" })}
            className="bg-forest px-4 py-2 font-semibold text-white transition-colors hover:bg-forest-dark"
          >
            + จดรายการ
          </button>
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-stretch border border-ink bg-surface">
            <button
              type="button"
              onClick={() => changeMonth(previousMonth)}
              aria-label="เดือนก่อนหน้า"
              className="w-11 text-xl hover:bg-canvas"
            >
              ‹
            </button>
            <label className="relative flex min-w-40 cursor-pointer items-center justify-center px-3 py-2 font-semibold focus-within:ring-2 focus-within:ring-forest hover:bg-canvas">
              {formatMonth(month)}
              <input
                type="month"
                value={month}
                onChange={(event) => changeMonth(event.target.value)}
                onClick={(event) => event.currentTarget.showPicker?.()}
                aria-label="เลือกเดือน"
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
            <button
              type="button"
              onClick={() => changeMonth(addMonths(month, 1))}
              aria-label="เดือนถัดไป"
              className="w-11 text-xl hover:bg-canvas"
            >
              ›
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPopup({ type: "categories" })}
              className="bg-surface px-3 py-2 text-sm font-semibold text-muted hover:text-ink"
            >
              จัดการหมวด
            </button>
            <ExportButtons month={month} />
          </div>
        </div>

        {notice ? (
          <p
            role="status"
            className="mb-6 bg-forest-soft px-4 py-3 text-sm font-medium"
          >
            {notice}
          </p>
        ) : null}

        {failedMonth === month && !allEntries ? (
          <p
            role="alert"
            className="border border-danger/20 bg-danger-soft p-5 text-sm font-semibold text-danger"
          >
            โหลดรายการไม่สำเร็จ
          </p>
        ) : !allEntries ? (
          <Skeleton />
        ) : (
          <>
            <div className="mb-6 grid grid-cols-2 gap-px border border-line bg-line md:grid-cols-3">
              <Stat label="รายรับ" satang={total.income} />
              <Stat
                label="รายจ่าย"
                satang={total.expense}
                detail={compare(total.expense, previousExpense, isCurrentMonth)}
              />
              <Stat
                label="คงเหลือ"
                satang={total.income - total.expense}
                className="col-span-2 md:col-span-1"
              />
            </div>

            {entries.length === 0 ? (
              <div className="border border-dashed border-line bg-surface p-10 text-center">
                <p className="text-lg font-bold text-ink">
                  เดือนนี้ยังไม่มีรายการ
                </p>
                <p className="mt-2 text-sm text-muted">
                  กด + จดรายการ เพื่อเริ่มจด
                </p>
              </div>
            ) : (
              <>
                <div className="mb-3 flex gap-1" role="group" aria-label="ประเภทในกราฟ">
                  {TYPES.map((type) => (
                    <Toggle
                      key={type}
                      label={TYPE_LABEL[type]}
                      active={chartType === type}
                      onClick={() => setChartType(type)}
                    />
                  ))}
                </div>

                <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-5">
                  <section className="border border-line bg-surface p-5 lg:col-span-3">
                    <h2 className="mb-5 font-semibold">
                      {TYPE_LABEL[chartType]}รายวัน
                    </h2>
                    <DailyChart
                      month={month}
                      type={chartType}
                      entries={chartEntries}
                    />
                  </section>

                  <section className="border border-line bg-surface p-5 lg:col-span-2">
                    <h2 className="mb-5 font-semibold">
                      {chartType === "expense" ? "จ่ายไปกับอะไร" : "ได้จากอะไร"}
                    </h2>
                    <CategoryBars
                      type={chartType}
                      entries={chartEntries}
                      selectedUuid={categoryUuid}
                      onSelect={selectCategory}
                    />
                  </section>
                </div>

                <section>
                  <h2 className="mb-3 font-display text-xl">รายการ</h2>
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    <Toggle
                      label="ทั้งหมด"
                      active={!listType}
                      onClick={() => setListType(null)}
                    />
                    {TYPES.map((type) => (
                      <Toggle
                        key={type}
                        label={TYPE_LABEL[type]}
                        active={listType === type}
                        onClick={() => {
                          setListType(type);
                          setCategoryUuid(null);
                        }}
                      />
                    ))}
                    <input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      aria-label="ค้นหารายการ"
                      placeholder="ค้นหาโน้ตหรือหมวด"
                      className="w-full border border-line bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-forest sm:w-52"
                    />
                    {selectedCategory ? (
                      <button
                        type="button"
                        onClick={() => setCategoryUuid(null)}
                        className="bg-forest px-3 py-2 text-sm font-semibold text-white hover:bg-forest-dark"
                      >
                        {selectedCategory.icon} {selectedCategory.category_name} ×
                      </button>
                    ) : null}
                  </div>

                  {listEntries.length === 0 ? (
                    <p className="border border-dashed border-line bg-surface p-8 text-center text-muted">
                      {isFiltered ? "ไม่มีรายการที่ตรงกับตัวกรอง" : "ไม่มีรายการ"}
                    </p>
                  ) : (
                    <EntryList
                      entries={listEntries}
                      today={today}
                      onOpen={(entry) => setPopup({ type: "edit", entry })}
                    />
                  )}
                </section>
              </>
            )}
          </>
        )}
      </div>

      {popup?.type === "new" || popup?.type === "edit" ? (
        <EntryForm
          entry={popup.type === "edit" ? popup.entry : null}
          categories={categories}
          recentEntries={allEntries ?? []}
          today={today}
          onClose={() => setPopup(null)}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      ) : null}

      {popup?.type === "categories" ? (
        <CategoryManager
          categories={categories}
          onClose={() => setPopup(null)}
          onChanged={handleCategoryChanged}
          onHidden={(uuid) =>
            setCategories((current) =>
              current.filter((category) => category.category_uuid !== uuid)
            )
          }
        />
      ) : null}
    </div>
  );
}

function isType(type: EntryType) {
  return (entry: WalletEntry) => entry.category.entry_type === type;
}

function compare(current: number, previous: number, isCurrentMonth: boolean) {
  if (previous === 0) return undefined;

  const percent = Math.round(((current - previous) / previous) * 100);
  const period = isCurrentMonth ? "ช่วงเดียวกันเดือนก่อน" : "เดือนก่อน";

  if (percent === 0) return `เท่ากับ${period}`;

  return `${percent > 0 ? "▲ มากกว่า" : "▼ น้อยกว่า"}${period} ${Math.abs(percent).toLocaleString("en-US")}%`;
}

function Stat({
  label,
  satang,
  detail,
  className = "",
}: {
  label: string;
  satang: number;
  detail?: string;
  className?: string;
}) {
  return (
    <div className={`min-w-0 bg-surface p-4 lg:p-6 ${className}`}>
      <p className="text-sm text-muted">{label}</p>
      <p
        className={`mt-1 text-xl font-semibold break-words lg:text-3xl ${
          satang < 0 ? "text-danger" : "text-ink"
        }`}
      >
        {formatBaht(satang)}
        <span className="ml-1 text-sm font-medium text-muted">บาท</span>
      </p>
      {detail ? <p className="mt-1 text-xs text-muted">{detail}</p> : null}
    </div>
  );
}

function Toggle({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`px-3 py-2 text-sm font-semibold ${
        active ? "bg-ink text-white" : "bg-surface text-muted hover:text-ink"
      }`}
    >
      {label}
    </button>
  );
}

function EntryList({
  entries,
  today,
  onOpen,
}: {
  entries: WalletEntry[];
  today: string;
  onOpen: (entry: WalletEntry) => void;
}) {
  const days = [...new Set(entries.map((entry) => entry.entry_date))];

  return (
    <div className="border border-line bg-surface">
      {days.map((day) => {
        const dayEntries = entries.filter((entry) => entry.entry_date === day);
        const net =
          sumSatang(dayEntries.filter(isType("income"))) -
          sumSatang(dayEntries.filter(isType("expense")));

        return (
          <section key={day}>
            <h3 className="flex justify-between gap-4 border-b border-line bg-canvas px-4 py-2 text-sm font-medium text-muted">
              <span>
                {day === today
                  ? "วันนี้"
                  : formatDate(day, {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
              </span>
              <span className="tabular-nums">{formatSigned(net)}</span>
            </h3>
            <ul>
              {dayEntries.map((entry) => (
                <li key={entry.entry_uuid} className="border-b border-line">
                  <button
                    type="button"
                    onClick={() => onOpen(entry)}
                    aria-haspopup="dialog"
                    className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-canvas"
                  >
                    <span aria-hidden="true" className="text-xl">
                      {entry.category.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {entry.note || entry.category.category_name}
                      </span>
                      {entry.note ? (
                        <span className="block truncate text-xs text-muted">
                          {entry.category.category_name}
                        </span>
                      ) : null}
                    </span>
                    <span
                      className={`font-semibold tabular-nums ${
                        entry.category.entry_type === "income"
                          ? "text-forest"
                          : "text-ink"
                      }`}
                    >
                      {formatSigned(
                        sumSatang([entry]) *
                          (entry.category.entry_type === "income" ? 1 : -1)
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function formatSigned(satang: number) {
  return `${satang > 0 ? "+" : ""}${formatBaht(satang)}`;
}

function Skeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="h-28 animate-pulse bg-line" />
      <div className="h-72 animate-pulse bg-line" />
    </div>
  );
}
