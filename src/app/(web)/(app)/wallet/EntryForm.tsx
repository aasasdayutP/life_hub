"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useRef, useState } from "react";
import Modal from "@/components/Modal";
import {
  addDays,
  type EntryType,
  formatDate,
  TYPE_LABEL,
  type WalletCategory,
  type WalletEntry,
} from "@/lib/wallet";

const FIELD_CLASS =
  "w-full border border-line bg-canvas px-4 py-3 text-ink outline-none transition-all focus:border-transparent focus:bg-surface focus:ring-2 focus:ring-forest";

const TYPES: EntryType[] = ["expense", "income"];

export default function EntryForm({
  entry,
  categories,
  recentEntries,
  today,
  onClose,
  onSaved,
  onDeleted,
}: {
  entry: WalletEntry | null;
  categories: WalletCategory[];
  recentEntries: WalletEntry[];
  today: string;
  onClose: () => void;
  onSaved: (entry: WalletEntry, keepOpen: boolean) => void;
  onDeleted: (entryUuid: string) => void;
}) {
  const router = useRouter();
  const amountRef = useRef<HTMLInputElement>(null);

  const [type, setType] = useState<EntryType>(
    entry?.category.entry_type ?? "expense"
  );
  const [amount, setAmount] = useState(entry?.amount.toString() ?? "");
  const [categoryUuid, setCategoryUuid] = useState(
    entry?.category.category_uuid ?? ""
  );
  const [date, setDate] = useState(entry?.entry_date ?? today);
  const [note, setNote] = useState(entry?.note ?? "");
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  // เรียงหมวดตามที่ใช้บ่อยตอนเปิดฟอร์ม ระหว่างจดต่อกันปุ่มจะไม่ขยับ
  const [useCounts] = useState(() => {
    const counts: Record<string, number> = {};

    for (const { category } of recentEntries) {
      counts[category.category_uuid] = (counts[category.category_uuid] ?? 0) + 1;
    }

    return counts;
  });

  // หมวดเดิมของรายการนี้อาจถูกซ่อนไปแล้ว แต่ยังต้องเลือกได้
  const isHidden =
    entry &&
    !categories.some(
      (category) => category.category_uuid === entry.category.category_uuid
    );
  const choices = (isHidden ? [entry.category, ...categories] : categories)
    .filter((category) => category.entry_type === type)
    .sort(
      (a, b) =>
        (useCounts[b.category_uuid] ?? 0) - (useCounts[a.category_uuid] ?? 0)
    );

  async function send(method: string, url: string, body?: object) {
    setIsBusy(true);
    setErrorMessage("");
    setSavedMessage("");

    try {
      const response = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });

      if (response.status === 401) {
        router.replace("/login");
        return null;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        setErrorMessage(result.message || "บันทึกไม่สำเร็จ");
        return null;
      }

      return result;
    } catch {
      setErrorMessage("บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง");
      return null;
    } finally {
      setIsBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isBusy) return;

    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const keepOpen =
      submitter instanceof HTMLButtonElement && submitter.value === "again";
    // พิมพ์ 1,200 ก็ได้
    const cleanAmount = amount.replace(/[,\s]/g, "");

    if (!(Number(cleanAmount) > 0)) {
      setErrorMessage("ใส่จำนวนเงินก่อน");
      amountRef.current?.focus();
      return;
    }

    if (!choices.some((category) => category.category_uuid === categoryUuid)) {
      setErrorMessage("เลือกหมวดก่อน");
      return;
    }

    const result = await send(
      entry ? "PATCH" : "POST",
      entry
        ? `/api/wallet/entries/${entry.entry_uuid}`
        : "/api/wallet/entries",
      {
        amount: cleanAmount,
        category_uuid: categoryUuid,
        entry_date: date,
        note,
      }
    );

    if (!result) return;

    const saved: WalletEntry = result.data.entry;

    if (keepOpen) {
      setSavedMessage(
        `บันทึก ${saved.category.category_name} ${saved.amount.toLocaleString("en-US")} บาทแล้ว`
      );
      setAmount("");
      setNote("");
      setCategoryUuid("");
      amountRef.current?.focus();
    }

    onSaved(saved, keepOpen);
  }

  async function handleDelete() {
    if (!entry || isBusy || !window.confirm("ลบรายการนี้ใช่ไหม?")) return;

    const result = await send(
      "DELETE",
      `/api/wallet/entries/${entry.entry_uuid}`
    );

    if (result) onDeleted(entry.entry_uuid);
  }

  const title = entry ? "แก้ไขรายการ" : "จดรายการ";
  const quickDates = [
    { label: "วันนี้", value: today },
    { label: "เมื่อวาน", value: addDays(today, -1) },
  ];

  return (
    <Modal label={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5 p-6 lg:p-8">
        <h2 className="font-display text-2xl">{title}</h2>

        <div className="grid grid-cols-2 border border-ink" role="group" aria-label="ประเภท">
          {TYPES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setType(value)}
              aria-pressed={type === value}
              className={`py-3 font-semibold ${
                type === value ? "bg-ink text-white" : "hover:bg-canvas"
              }`}
            >
              {TYPE_LABEL[value]}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="entry_amount" className="mb-1.5 block text-sm font-medium">
            จำนวนเงิน (บาท)
          </label>
          <input
            ref={amountRef}
            id="entry_amount"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            data-autofocus
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className={`${FIELD_CLASS} text-3xl font-semibold`}
            placeholder="0"
          />
        </div>

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">หมวด</legend>
          {choices.length === 0 ? (
            <p className="text-sm text-muted">
              ยังไม่มีหมวด ลองรีเฟรชหน้า หรือเพิ่มที่ปุ่มจัดการหมวด
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {choices.map((category) => (
                <label
                  key={category.category_uuid}
                  className={`max-w-full cursor-pointer truncate border px-3 py-2 text-sm font-medium focus-within:ring-2 focus-within:ring-forest ${
                    categoryUuid === category.category_uuid
                      ? "border-forest bg-forest text-white"
                      : "border-line hover:border-ink"
                  }`}
                >
                  <input
                    type="radio"
                    name="category"
                    value={category.category_uuid}
                    checked={categoryUuid === category.category_uuid}
                    onChange={() => setCategoryUuid(category.category_uuid)}
                    className="sr-only"
                  />
                  {category.icon} {category.category_name}
                </label>
              ))}
            </div>
          )}
        </fieldset>

        <div>
          <label htmlFor="entry_date" className="mb-1.5 block text-sm font-medium">
            วันที่
            {date ? (
              <span className="ml-2 font-normal text-muted">
                {formatDate(date, { dateStyle: "full" })}
              </span>
            ) : null}
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="entry_date"
              type="date"
              required
              min="2000-01-01"
              max="2100-12-31"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className={`${FIELD_CLASS} min-w-44 flex-1`}
            />
            {quickDates.map(({ label, value }) => (
              <button
                key={value}
                type="button"
                onClick={() => setDate(value)}
                aria-pressed={date === value}
                className={`border px-4 py-2 text-sm font-semibold ${
                  date === value ? "border-ink" : "border-line text-muted hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="entry_note" className="mb-1.5 block text-sm font-medium">
            โน้ต <span className="font-normal text-muted">(ไม่ใส่ก็ได้)</span>
          </label>
          <input
            id="entry_note"
            type="text"
            maxLength={255}
            autoComplete="off"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className={FIELD_CLASS}
            placeholder="เช่น ข้าวมันไก่"
          />
        </div>

        {errorMessage ? (
          <p
            role="alert"
            className="border border-danger/20 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
          >
            {errorMessage}
          </p>
        ) : null}
        {savedMessage ? (
          <p role="status" className="bg-forest-soft px-4 py-3 text-sm font-medium">
            {savedMessage}
          </p>
        ) : null}

        <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-5">
          {entry ? (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isBusy}
              className="mr-auto bg-danger-soft px-5 py-3 text-sm font-bold text-danger hover:bg-danger hover:text-white disabled:opacity-50"
            >
              ลบ
            </button>
          ) : null}
          {/* ปุ่มแรกคือปุ่มที่ Enter กดให้ */}
          <button
            type="submit"
            disabled={isBusy}
            className="order-last bg-forest px-8 py-3 text-sm font-bold text-white hover:bg-forest-dark disabled:opacity-60"
          >
            {isBusy ? "กำลังบันทึก..." : "บันทึก"}
          </button>
          {entry ? null : (
            <button
              type="submit"
              value="again"
              disabled={isBusy}
              className="border border-ink px-5 py-3 text-sm font-bold hover:bg-canvas disabled:opacity-60"
            >
              บันทึกแล้วจดต่อ
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
}
