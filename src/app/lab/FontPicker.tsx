"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Font } from "@/data/types";
import { formatClassification, getSourceLabel } from "@/lib/text";
import { useKeepOnScreen } from "@/lib/use-keep-on-screen";
import { loadFont, getFontFamily } from "@/lib/fonts";

function rank(fonts: Font[], query: string): Font[] {
  const q = query.trim().toLowerCase();
  if (!q) return fonts;
  const starts: Font[] = [];
  const wordStarts: Font[] = [];
  const contains: Font[] = [];
  for (const f of fonts) {
    const n = f.name.toLowerCase();
    if (n.startsWith(q)) starts.push(f);
    else if (n.split(/[\s-]+/).some((w) => w.startsWith(q))) wordStarts.push(f);
    else if (n.includes(q)) contains.push(f);
  }
  return [...starts, ...wordStarts, ...contains];
}

export function ShuffleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M3 6h2.5c3 0 4 8 7 8H17m0 0-2.5-2.5M17 14l-2.5 2.5M3 14h2.5c1 0 1.8-.7 2.4-1.6M12.5 6H17m0 0-2.5-2.5M17 6l-2.5 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface Props {
  label: string;
  fonts: Font[];
  value: Font | null;
  onChange: (font: Font) => void;
  action?: React.ReactNode; // button shown inside the field, on the far right
  corner?: React.ReactNode; // button at the far right of the label's line
  passes?: (font: Font) => boolean; // quality filter on the list
}

export function FontPicker({ label, fonts, value, onChange, action, corner, passes }: Props) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  useKeepOnScreen(listRef, open);

  // Worked out only while the list is open: filtering scores every font.
  const matches = useMemo(() => (open ? rank(fonts, query) : []), [open, fonts, query]);
  const results = useMemo(() => (passes ? matches.filter(passes) : matches), [matches, passes]);
  const hidden = matches.length - results.length;

  // Each name is set in its own font, applied and loaded only as its row scrolls near. Rows stay
  // watched because the loader drops old fonts on a long scroll, and they must come back on the way up.
  useEffect(() => {
    const list = listRef.current;
    if (!open || !list) return;
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const f = e.isIntersecting ? results[Number((e.target as HTMLElement).dataset.row)] : undefined;
        if (!f) continue;
        loadFont(f);
        (e.target.firstElementChild as HTMLElement).style.fontFamily = getFontFamily(f.name, f.source);
      }
    }, { root: list, rootMargin: "160px 0px" });
    list.querySelectorAll("[data-row]").forEach((row) => seen.observe(row));
    return () => seen.disconnect();
  }, [open, results]);

  useEffect(() => { setActive(0); }, [query]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector(`[data-row="${active}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const choose = (f: Font) => {
    onChange(f);
    setQuery("");
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter" && open && results[active]) { e.preventDefault(); choose(results[active]); }
    else if (e.key === "Escape") { setOpen(false); }
  };

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <div style={{ position: "relative", marginBottom: "8px" }}>
        <label htmlFor={id} className="block uppercase text-neutral-400" style={{ fontSize: "12px", letterSpacing: "0.08em" }}>
          {label}
        </label>
        {/* Centered on the label's line, and in a column with the lock inside the field below. */}
        {corner && <div style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", zIndex: 1 }}>{corner}</div>}
      </div>
      <div className="flex" style={{ position: "relative" }}>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        autoComplete="off"
        value={open ? query : ""}
        placeholder={value ? value.name : "Search fonts..."}
        onFocus={() => setOpen(true)}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onKeyDown={onKeyDown}
        className="flex-1 min-w-0 rounded-lg outline-none text-ellipsis"
        style={{ fontSize: "16px", background: "var(--bg-input)", color: "var(--text-heading)", boxShadow: "var(--shadow-input)", padding: "8px 16px", paddingRight: action ? "48px" : "16px", height: "40px" }}
      />
      {action && <div style={{ position: "absolute", top: 0, right: "4px" }}>{action}</div>}
      </div>
      {open && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          className="rounded-xl shadow-lg"
          style={{ position: "absolute", left: 0, right: 0, top: "calc(100% + 8px)", zIndex: 50, maxHeight: "320px", overflowY: "auto", background: "var(--bg-card)", border: "2px solid var(--border)", listStyle: "none", padding: "8px 0" }}
        >
          {(results.length === 0 || hidden > 0) && (
            <li role="presentation" style={{ padding: "8px 16px", fontSize: "14px", color: "var(--text-muted)" }}>
              {hidden > 0
                ? `${results.length === 0 ? "No fonts shown. " : ""}${hidden.toLocaleString("en-US")} hidden by your quality filters`
                : "No fonts match that"}
            </li>
          )}
          {results.map((f, i) => (
            <li
              key={f.id}
              role="option"
              data-row={i}
              aria-selected={value?.id === f.id}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => { e.preventDefault(); choose(f); }}
              className="flex items-center justify-between"
              style={{ gap: "16px", padding: "8px 16px", contentVisibility: "auto", containIntrinsicSize: "auto 48px", cursor: "pointer", fontSize: "16px", color: "var(--text-heading)", background: i === active ? "var(--bg-card-hover)" : "transparent", fontWeight: value?.id === f.id ? 600 : 400 }}
            >
              <span className="truncate" style={{ fontSize: "20px", lineHeight: "32px" }}>{f.name}</span>
              <span className="shrink-0" style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                {formatClassification(f.classification)} · {getSourceLabel(f.source)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
