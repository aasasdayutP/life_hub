"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  type Drink,
  getTier,
  isSameTag,
  type Tier,
  TIERS,
} from "@/lib/drink";
import DrinkDetail from "./DrinkDetail";
import DrinkForm from "./DrinkForm";
import { DrinkImage, Stars, Tags, TIER_COLOR, TierBadge } from "./DrinkParts";
import TagFilter from "./TagFilter";

type View = "cards" | "tiers";
type Popup =
  | { type: "new" }
  | { type: "detail" | "edit"; drink: Drink }
  | null;

export default function DrinksClient() {
  const router = useRouter();

  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [view, setView] = useState<View>("cards");
  const [tierFilter, setTierFilter] = useState<Tier | null>(null);
  const [tagFilter, setTagFilter] = useState<string[]>([]);
  const [popup, setPopup] = useState<Popup>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDrinks() {
      try {
        const response = await fetch("/api/drinks", { cache: "no-store" });

        if (response.status === 401) {
          router.replace("/login");
          return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message);
        }

        if (!cancelled) setDrinks(result.data.drinks);
      } catch {
        if (!cancelled) setErrorMessage("โหลดเครื่องดื่มไม่สำเร็จ");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadDrinks();

    return () => {
      cancelled = true;
    };
  }, [router]);

  function handleSaved(saved: Drink) {
    setDrinks((current) =>
      current.some((drink) => drink.drink_uuid === saved.drink_uuid)
        ? current.map((drink) =>
            drink.drink_uuid === saved.drink_uuid ? saved : drink
          )
        : [saved, ...current]
    );
    setPopup(null);
  }

  function handleDeleted(drinkUuid: string) {
    setDrinks((current) =>
      current.filter((drink) => drink.drink_uuid !== drinkUuid)
    );
    setPopup(null);
  }

  const allTags = getAllTags(drinks);
  // tag ที่ไม่มีการ์ดใช้แล้วไม่ต้องกรอง
  const selectedTags = tagFilter.filter((tag) => allTags.includes(tag));
  // เลือกหลาย tag = ต้องมีครบทุก tag
  const taggedDrinks = drinks.filter((drink) =>
    selectedTags.every((selected) =>
      drink.tags.some((tag) => isSameTag(tag, selected))
    )
  );

  const byTier = (tier: Tier) =>
    taggedDrinks.filter((drink) => getTier(drink.rating) === tier);
  const visibleDrinks = tierFilter ? byTier(tierFilter) : taggedDrinks;
  const visibleTiers = tierFilter ? [tierFilter] : TIERS;

  return (
    <div className="mx-auto w-full max-w-[1400px] p-4 lg:p-8">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl text-ink lg:text-3xl">
              Drink Log
            </h1>
            <p className="mt-2 text-muted">
              จดเครื่องดื่มที่เคยลอง ให้ดาว แล้วจัด tier
            </p>
          </div>

          <button
            type="button"
            onClick={() => setPopup({ type: "new" })}
            className="shrink-0 bg-forest px-4 py-2 font-semibold text-white transition-colors hover:bg-forest-dark"
          >
            + New Drink
          </button>
        </div>

        {errorMessage ? (
          <p
            role="alert"
            className="mb-6 border border-danger/20 bg-danger-soft p-5 text-sm font-semibold text-danger"
          >
            {errorMessage}
          </p>
        ) : isLoading ? (
          <CardsSkeleton />
        ) : drinks.length === 0 ? (
          <div className="border border-dashed border-line bg-surface p-10 text-center">
            <p className="text-lg font-bold text-ink">ยังไม่มีเครื่องดื่ม</p>
            <p className="mt-2 text-sm text-muted">กด + New Drink เพื่อเพิ่มแก้วแรก</p>
          </div>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="flex border border-ink" role="group" aria-label="มุมมอง">
                <ViewButton
                  label="Cards"
                  active={view === "cards"}
                  onClick={() => setView("cards")}
                />
                <ViewButton
                  label="Tier list"
                  active={view === "tiers"}
                  onClick={() => setView("tiers")}
                />
              </div>

              <div className="flex flex-wrap gap-1" role="group" aria-label="กรองตาม tier">
                <FilterButton
                  label="All"
                  count={taggedDrinks.length}
                  active={tierFilter === null}
                  activeClass="bg-ink text-white"
                  onClick={() => setTierFilter(null)}
                />
                {TIERS.map((tier) => (
                  <FilterButton
                    key={tier}
                    label={tier}
                    count={byTier(tier).length}
                    active={tierFilter === tier}
                    activeClass={TIER_COLOR[tier]}
                    onClick={() => setTierFilter(tier)}
                  />
                ))}
              </div>
            </div>

            {allTags.length > 0 ? (
              <TagFilter
                tags={allTags}
                selected={selectedTags}
                onChange={setTagFilter}
              />
            ) : null}

            {view === "tiers" ? (
              <div className="border border-line bg-surface">
                {visibleTiers.map((tier) => (
                  <TierRow
                    key={tier}
                    tier={tier}
                    drinks={byTier(tier)}
                    onOpen={(drink) => setPopup({ type: "detail", drink })}
                  />
                ))}
              </div>
            ) : visibleDrinks.length === 0 ? (
              <p className="border border-dashed border-line bg-surface p-10 text-center text-muted">
                {selectedTags.length > 0
                  ? "ไม่มีเครื่องดื่มที่ตรงกับตัวกรอง"
                  : `ยังไม่มีเครื่องดื่มใน tier ${tierFilter}`}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {visibleDrinks.map((drink) => (
                  <DrinkCard
                    key={drink.drink_uuid}
                    drink={drink}
                    onOpen={() => setPopup({ type: "detail", drink })}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {popup?.type === "detail" ? (
        <DrinkDetail
          drink={popup.drink}
          onClose={() => setPopup(null)}
          onEdit={() => setPopup({ type: "edit", drink: popup.drink })}
          onDeleted={() => handleDeleted(popup.drink.drink_uuid)}
        />
      ) : null}

      {popup?.type === "new" || popup?.type === "edit" ? (
        <DrinkForm
          drink={popup.type === "edit" ? popup.drink : null}
          allTags={allTags}
          onClose={() => setPopup(null)}
          onSaved={handleSaved}
        />
      ) : null}
    </div>
  );
}

// tag ที่ใช้บ่อยขึ้นก่อน
function getAllTags(drinks: Drink[]) {
  const counts = new Map<string, { tag: string; count: number }>();

  for (const tag of drinks.flatMap((drink) => drink.tags)) {
    const key = tag.toLowerCase();
    const current = counts.get(key);

    if (current) current.count += 1;
    else counts.set(key, { tag, count: 1 });
  }

  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, "th"))
    .map(({ tag }) => tag);
}

function DrinkCard({ drink, onOpen }: { drink: Drink; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      className="group flex flex-col border border-line bg-surface text-left transition-colors hover:border-ink"
    >
      <span className="relative block w-full overflow-hidden">
        <DrinkImage
          src={drink.image_url}
          className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <TierBadge
          rating={drink.rating}
          className="absolute left-0 top-0 h-12 w-12 text-2xl"
        />
      </span>

      <span className="flex w-full flex-1 flex-col p-5">
        <Stars rating={drink.rating} />
        <span className="mt-3 line-clamp-2 font-display text-xl break-words text-ink">
          {drink.drink_name}
        </span>
        {drink.brand || drink.drink_type ? (
          <span className="mt-1 truncate text-sm font-medium text-ink">
            {[drink.brand, drink.drink_type].filter(Boolean).join(" · ")}
          </span>
        ) : null}
        <span className="mt-2 line-clamp-3 text-sm leading-relaxed break-words text-muted">
          {drink.description || "ไม่มีคำอธิบาย"}
        </span>
        {drink.tags.length > 0 ? (
          <span className="mt-auto pt-4">
            <Tags tags={drink.tags.slice(0, 4)} />
          </span>
        ) : null}
      </span>
    </button>
  );
}

function TierRow({
  tier,
  drinks,
  onOpen,
}: {
  tier: Tier;
  drinks: Drink[];
  onOpen: (drink: Drink) => void;
}) {
  return (
    <section
      aria-label={`Tier ${tier}`}
      className="flex min-h-32 border-b border-line last:border-b-0"
    >
      <h2
        className={`flex w-16 shrink-0 items-center justify-center font-display text-4xl lg:w-24 ${TIER_COLOR[tier]}`}
      >
        {tier}
      </h2>

      <div className="flex min-w-0 flex-1 flex-wrap content-start gap-3 p-3">
        {drinks.map((drink) => (
          <button
            key={drink.drink_uuid}
            type="button"
            onClick={() => onOpen(drink)}
            aria-haspopup="dialog"
            className="w-24 text-left hover:text-forest lg:w-28"
          >
            <DrinkImage
              src={drink.image_url}
              className="aspect-square w-full object-cover"
            />
            <span className="mt-1 block truncate text-xs font-medium">
              {drink.drink_name}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function ViewButton({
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
      className={`px-4 py-2 text-sm font-semibold ${
        active ? "bg-ink text-white" : "bg-surface text-ink hover:bg-canvas"
      }`}
    >
      {label}
    </button>
  );
}

function FilterButton({
  label,
  count,
  active,
  activeClass,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  activeClass: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex items-baseline gap-1.5 px-3 py-2 text-sm font-semibold ${
        active ? activeClass : "bg-surface text-muted hover:text-ink"
      }`}
    >
      {label}
      <span className="text-xs font-medium">{count}</span>
    </button>
  );
}

function CardsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2].map((index) => (
        <div key={index} className="border border-line bg-surface">
          <div className="aspect-[4/3] animate-pulse bg-line" />
          <div className="space-y-3 p-5">
            <div className="h-5 w-2/3 animate-pulse bg-line" />
            <div className="h-4 w-full animate-pulse bg-canvas" />
          </div>
        </div>
      ))}
    </div>
  );
}
