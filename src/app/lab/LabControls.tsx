"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { sliderFill } from "@/lib/slider-fill";
import { useKeepOnScreen } from "@/lib/use-keep-on-screen";
import { NO_MINIMUMS, QUALITY, countFilters, type Minimums } from "./quality";
import { nearMenu } from "./hover-area";

export type CaseMode = "as-typed" | "upper" | "sentence" | "lower" | "title";

// "sample" shows which letters each style capitalizes; "As typed" shows a typing cursor instead.
const CASES: { id: CaseMode; label: string; sample?: string }[] = [
  { id: "as-typed", label: "As typed" },
  { id: "upper", label: "All caps", sample: "AA BB" },
  { id: "sentence", label: "Sentence case", sample: "Aa bb" },
  { id: "lower", label: "All lowercase", sample: "aa bb" },
  { id: "title", label: "Proper case", sample: "Aa Bb" },
];

function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const PENCIL = "M12.5 4.5l3 3L7 16l-3.75.75L4 13zM11 6l3 3";
const CHECK = "m4.5 10.5 3.5 3.5 7.5-8";
const TYPING = "M7 3.5c2 0 3 1 3 2.5 0-1.5 1-2.5 3-2.5M7 16.5c2 0 3-1 3-2.5 0 1.5 1 2.5 3 2.5M10 6v8M8 10h4";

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
      className="lab-icon lab-lock flex shrink-0 items-center justify-center rounded-lg"
      data-locked={locked}
      data-animate={touched}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d={locked ? "M8 11V7a4 4 0 0 1 8 0v4" : "M8 11V7a4 4 0 0 1 7.75-1.4"} />
      </svg>
    </button>
  );
}

interface Leading { name: string; value: number; auto: boolean; min: number; max: number; onChange: (n: number | null) => void } // null: back to automatic

const menuHeading = { fontSize: "12px", color: "var(--text-label)", marginBottom: "8px" } as const;

/** A three-dot button that opens a small panel beside it. */
function KebabMenu({ label, buttonClass = "", count = 0, children }: { label: string; buttonClass?: string; count?: number; children: (api: { close: () => void; panel: React.RefObject<HTMLDivElement | null> }) => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useKeepOnScreen(menuRef, open, undefined, true); // stays put while its slider is dragged

  useEffect(() => {
    if (!open) return;
    const onDown = (e: Event) => {
      if (wrapRef.current?.contains(e.target as Node)) return;
      // Leaving a number box saves what was typed before the menu goes away.
      const typing = document.activeElement as HTMLElement | null;
      if (typing && menuRef.current?.contains(typing)) typing.blur();
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    menuRef.current?.querySelector<HTMLElement>('input[type="checkbox"], [aria-checked="true"], input[type="range"]')?.focus({ preventScroll: true });
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // With a mouse, moving away closes the menu. The path between the button and the menu counts as still on it.
  useEffect(() => {
    if (!open) return;
    let leaving: ReturnType<typeof setTimeout> | undefined;
    let visited = false; // a menu opened from the keyboard ignores a mouse that was never on it
    const stay = () => { clearTimeout(leaving); leaving = undefined; };
    const leave = () => {
      if (!visited || leaving) return;
      leaving = setTimeout(() => {
        const typing = document.activeElement as HTMLElement | null;
        if (typing && menuRef.current?.contains(typing)) typing.blur();
        setOpen(false);
      }, 200);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !buttonRef.current || !menuRef.current) return;
      // A held button means a slider is being dragged, which may wander outside.
      if (e.buttons || nearMenu(e.clientX, e.clientY, buttonRef.current.getBoundingClientRect(), menuRef.current.getBoundingClientRect())) { visited = true; stay(); }
      else leave();
    };
    const onExit = (e: PointerEvent) => { if (e.pointerType === "mouse" && !e.buttons) leave(); };
    document.addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("pointerleave", onExit);
    return () => {
      stay();
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onExit);
    };
  }, [open]);

  const close = () => { setOpen(false); buttonRef.current?.focus({ preventScroll: true }); };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const items = Array.from(wrapRef.current!.querySelectorAll<HTMLElement>('[role="menuitemradio"]'));
      const at = items.indexOf(document.activeElement as HTMLElement);
      if (at < 0) return; // sliders keep their own arrow keys
      e.preventDefault();
      items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
    }
  };

  return (
    <div ref={wrapRef} className="shrink-0" style={{ position: "relative" }} onKeyDown={onKeyDown}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false); }}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label}
        title={label}
        className={`lab-icon flex items-center justify-center rounded-lg ${buttonClass}`}
      >
        {count > 0 && <span aria-hidden="true" className="lab-count tabular-nums">{count}</span>}
        <svg width={buttonClass ? 15 : 20} height="20" viewBox={buttonClass ? "2.5 0 15 20" : "0 0 20 20"} fill="currentColor" aria-hidden="true">
          <circle cx="4" cy="10" r="1.5" />
          <circle cx="10" cy="10" r="1.5" />
          <circle cx="16" cy="10" r="1.5" />
        </svg>
      </button>
      {open && (
        <div ref={menuRef} role="dialog" aria-label={label} className="rounded-xl shadow-lg" style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", zIndex: 50, width: "256px", background: "var(--bg-card)", border: "2px solid var(--border)", padding: "16px" }}>
          {children({ close, panel: menuRef })}
        </div>
      )}
    </div>
  );
}

/** The three-dot menu for one text: capitalization and leading. */
export function CaseMenu({ label, value, onChange, leading }: { label: string; value: CaseMode; onChange: (c: CaseMode) => void; leading: Leading }) {
  return (
    <KebabMenu label={label}>
      {({ close, panel }) => (
        <>
          <div aria-hidden="true" className="uppercase tracking-wider font-medium" style={menuHeading}>Capitalization</div>
          <div role="menu" aria-label="Capitalization">
          {CASES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="menuitemradio"
              aria-checked={c.id === value}
              onClick={() => { onChange(c.id); close(); }}
              className="lab-menu-item flex w-full items-center"
              style={{ gap: "8px", padding: "4px 0" }}
            >
              <span aria-hidden="true" className="flex shrink-0" style={{ width: "20px", color: "var(--accent)" }}>{c.id === value && <Icon d={CHECK} />}</span>
              <span className="flex-1">{c.label}</span>
              <span aria-hidden="true" className="flex shrink-0" style={{ color: "var(--text-muted)" }}>{c.sample ?? <Icon d={TYPING} />}</span>
            </button>
          ))}
          </div>
          <div style={{ borderTop: "1px solid var(--border)", marginTop: "8px", paddingTop: "16px" }}>
            <SizeControl id={`${leading.name.toLowerCase().replace(/\s+/g, "-")}`} label="Leading" name={leading.name}
              value={leading.value} min={leading.min} max={leading.max} decimals={2} onChange={leading.onChange} />
            <MenuReset label="Reset to automatic" disabled={leading.auto} panel={panel} onClick={() => leading.onChange(null)} />
          </div>
        </>
      )}
    </KebabMenu>
  );
}

/** Resetting disables its own button, so focus moves to the first slider and Escape still closes the menu. */
function MenuReset({ label, disabled, panel, onClick }: { label: string; disabled: boolean; panel: React.RefObject<HTMLDivElement | null>; onClick: () => void }) {
  return (
    <button type="button" onClick={() => { onClick(); panel.current?.querySelector<HTMLElement>('input[type="range"]')?.focus({ preventScroll: true }); }} disabled={disabled} className="lab-menu-item lab-menu-reset flex w-full items-center" style={{ padding: "4px 0", marginTop: "8px" }}>
      {label}
    </button>
  );
}

/** The page's menu: auto-resize, then the lowest pair scores that may be shown, shuffled to or listed. */
export function QualityMenu({ autoResize, onAutoResize, value, onChange, warning, loading }: {
  autoResize: boolean; onAutoResize: (on: boolean) => void;
  value: Minimums; onChange: (m: Minimums) => void; warning: string | null; loading: boolean;
}) {
  const count = countFilters(value);
  return (
    <KebabMenu label={count ? `Settings, ${count} filters on` : "Settings"} buttonClass="lab-corner" count={count}>
      {({ panel }) => (
        <>
          <label className="lab-menu-item flex items-start cursor-pointer" style={{ gap: "8px", padding: "4px 0" }}>
            <input
              type="checkbox"
              className="db-checkbox"
              checked={autoResize}
              onChange={(e) => onAutoResize(e.target.checked)}
              style={{ marginTop: "2px" }}
            />
            <span>Automatically resize pair</span>
          </label>
          <div className="flex items-center justify-between" style={{ height: "16px", marginTop: "16px", paddingTop: "16px", borderTop: "1px solid var(--border)" }}>
            <div className="uppercase tracking-wider font-medium" style={{ ...menuHeading, marginBottom: 0 }}>Minimum scores</div>
            {loading && <span aria-hidden="true" className="lab-spinner lab-spinner-small" />}
          </div>
          <div className="flex flex-col" style={{ gap: "16px", marginTop: "16px" }}>
            {QUALITY.map((q) => (
              <SizeControl key={q.key} id={`quality-${q.key}`} label={q.label} name={`Minimum ${q.label.toLowerCase()}`}
                value={value[q.key]} min={q.min} max={q.max} onChange={(n) => onChange({ ...value, [q.key]: n })} />
            ))}
          </div>
          <div role="status">{warning && <p style={{ marginTop: "16px", fontSize: "14px", lineHeight: "24px", color: "var(--text-ransom)" }}>{warning}</p>}</div>
          <MenuReset label="Reset filters" disabled={!count} panel={panel} onClick={() => onChange(NO_MINIMUMS)} />
        </>
      )}
    </KebabMenu>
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
      <label htmlFor={id} className="block uppercase text-neutral-400" style={{ fontSize: "12px", letterSpacing: "0.08em", marginBottom: "8px" }}>{label}</label>
      <div className="flex items-start" style={{ gap: "8px" }}>
      <div className="flex-1 min-w-0" style={{ position: "relative" }}>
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
      {menu}
      </div>
    </div>
  );
}

interface SizeControlProps {
  id: string; label: string; value: number; min: number; max: number; onChange: (n: number) => void;
  name?: string; // spoken name, when the visible label alone is ambiguous
  decimals?: number; unit?: string;
}

/** Slider with a box on the same line for typing an exact value. */
export function SizeControl({ id, label, value, min, max, onChange, name, decimals = 0, unit }: SizeControlProps) {
  const [draft, setDraft] = useState<string | null>(null); // what is being typed, until Enter or leaving the box
  const step = 1 / 10 ** decimals;
  const clamp = (n: number) => Math.min(max, Math.max(min, Number(n.toFixed(decimals))));
  const commit = () => {
    const n = parseFloat(draft ?? "");
    if (!Number.isNaN(n)) onChange(clamp(n));
    setDraft(null);
  };

  return (
    <div>
      <label htmlFor={id} className="block uppercase text-neutral-400" style={{ fontSize: "12px", letterSpacing: "0.08em", marginBottom: "8px" }}>{label}</label>
      <div className="flex items-center" style={{ gap: "16px" }}>
        <input id={id} type="range" aria-label={name} min={min} max={max} step={step} value={value} onChange={(e) => { setDraft(null); onChange(Number(e.target.value)); }} className="flex-1 min-w-0 cursor-pointer" style={{ ["--slider-fill" as string]: sliderFill(value, min, max) }} />
        <div className="lab-field lab-size flex shrink-0 items-center rounded-lg">
          <input
            type="text"
            inputMode={decimals ? "decimal" : "numeric"}
            aria-label={unit ? `${label} in pixels` : `${name ?? label} value`}
            value={draft ?? value.toFixed(decimals)}
            onChange={(e) => setDraft(e.target.value.replace(",", ".").replace(decimals ? /[^\d.]/g : /\D/g, "").slice(0, decimals ? 4 : 3))}
            onFocus={(e) => e.target.select()}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              else if (e.key === "Escape") { if (draft !== null) e.stopPropagation(); setDraft(null); }
              else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                e.preventDefault();
                setDraft(null);
                onChange(clamp(value + (e.key === "ArrowUp" ? step : -step)));
              }
            }}
            className="tabular-nums outline-none"
          />
          {unit && <span aria-hidden="true" style={{ color: "var(--text-muted)" }}>{unit}</span>}
        </div>
      </div>
    </div>
  );
}
