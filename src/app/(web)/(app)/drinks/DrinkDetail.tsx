"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Modal from "@/components/Modal";
import type { Drink } from "@/lib/drink";
import { DrinkImage, Stars, Tags, TierBadge } from "./DrinkParts";

export default function DrinkDetail({
  drink,
  onClose,
  onEdit,
  onDeleted,
}: {
  drink: Drink;
  onClose: () => void;
  onEdit: () => void;
  onDeleted: () => void;
}) {
  const router = useRouter();

  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleDelete() {
    if (isDeleting || !window.confirm("ลบเครื่องดื่มนี้ใช่ไหม?")) return;

    setIsDeleting(true);
    setErrorMessage("");

    try {
      const response = await fetch(`/api/drinks/${drink.drink_uuid}`, {
        method: "DELETE",
      });

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        setErrorMessage(result.message || "ลบไม่สำเร็จ");
        return;
      }

      onDeleted();
    } catch {
      setErrorMessage("ลบไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setIsDeleting(false);
    }
  }

  const facts = [
    { label: "แบรนด์", value: drink.brand },
    { label: "ประเภท", value: drink.drink_type },
    {
      label: "แอลกอฮอล์",
      value: drink.abv === null ? null : `${drink.abv}%`,
    },
    {
      label: "ราคา",
      value:
        drink.price === null
          ? null
          : `${drink.price.toLocaleString("th-TH")} บาท`,
    },
    { label: "ร้าน/ที่ซื้อ", value: drink.place },
  ].filter((fact) => fact.value);

  return (
    <Modal label={drink.drink_name} onClose={onClose} closeOnBackdrop>
      <DrinkImage
        src={drink.image_url}
        className={
          drink.image_url
            ? "max-h-[60dvh] w-full object-contain"
            : "aspect-[2/1] w-full"
        }
      />

      <div className="p-6 lg:p-8">
        <div className="flex items-start gap-4">
          <TierBadge rating={drink.rating} className="h-14 w-14 text-3xl" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-3xl break-words">
              {drink.drink_name}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
              <Stars rating={drink.rating} />
              <span>{formatDate(drink.created_at)}</span>
            </div>
          </div>
        </div>

        {drink.tags.length > 0 ? (
          <div className="mt-6">
            <Tags tags={drink.tags} />
          </div>
        ) : null}

        {facts.length > 0 ? (
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-line py-5 sm:grid-cols-3">
            {facts.map((fact) => (
              <div key={fact.label} className="min-w-0">
                <dt className="text-xs text-muted">{fact.label}</dt>
                <dd className="mt-1 font-medium break-words">{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        <p className="mt-6 leading-relaxed break-words whitespace-pre-line">
          {drink.description || "ไม่มีคำอธิบาย"}
        </p>

        {errorMessage ? (
          <p
            role="alert"
            className="mt-6 border border-danger/20 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
          >
            {errorMessage}
          </p>
        ) : null}

        <div className="mt-8 flex gap-3 border-t border-line pt-6">
          <button
            type="button"
            onClick={onEdit}
            disabled={isDeleting}
            className="bg-forest px-5 py-2 text-sm font-bold text-white hover:bg-forest-dark disabled:opacity-50"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="bg-danger-soft px-5 py-2 text-sm font-bold text-danger hover:bg-danger hover:text-white disabled:opacity-50"
          >
            {isDeleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("th-TH", {
    dateStyle: "medium",
    timeZone: "Asia/Bangkok",
  }).format(new Date(value));
}
