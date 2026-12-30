"use client";

import { FormEvent, useState } from "react";
import Modal from "@/components/Modal";
import {
  type EntryType,
  TYPE_LABEL,
  type WalletCategory,
} from "@/lib/wallet";

const INPUT_CLASS =
  "min-w-0 border border-line bg-canvas px-3 py-2 outline-none focus:bg-surface focus:ring-2 focus:ring-forest";

async function send(method: string, uuid: string | null, body?: object) {
  try {
    const response = await fetch(
      `/api/wallet/categories${uuid ? `/${uuid}` : ""}`,
      {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      }
    );
    const result = await response.json();

    return response.ok && result.success
      ? { category: result.data?.category as WalletCategory, error: "" }
      : { category: null, error: String(result.message) };
  } catch {
    return { category: null, error: "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง" };
  }
}

export default function CategoryManager({
  categories,
  onClose,
  onChanged,
  onHidden,
}: {
  categories: WalletCategory[];
  onClose: () => void;
  onChanged: (category: WalletCategory) => void;
  onHidden: (categoryUuid: string) => void;
}) {
  const [type, setType] = useState<EntryType>("expense");
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function save(uuid: string | null, body: object) {
    if (isBusy) return false;

    setIsBusy(true);
    const { category, error } = await send(uuid ? "PATCH" : "POST", uuid, body);
    setIsBusy(false);
    setErrorMessage(error);

    if (category) onChanged(category);
    return Boolean(category);
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const isAdded = await save(null, {
      entry_type: type,
      category_name: name,
      icon,
    });

    if (isAdded) {
      setName("");
      setIcon("");
    }
  }

  async function handleHide(category: WalletCategory) {
    if (
      isBusy ||
      !window.confirm(
        `ซ่อนหมวด ${category.category_name} ใช่ไหม? รายการเก่ายังอยู่ครบ`
      )
    ) {
      return;
    }

    setIsBusy(true);
    const { error } = await send("DELETE", category.category_uuid);
    setIsBusy(false);
    setErrorMessage(error);

    if (!error) onHidden(category.category_uuid);
  }

  return (
    <Modal label="จัดการหมวด" onClose={onClose}>
      <div className="space-y-5 p-6 lg:p-8">
        <div>
          <h2 className="font-display text-2xl">จัดการหมวด</h2>
          <p className="mt-2 text-sm text-muted">
            ซ่อนหมวดแล้วรายการเก่าไม่หาย เพิ่มชื่อเดิมเพื่อเอากลับมาได้
          </p>
        </div>

        <div className="grid grid-cols-2 border border-ink" role="group" aria-label="ประเภท">
          {(["expense", "income"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setType(value)}
              aria-pressed={type === value}
              className={`py-2 font-semibold ${
                type === value ? "bg-ink text-white" : "hover:bg-canvas"
              }`}
            >
              {TYPE_LABEL[value]}
            </button>
          ))}
        </div>

        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            type="text"
            value={icon}
            maxLength={16}
            onChange={(event) => setIcon(event.target.value)}
            aria-label="ไอคอนหมวดใหม่"
            placeholder="🏷️"
            className={`${INPUT_CLASS} w-14 text-center`}
          />
          <input
            type="text"
            required
            value={name}
            maxLength={50}
            onChange={(event) => setName(event.target.value)}
            aria-label="ชื่อหมวดใหม่"
            placeholder="ชื่อหมวดใหม่"
            className={`${INPUT_CLASS} flex-1`}
          />
          <button
            type="submit"
            disabled={isBusy}
            className="shrink-0 bg-forest px-4 py-2 text-sm font-bold text-white hover:bg-forest-dark disabled:opacity-60"
          >
            + เพิ่ม
          </button>
        </form>

        {errorMessage ? (
          <p
            role="alert"
            className="border border-danger/20 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
          >
            {errorMessage}
          </p>
        ) : null}

        <ul className="space-y-2">
          {categories
            .filter((category) => category.entry_type === type)
            .map((category) => (
              <CategoryRow
                key={category.category_uuid}
                category={category}
                isBusy={isBusy}
                onSave={(body) => save(category.category_uuid, body)}
                onHide={() => handleHide(category)}
              />
            ))}
        </ul>
      </div>
    </Modal>
  );
}

function CategoryRow({
  category,
  isBusy,
  onSave,
  onHide,
}: {
  category: WalletCategory;
  isBusy: boolean;
  onSave: (body: object) => void;
  onHide: () => void;
}) {
  const [name, setName] = useState(category.category_name);
  const [icon, setIcon] = useState(category.icon);
  const isChanged = name !== category.category_name || icon !== category.icon;

  return (
    <li>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (isChanged) onSave({ category_name: name, icon });
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={icon}
          maxLength={16}
          onChange={(event) => setIcon(event.target.value)}
          aria-label={`ไอคอนของ ${category.category_name}`}
          className={`${INPUT_CLASS} w-14 text-center`}
        />
        <input
          type="text"
          required
          value={name}
          maxLength={50}
          onChange={(event) => setName(event.target.value)}
          aria-label={`ชื่อของ ${category.category_name}`}
          className={`${INPUT_CLASS} flex-1`}
        />
        {isChanged ? (
          <button
            type="submit"
            disabled={isBusy}
            className="w-16 shrink-0 bg-forest text-sm font-bold text-white hover:bg-forest-dark disabled:opacity-60"
          >
            บันทึก
          </button>
        ) : (
          <button
            type="button"
            onClick={onHide}
            disabled={isBusy}
            aria-label={`ซ่อนหมวด ${category.category_name}`}
            className="w-16 shrink-0 text-sm font-semibold text-muted hover:bg-danger-soft hover:text-danger disabled:opacity-60"
          >
            ซ่อน
          </button>
        )}
      </form>
    </li>
  );
}
