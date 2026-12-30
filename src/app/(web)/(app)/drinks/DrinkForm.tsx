"use client";

import { useRouter } from "next/navigation";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import Modal from "@/components/Modal";
import { cleanTag, type Drink } from "@/lib/drink";
import { DrinkImage, StarIcon, TierBadge } from "./DrinkParts";
import { resizeImage } from "./resize-image";
import TagInput from "./TagInput";

const FIELD_CLASS =
  "w-full border border-line bg-canvas px-4 py-3 text-ink outline-none transition-all focus:border-transparent focus:bg-surface focus:ring-2 focus:ring-forest";

export default function DrinkForm({
  drink,
  allTags,
  onClose,
  onSaved,
}: {
  drink: Drink | null;
  allTags: string[];
  onClose: () => void;
  onSaved: (drink: Drink) => void;
}) {
  const router = useRouter();

  const [name, setName] = useState(drink?.drink_name ?? "");
  const [brand, setBrand] = useState(drink?.brand ?? "");
  const [drinkType, setDrinkType] = useState(drink?.drink_type ?? "");
  const [abv, setAbv] = useState(drink?.abv?.toString() ?? "");
  const [price, setPrice] = useState(drink?.price?.toString() ?? "");
  const [place, setPlace] = useState(drink?.place ?? "");
  const [tags, setTags] = useState(drink?.tags ?? []);
  const [tagText, setTagText] = useState("");
  const [description, setDescription] = useState(drink?.description ?? "");
  const [rating, setRating] = useState(drink?.rating ?? 0);
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const shownImage =
    previewUrl ?? (removeImage ? null : (drink?.image_url ?? null));

  async function handleImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    setErrorMessage("");
    setIsResizing(true);

    try {
      const resized = await resizeImage(file);
      setImage(resized);
      setPreviewUrl(URL.createObjectURL(resized));
      setRemoveImage(false);
    } catch {
      setErrorMessage("เปิดรูปนี้ไม่ได้ ลองใช้ไฟล์ JPG, PNG หรือ WebP");
    } finally {
      setIsResizing(false);
    }
  }

  function handleRemoveImage() {
    setImage(null);
    setPreviewUrl(null);
    setRemoveImage(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving || isResizing) return;

    if (!name.trim()) {
      setErrorMessage("กรอกชื่อเครื่องดื่มก่อน");
      return;
    }

    if (!rating) {
      setErrorMessage("ให้คะแนน 1-5 ดาวก่อน");
      return;
    }

    setErrorMessage("");
    setIsSaving(true);

    try {
      const form = new FormData();
      form.set("drink_name", name);
      form.set("brand", brand);
      form.set("drink_type", drinkType);
      form.set("abv", abv);
      form.set("price", price);
      form.set("place", place);
      // tag ที่พิมพ์ค้างไว้แต่ยังไม่กด Enter ก็นับด้วย
      form.set(
        "tags",
        JSON.stringify(cleanTag(tagText) ? [...tags, tagText] : tags)
      );
      form.set("description", description);
      form.set("rating", String(rating));
      if (image) form.set("image", image);
      if (removeImage) form.set("remove_image", "true");

      const response = await fetch(
        drink ? `/api/drinks/${drink.drink_uuid}` : "/api/drinks",
        { method: drink ? "PATCH" : "POST", body: form }
      );

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        setErrorMessage(result.message || "บันทึกไม่สำเร็จ");
        return;
      }

      onSaved(result.data.drink);
    } catch {
      setErrorMessage("บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setIsSaving(false);
    }
  }

  const title = drink ? "Edit Drink" : "New Drink";

  return (
    <Modal label={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-6 p-6 lg:p-8">
        <h2 className="font-display text-2xl">{title}</h2>

        <div>
          <DrinkImage
            src={shownImage}
            className="aspect-[4/3] w-full object-cover"
          />

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="cursor-pointer border border-ink px-4 py-2 text-sm font-bold focus-within:ring-2 focus-within:ring-forest hover:bg-canvas">
              {isResizing
                ? "Loading..."
                : shownImage
                  ? "Change photo"
                  : "+ Add photo"}
              <input
                type="file"
                accept="image/*"
                onChange={handleImage}
                disabled={isResizing || isSaving}
                className="sr-only"
              />
            </label>

            {shownImage ? (
              <button
                type="button"
                onClick={handleRemoveImage}
                className="px-2 py-2 text-sm font-semibold text-danger hover:underline"
              >
                Remove photo
              </button>
            ) : null}
          </div>
        </div>

        <div>
          <label
            htmlFor="drink_name"
            className="mb-1.5 block text-sm font-medium"
          >
            Name
          </label>
          <input
            id="drink_name"
            type="text"
            required
            maxLength={255}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={FIELD_CLASS}
            placeholder="ชื่อเครื่องดื่ม"
          />
        </div>

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Rating</legend>
          <div className="flex h-12 items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <label
                key={star}
                className="h-10 w-10 cursor-pointer p-1 focus-within:ring-2 focus-within:ring-forest"
              >
                <input
                  type="radio"
                  name="rating"
                  value={star}
                  checked={rating === star}
                  onChange={() => setRating(star)}
                  aria-label={`${star} ดาว`}
                  className="sr-only"
                />
                <StarIcon filled={star <= rating} />
              </label>
            ))}
            {rating ? (
              <TierBadge rating={rating} className="ml-3 h-10 w-10 text-xl" />
            ) : null}
          </div>
        </fieldset>

        <TagInput
          tags={tags}
          text={tagText}
          allTags={allTags}
          onTagsChange={setTags}
          onTextChange={setTagText}
        />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="drink_brand" className="mb-1.5 block text-sm font-medium">
              Brand
            </label>
            <input
              id="drink_brand"
              type="text"
              maxLength={100}
              value={brand}
              onChange={(event) => setBrand(event.target.value)}
              className={FIELD_CLASS}
              placeholder="แบรนด์"
            />
          </div>
          <div>
            <label htmlFor="drink_type" className="mb-1.5 block text-sm font-medium">
              Type
            </label>
            <input
              id="drink_type"
              type="text"
              maxLength={100}
              value={drinkType}
              onChange={(event) => setDrinkType(event.target.value)}
              className={FIELD_CLASS}
              placeholder="เช่น Lager, IPA, ไวน์"
            />
          </div>
          <div>
            <label htmlFor="drink_abv" className="mb-1.5 block text-sm font-medium">
              ABV (%)
            </label>
            <input
              id="drink_abv"
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step="any"
              value={abv}
              onChange={(event) => setAbv(event.target.value)}
              className={FIELD_CLASS}
              placeholder="เช่น 5.0"
            />
          </div>
          <div>
            <label htmlFor="drink_price" className="mb-1.5 block text-sm font-medium">
              Price (บาท)
            </label>
            <input
              id="drink_price"
              type="number"
              inputMode="decimal"
              min={0}
              max={99999999}
              step="any"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              className={FIELD_CLASS}
              placeholder="เช่น 120"
            />
          </div>
        </div>

        <div>
          <label htmlFor="drink_place" className="mb-1.5 block text-sm font-medium">
            Place
          </label>
          <input
            id="drink_place"
            type="text"
            maxLength={255}
            value={place}
            onChange={(event) => setPlace(event.target.value)}
            className={FIELD_CLASS}
            placeholder="ร้านหรือที่ซื้อ"
          />
        </div>

        <div>
          <label
            htmlFor="drink_description"
            className="mb-1.5 block text-sm font-medium"
          >
            Detail
          </label>
          <textarea
            id="drink_description"
            rows={5}
            maxLength={5000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className={`${FIELD_CLASS} resize-none`}
            placeholder="รายละเอียดเพิ่มเติม"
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

        <div className="flex justify-end gap-3 border-t border-line pt-6">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-3 text-sm font-semibold text-muted hover:bg-canvas"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving || isResizing}
            className="bg-forest px-8 py-3 text-sm font-bold text-white hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
