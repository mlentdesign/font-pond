"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

export type CaseMode = "as-typed" | "upper" | "sentence" | "lower" | "title";

// "mark" is the little sample of each style shown on the menu button and rows.
const CASES: { id: CaseMode; label: string; mark: string }[] = [
  { id: "as-typed", label: "As typed", mark: "Aa" },
  { id: "upper", label: "All caps", mark: "AA" },
  { id: "sentence", label: "Sentence case", mark: "Aa." },
  { id: "lower", label: "All lowercase", mark: "aa" },
  { id: "title", label: "Proper case", mark: "Aa Bb" },
];

function Chevron({ up }: { up: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" style={{ transform: up ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>
      <path d="m5.5 8 4.5 4.5L14.5 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LockButton({ label, locked, onToggle }: { label: string; locked: boolean; onToggle: () => void }) {
  // Animate only after a click, not when the page first shows.
  const [touched, setTouched] = useState(false);
  return (
    <button
      type="button"
      onClick={() => { setTouched(true); onToggle(); }}
      aria-pressed={locked}
      aria-label={`Lock ${label}`}
      title={locked ? `Unlock ${label}` : `Lock ${label}`}
      className="lab-lock flex shrink-0 items-center justify-center rounded-lg hover:opacity-80"
      data-locked={locked}
      data-animate={touched}
    >
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path className="lab-lock-shackle" d="M7 9V6.5a3 3 0 0 1 6 0V9" />
        <rect x="4.5" y="9" width="11" height="8" rx="2" />
        <path d="M10 12.25v1.5" />
      </svg>
    </button>
  );
}

export function CaseMenu({ label, value, onChange }: { label: string; value: CaseMode; onChange: (c: CaseMode) => void }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const current = CASES.find((c) => c.id === value) ?? CASES[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: Event) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    wrapRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const close = () => { setOpen(false); buttonRef.current?.focus({ preventScroll: true }); };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Tab") setOpen(false);
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const items = Array.from(wrapRef.current!.querySelectorAll<HTMLElement>('[role="menuitemradio"]'));
      const at = items.indexOf(document.activeElement as HTMLElement);
      items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
    }
  };

  return (
    <div ref={wrapRef} style={{ position: "relative" }} onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${label}: ${current.label}`}
        title={current.label}
        className="lab-button flex items-center justify-center rounded-lg hover:opacity-80"
        style={{ minWidth: "80px", gap: "4px", padding: "0 8px" }}
      >
        <span aria-hidden="true">{current.mark}</span>
        <Chevron up={open} />
      </button>
      {open && (
        <div role="menu" aria-label={label} className="rounded-lg" style={{ position: "absolute", right: 0, top: "100%", marginTop: "8px", zIndex: 20, width: "224px", background: "var(--bg-card)", border: "1px solid var(--border)", boxShadow: "var(--shadow-input-focus)", padding: "8px 0" }}>
          {CASES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="menuitemradio"
              aria-checked={c.id === value}
              onClick={() => { onChange(c.id); close(); }}
              className="lab-menu-item flex w-full items-center justify-between"
              style={{ gap: "16px", padding: "8px 16px", fontWeight: c.id === value ? 600 : 400 }}
            >
              <span className="flex items-center" style={{ gap: "4px" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ visibility: c.id === value ? "visible" : "hidden" }}>
                  <path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {c.label}
              </span>
              <span aria-hidden="true" style={{ color: "var(--text-muted)" }}>{c.mark}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface SampleFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  expanded: boolean;
  onExpand: (open: boolean) => void;
  menu: React.ReactNode;
}

/** One line with truncation dots until expanded; then it grows to fit the text. */
export function SampleField({ id, label, value, onChange, expanded, onExpand, menu }: SampleFieldProps) {
  const boxRef = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    if (!expanded) return;
    const fit = () => {
      const el = boxRef.current;
      if (!el) return;
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [value, expanded]);

  // Opening by clicking the line should leave the cursor ready at the end.
  const wantFocus = useRef(false);
  useEffect(() => {
    const el = boxRef.current;
    if (!expanded || !el || !wantFocus.current) return;
    wantFocus.current = false;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
  }, [expanded]);

  const open = () => { wantFocus.current = true; onExpand(true); };

  return (
    <div>
      <div className="flex items-center justify-between" style={{ marginBottom: "8px", gap: "8px" }}>
        <label htmlFor={id} className="block uppercase text-neutral-400" style={{ fontSize: "12px", letterSpacing: "0.08em" }}>{label}</label>
        {menu}
      </div>
      <div className="flex items-start" style={{ gap: "8px" }}>
        <div className="flex-1 min-w-0">
          {expanded ? (
            <textarea ref={boxRef} id={id} rows={1} value={value} onChange={(e) => onChange(e.target.value)} className="lab-field w-full rounded-lg outline-none" style={{ resize: "none", overflow: "hidden", display: "block" }} />
          ) : (
            <button type="button" id={id} onClick={open} aria-label={`Edit ${label.toLowerCase()}`} className="lab-field block w-full rounded-lg text-left" style={{ cursor: "text" }}>
              <span className="block truncate">{value.replace(/\s+/g, " ") || "\u00a0"}</span>
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => (expanded ? onExpand(false) : open())}
          aria-expanded={expanded}
          aria-label={`${expanded ? "Collapse" : "Expand"} ${label.toLowerCase()}`}
          title={expanded ? "Collapse" : "Expand"}
          className="lab-button flex shrink-0 items-center justify-center rounded-lg hover:opacity-80"
          style={{ width: "40px" }}
        >
          <Chevron up={expanded} />
        </button>
      </div>
    </div>
  );
}
