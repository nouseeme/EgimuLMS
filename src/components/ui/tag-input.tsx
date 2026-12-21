"use client";

import { useState } from "react";
import { X } from "lucide-react";

export function TagInput({
  value,
  onChange,
  placeholder = "Ketik tag lalu tekan koma (,) atau Enter...",
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");

  function commitTag(raw: string) {
    const cleaned = raw.trim().replace(/^#+/, "").replace(/,+$/, "").trim();
    if (!cleaned) return;
    if (!value.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      onChange([...value, cleaned]);
    }
    setDraft("");
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value;
    if (v.includes(",")) {
      const parts = v.split(",");
      const last = parts.pop() ?? "";
      let next = [...value];
      for (const p of parts) {
        const cleaned = p.trim().replace(/^#+/, "").trim();
        if (
          cleaned &&
          !next.some((t) => t.toLowerCase() === cleaned.toLowerCase())
        ) {
          next = [...next, cleaned];
        }
      }
      onChange(next);
      setDraft(last);
      return;
    }
    setDraft(v);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      commitTag(draft);
    } else if (e.key === "Backspace" && draft === "" && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  function removeTag(tag: string) {
    onChange(value.filter((t) => t !== tag));
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 min-h-9 w-full rounded-[var(--radius-sm)] border border-input bg-background px-2.5 py-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-colors">
      {value.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-secondary border border-border px-2 py-0.5 text-[12px] font-medium text-foreground"
        >
          #{tag}
          <button
            type="button"
            onClick={() => removeTag(tag)}
            aria-label={`Hapus tag ${tag}`}
            className="egimu-press inline-flex items-center justify-center h-5 w-5 -mr-1 rounded-[var(--radius-sm)] text-subtle-foreground hover:text-foreground hover:bg-background/70 cursor-pointer"
          >
            <X className="h-3 w-3" strokeWidth={1.8} />
          </button>
        </span>
      ))}
      <input
        type="text"
        value={draft}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onBlur={() => commitTag(draft)}
        placeholder={value.length === 0 ? placeholder : "Tambah tag..."}
        className="flex-1 min-w-[120px] bg-transparent text-[13px] text-foreground placeholder:text-subtle-foreground focus:outline-none py-0.5"
      />
    </div>
  );
}
