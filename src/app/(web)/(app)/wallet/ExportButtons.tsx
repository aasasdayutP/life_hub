"use client";

import { useState } from "react";
import {
  formatDate,
  formatMonth,
  getMonthEnd,
  type WalletEntry,
} from "@/lib/wallet";

export default function ExportButtons({ month }: { month: string }) {
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const year = month.slice(0, 4);
  const yearLabel = formatDate(`${year}-01-01`, { year: "numeric" });

  async function handleExport(period: "month" | "year") {
    if (isExporting) return;

    setIsExporting(true);
    setErrorMessage("");

    try {
      const isMonth = period === "month";
      const from = isMonth ? `${month}-01` : `${year}-01-01`;
      const to = isMonth ? getMonthEnd(month) : `${year}-12-31`;
      const response = await fetch(
        `/api/wallet/entries?from=${from}&to=${to}`,
        { cache: "no-store" }
      );
      const result = await response.json();

      if (!response.ok || !result.success) throw new Error(result.message);

      const entries: WalletEntry[] = result.data.entries;

      if (entries.length === 0) {
        setErrorMessage("ช่วงนี้ยังไม่มีรายการให้ export");
        return;
      }

      // สร้างไฟล์ในเครื่องผู้ใช้ และโหลดโค้ดส่วนนี้เฉพาะตอนกด
      const { createWalletWorkbook } = await import("./excel");
      const file = createWalletWorkbook({
        title: `รายรับรายจ่าย ${isMonth ? formatMonth(month) : yearLabel}`,
        period: isMonth ? month : year,
        entries,
      });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");

      link.href = url;
      link.download = `wallet-${isMonth ? month : year}.xlsx`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setErrorMessage("export ไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setIsExporting(false);
    }
  }

  const buttonClass =
    "bg-surface px-3 py-2 text-sm font-semibold text-muted hover:text-ink disabled:opacity-50";

  return (
    <>
      <button
        type="button"
        disabled={isExporting}
        onClick={() => handleExport("month")}
        className={buttonClass}
      >
        ↓ Excel เดือนนี้
      </button>
      <button
        type="button"
        disabled={isExporting}
        onClick={() => handleExport("year")}
        className={buttonClass}
      >
        ↓ Excel ทั้งปี
      </button>
      {errorMessage ? (
        <p role="alert" className="w-full text-sm font-medium text-danger">
          {errorMessage}
        </p>
      ) : null}
    </>
  );
}
