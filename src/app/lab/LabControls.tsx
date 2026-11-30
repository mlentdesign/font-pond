"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { sliderFill } from "@/lib/slider-fill";

export type CaseMode = "as-typed" | "upper" | "sentence" | "lower" | "title";

// "mark" is the little sample of each style shown on the menu button and rows.
const CASES: { id: CaseMode; label: string; mark: string }[] = [
  { id: "as-typed", label: "As typed", mark: "Aa" },
  { id: "upper", label: "All caps", mark: "AA" },
  { id: "sentence", label: "Sentence case", mark: "Aa." },
  { id: "lower", label: "All lowercase", mark: "aa" },
  { id: "title", label: "Proper case", mark: "Aa Bb" },
];

function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const MENU_LINES = "M4 6h12M4 10h12M4 14h12";
const PENCIL = "M12.5 4.5l3 3L7 16l-3.75.75L4 13zM11 6l3 3";
const CHECK = "m4.5 10.5 3.5 3.5 7.5-8";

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
      className="outline-btn lab-lock flex shrink-0 items-center justify-center rounded-lg"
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
        className="outline-btn lab-button flex items-center justify-center rounded-lg"
        style={{ minWidth: "88px", gap: "8px", padding: "0 12px" }}
      >
        <span aria-hidden="true">{current.mark}</span>
        <Icon d={MENU_LINES} />
      </button>
      {open && (
        <div role="menu" aria-label={label} className="rounded-lg" style={{ position: "absolute", right: 0, top: "100%", marginTop: "8px", zIndex: 20, width: "224px", background: "var(--bg-card)", border: "2px solid var(--border)", boxShadow: "var(--shadow-input-focus)", padding: "8px 0" }}>
          <div aria-hidden="true" className="uppercase" style={{ padding: "0 16px 8px", marginBottom: "8px", borderBottom: "1px solid var(--border)", fontSize: "12px", letterSpacing: "0.08em", color: "var(--text-muted)" }}>Text style</div>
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
  const name = label.toLowerCase();

  return (
    <div>
      <div className="flex items-center justify-between" style={{ marginBottom: "8px", gap: "8px" }}>
        <label htmlFor={id} className="block uppercase text-neutral-400" style={{ fontSize: "12px", letterSpacing: "0.08em" }}>{label}</label>
        {menu}
      </div>
      <div style={{ position: "relative" }}>
        {expanded ? (
          <textarea ref={boxRef} id={id} rows={1} value={value} onChange={(e) => onChange(e.target.value)} className="lab-field w-full rounded-lg outline-none" style={{ resize: "none", overflow: "hidden", display: "block", paddingRight: "48px" }} />
        ) : (
          // Clicking the line is a mouse shortcut; the pencil is the keyboard control.
          <div id={id} onClick={open} className="lab-field w-full rounded-lg" style={{ cursor: "text", paddingRight: "48px" }}>
            <span className="block truncate">{value.replace(/\s+/g, " ") || "\u00a0"}</span>
          </div>
        )}
        <button
          type="button"
          onClick={() => (expanded ? onExpand(false) : open())}
          aria-expanded={expanded}
          aria-label={expanded ? `Done editing ${name}` : `Edit ${name}`}
          title={expanded ? "Done" : "Edit"}
          className="lab-edit flex items-center justify-center rounded-lg"
        >
          <Icon d={expanded ? CHECK : PENCIL} />
        </button>
      </div>
    </div>
  );
}

interface SizeControlProps { id: string; label: string; value: number; min: number; max: number; onChange: (n: number) => void }

/** Slider with a box on the same line for typing an exact size. */
export function SizeControl({ id, label, value, min, max, onChange }: SizeControlProps) {
  const [draft, setDraft] = useState<string | null>(null); // what is being typed, until Enter or leaving the box
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const commit = () => {
    const n = parseInt(draft ?? "", 10);
    if (!Number.isNaN(n)) onChange(clamp(n));
    setDraft(null);
  };

  return (
    <div>
      <label htmlFor={id} className="block uppercase text-neutral-400" style={{ fontSize: "12px", letterSpacing: "0.08em", marginBottom: "8px" }}>{label}</label>
      <div className="flex items-center" style={{ gap: "16px" }}>
        <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => { setDraft(null); onChange(Number(e.target.value)); }} className="flex-1 min-w-0 cursor-pointer" style={{ ["--slider-fill" as string]: sliderFill(value, min, max) }} />
        <div className="lab-field lab-size flex shrink-0 items-center rounded-lg">
          <input
            type="text"
            inputMode="numeric"
            aria-label={`${label} in pixels`}
            value={draft ?? String(value)}
            onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 3))}
            onFocus={(e) => e.target.select()}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              else if (e.key === "Escape") setDraft(null);
              else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                e.preventDefault();
                setDraft(null);
                onChange(clamp(value + (e.key === "ArrowUp" ? 1 : -1)));
              }
            }}
            className="tabular-nums outline-none"
          />
          <span aria-hidden="true" style={{ color: "var(--text-muted)" }}>px</span>
        </div>
      </div>
    </div>
  );
}
