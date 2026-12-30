import { useState } from "react";
import { cleanTag } from "@/lib/drink";

const MAX_SHOWN = 12;

export default function TagFilter({
  tags,
  selected,
  onChange,
}: {
  tags: string[];
  selected: string[];
  onChange: (tags: string[]) => void;
}) {
  const [text, setText] = useState("");

  const query = cleanTag(text).toLowerCase();
  const matches = tags.filter(
    (tag) => !selected.includes(tag) && tag.toLowerCase().includes(query)
  );
  const shown = matches.slice(0, MAX_SHOWN);

  function select(tag: string) {
    onChange([...selected, tag]);
    setText("");
  }

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2" role="group" aria-label="กรองตาม tag">
      <input
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && query && matches[0]) select(matches[0]);
        }}
        aria-label="ค้นหา tag"
        placeholder="ค้นหา tag"
        className="w-full border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:ring-2 focus:ring-forest sm:w-48"
      />

      {selected.map((tag) => (
        <button
          key={tag}
          type="button"
          aria-pressed="true"
          onClick={() => onChange(selected.filter((item) => item !== tag))}
          className="max-w-full truncate bg-forest px-3 py-2 text-sm font-semibold text-white hover:bg-forest-dark"
        >
          #{tag} ×
        </button>
      ))}

      {shown.map((tag) => (
        <button
          key={tag}
          type="button"
          aria-pressed="false"
          onClick={() => select(tag)}
          className="max-w-full truncate bg-surface px-3 py-2 text-sm font-medium text-muted hover:text-ink"
        >
          #{tag}
        </button>
      ))}

      {matches.length > shown.length ? (
        <span className="text-xs text-muted">
          อีก {matches.length - shown.length} tag พิมพ์เพื่อค้นหา
        </span>
      ) : null}

      {query && matches.length === 0 ? (
        <span className="text-sm text-muted">ไม่พบ tag นี้</span>
      ) : null}
    </div>
  );
}
