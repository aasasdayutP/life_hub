import type { KeyboardEvent } from "react";
import {
  cleanTag,
  isSameTag,
  MAX_TAG_LENGTH,
  MAX_TAGS,
} from "@/lib/drink";

export default function TagInput({
  tags,
  text,
  allTags,
  onTagsChange,
  onTextChange,
}: {
  tags: string[];
  text: string;
  allTags: string[];
  onTagsChange: (tags: string[]) => void;
  onTextChange: (text: string) => void;
}) {
  const query = cleanTag(text).toLowerCase();
  const suggestions = allTags
    .filter(
      (tag) =>
        tag.toLowerCase().includes(query) &&
        !tags.some((current) => isSameTag(current, tag))
    )
    .slice(0, 8);
  const isFull = tags.length >= MAX_TAGS;

  function addTag(value: string) {
    const tag = cleanTag(value);
    onTextChange("");

    if (!tag || isFull || tags.some((current) => isSameTag(current, tag))) {
      return;
    }

    // เคยมี tag นี้แล้วให้ใช้ตัวสะกดเดิม
    onTagsChange([...tags, allTags.find((old) => isSameTag(old, tag)) ?? tag]);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTag(text);
    } else if (event.key === "Backspace" && !text) {
      onTagsChange(tags.slice(0, -1));
    }
  }

  return (
    <div>
      <label htmlFor="drink_tags" className="mb-1.5 block text-sm font-medium">
        Tags
      </label>

      <div className="flex flex-wrap items-center gap-2 border border-line bg-canvas p-2 focus-within:border-transparent focus-within:bg-surface focus-within:ring-2 focus-within:ring-forest">
        {tags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onTagsChange(tags.filter((item) => item !== tag))}
            aria-label={`เอา tag ${tag} ออก`}
            className="max-w-full truncate bg-forest px-2 py-1 text-sm font-medium text-white hover:bg-forest-dark"
          >
            #{tag} ×
          </button>
        ))}
        <input
          id="drink_tags"
          type="text"
          autoComplete="off"
          enterKeyHint="enter"
          maxLength={MAX_TAG_LENGTH}
          disabled={isFull}
          value={text}
          onChange={(event) => onTextChange(event.target.value)}
          onKeyDown={handleKeyDown}
          className="min-w-32 flex-1 bg-transparent px-2 py-1 outline-none"
          placeholder={isFull ? `ครบ ${MAX_TAGS} tag แล้ว` : "เช่น ขม หอมส้ม แล้วกด Enter"}
        />
      </div>

      {suggestions.length > 0 && !isFull ? (
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="tag ที่เคยใช้">
          {suggestions.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => addTag(tag)}
              className="max-w-full truncate border border-line px-2 py-1 text-xs font-medium text-muted hover:border-ink hover:text-ink"
            >
              + {tag}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
