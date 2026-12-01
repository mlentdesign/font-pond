"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DetailPageHeader } from "@/components/DetailPageHeader";
import { SectionCard } from "@/components/SectionCard";
import { fonts, getFont } from "@/data/fonts";
import type { Font } from "@/data/types";
import { loadFont, pinFonts, ensureFontsRendered, getFontFamily } from "@/lib/fonts";
import { DEFAULT_HEADLINE, DEFAULT_BODY, DEFAULT_HEADER_SIZE, DEFAULT_BODY_SIZE } from "@/lib/store";
import { FontPicker, ShuffleIcon } from "./FontPicker";
import { CaseMenu, LockButton, SampleField, SizeControl, type CaseMode } from "./LabControls";
import { useKeepOnScreen } from "@/lib/use-keep-on-screen";
import { HEADER_RANGE, BODY_RANGE, HEADER_LEADING, BODY_LEADING, isSideBySide, useFitSizes } from "./use-fit-sizes";

function applyCase(text: string, mode: CaseMode): string {
  switch (mode) {
    case "upper": return text.toUpperCase();
    case "lower": return text.toLowerCase();
    case "sentence": return text.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (_, p, c) => p + c.toUpperCase());
    case "title": return text.toLowerCase().replace(/(^|[\s\-(“"])(\p{L})/gu, (_, p, c) => p + c.toUpperCase());
    default: return text;
  }
}

const STORE_KEY = "font-lab-v1";
interface Saved {
  headerId: string; bodyId: string;
  headline: string; body: string;
  headerCase: CaseMode; bodyCase: CaseMode;
  headerSize: number; bodySize: number;
  headerAuto: boolean; bodyAuto: boolean;
  headerLeading: number; bodyLeading: number;
  headerLeadingAuto: boolean; bodyLeadingAuto: boolean;
  headerLocked: boolean; bodyLocked: boolean;
}

const DEFAULT_HEADER_ID = "playfair-display";
const DEFAULT_BODY_ID = "inter";

const fieldLabel = { fontSize: "12px", letterSpacing: "0.08em", marginBottom: "8px" } as const;
const LOCKED_MESSAGE = "Unlock the header or the body font to see a shuffle happen";

export default function LabClient() {
  const sorted = useMemo(() => [...fonts].sort((a, b) => a.name.localeCompare(b.name)), []);
  const [header, setHeader] = useState<Font | null>(null);
  const [bodyFont, setBodyFont] = useState<Font | null>(null);
  const [headline, setHeadline] = useState(DEFAULT_HEADLINE);
  const [bodyText, setBodyText] = useState(DEFAULT_BODY);
  const [headerCase, setHeaderCase] = useState<CaseMode>("as-typed");
  const [bodyCase, setBodyCase] = useState<CaseMode>("as-typed");
  const [headerSize, setHeaderSize] = useState(DEFAULT_HEADER_SIZE);
  const [bodySize, setBodySize] = useState(DEFAULT_BODY_SIZE);
  const [ready, setReady] = useState(false);
  // An "auto" size is chosen by the page. Side by side, a typed or dragged size holds until the next font change.
  const [headerAuto, setHeaderAuto] = useState(true);
  const [bodyAuto, setBodyAuto] = useState(true);
  // Leading chosen in a text menu holds until it is reset.
  const [headerLeading, setHeaderLeading] = useState(HEADER_LEADING.auto);
  const [bodyLeading, setBodyLeading] = useState(BODY_LEADING.auto);
  const [headerLeadingAuto, setHeaderLeadingAuto] = useState(true);
  const [bodyLeadingAuto, setBodyLeadingAuto] = useState(true);
  const [headerLocked, setHeaderLocked] = useState(false);
  const [bodyLocked, setBodyLocked] = useState(false);
  const [expanded, setExpanded] = useState<"header" | "body" | null>(null); // one text box open at a time
  const [notice, setNotice] = useState(false);
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(noticeTimer.current), []);
  const noticeRef = useRef<HTMLDivElement>(null);
  useKeepOnScreen(noticeRef, notice);

  // Restore the last session (localStorage only, never the URL).
  useEffect(() => {
    let s: Partial<Saved> = {};
    try { s = JSON.parse(localStorage.getItem(STORE_KEY) || "{}"); } catch { /* ignore */ }
    setHeader(getFont(s.headerId || DEFAULT_HEADER_ID) ?? sorted[0]);
    setBodyFont(getFont(s.bodyId || DEFAULT_BODY_ID) ?? sorted[1]);
    if (typeof s.headline === "string") setHeadline(s.headline);
    if (typeof s.body === "string") setBodyText(s.body);
    if (s.headerCase) setHeaderCase(s.headerCase);
    if (s.bodyCase) setBodyCase(s.bodyCase);
    if (s.headerSize) setHeaderSize(s.headerSize);
    if (s.bodySize) setBodySize(s.bodySize);
    setHeaderAuto(s.headerAuto !== false);
    setBodyAuto(s.bodyAuto !== false);
    if (s.headerLeading) setHeaderLeading(s.headerLeading);
    if (s.bodyLeading) setBodyLeading(s.bodyLeading);
    setHeaderLeadingAuto(s.headerLeadingAuto !== false);
    setBodyLeadingAuto(s.bodyLeadingAuto !== false);
    setHeaderLocked(s.headerLocked === true);
    setBodyLocked(s.bodyLocked === true);
    setReady(true);
  }, [sorted]);

  useEffect(() => {
    if (!ready || !header || !bodyFont) return;
    const saved: Saved = { headerId: header.id, bodyId: bodyFont.id, headline, body: bodyText, headerCase, bodyCase, headerSize, bodySize, headerAuto, bodyAuto, headerLeading, bodyLeading, headerLeadingAuto, bodyLeadingAuto, headerLocked, bodyLocked };
    try { localStorage.setItem(STORE_KEY, JSON.stringify(saved)); } catch { /* ignore */ }
  }, [ready, header, bodyFont, headline, bodyText, headerCase, bodyCase, headerSize, bodySize, headerAuto, bodyAuto, headerLeading, bodyLeading, headerLeadingAuto, bodyLeadingAuto, headerLocked, bodyLocked]);

  // Load and pin just the two chosen fonts so the CDN cap never evicts them.
  useEffect(() => {
    const chosen = [header, bodyFont].filter((f): f is Font => !!f);
    if (!chosen.length) return;
    chosen.forEach(loadFont);
    ensureFontsRendered(chosen.map((f) => f.name));
    return pinFonts(chosen);
  }, [header, bodyFont]);

  // Shuffle picks only fonts that suit the role, so results stay usable.
  const headerPool = useMemo(() => sorted.filter((f) => f.isHeaderSuitable), [sorted]);
  const bodyPool = useMemo(() => sorted.filter((f) => f.isBodySuitable), [sorted]);
  const pick = (pool: Font[], not: Font | null): Font => {
    for (let i = 0; i < 5; i++) {
      const f = pool[Math.floor(Math.random() * pool.length)];
      if (f.id !== not?.id) return f;
    }
    return pool[0];
  };
  const headingShown = applyCase(headline, headerCase);
  const bodyShown = applyCase(bodyText, bodyCase);
  const sample = useFitSizes({
    headerSize, bodySize, headerAuto, bodyAuto, setHeaderSize, setBodySize,
    headerLeading, bodyLeading, headerLeadingAuto, bodyLeadingAuto, setHeaderLeading, setBodyLeading,
    mounted: !!header && !!bodyFont,
    content: [header?.id, bodyFont?.id, headingShown, bodyShown].join("\n"),
  });
  // Stacked, an edited size stays put.
  const refit = () => { if (isSideBySide()) { setHeaderAuto(true); setBodyAuto(true); } };
  const chooseHeader = (f: Font) => { refit(); setHeader(f); };
  const chooseBody = (f: Font) => { refit(); setBodyFont(f); };

  // Changing leading keeps the text sizes where they are, so only the line spacing moves.
  const chooseLeading = (set: (n: number) => void, setAuto: (a: boolean) => void) => (n: number | null) => {
    setHeaderAuto(false);
    setBodyAuto(false);
    setAuto(n === null);
    if (n === null) { setHeaderAuto(true); setBodyAuto(true); } else set(n);
  };

  // Shuffle changes only the unlocked fonts.
  const shuffle = () => {
    clearTimeout(noticeTimer.current);
    if (headerLocked && bodyLocked) {
      setNotice(true);
      noticeTimer.current = setTimeout(() => setNotice(false), 4000);
      return;
    }
    setNotice(false);
    refit();
    if (!headerLocked) setHeader((h) => pick(headerPool, h));
    if (!bodyLocked) setBodyFont((b) => pick(bodyPool, b));
  };

  // A lock belongs to its font, so it moves with it on a swap.
  const swap = () => {
    refit();
    setHeader(bodyFont);
    setBodyFont(header);
    setHeaderLocked(bodyLocked);
    setBodyLocked(headerLocked);
  };

  const toggleLock = (set: React.Dispatch<React.SetStateAction<boolean>>) => {
    setNotice(false);
    set((v) => !v);
  };

  if (!header || !bodyFont) {
    return (
      <div className="flex-1 flex flex-col">
        <DetailPageHeader />
        <main id="main-content" className="flex-1" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      <DetailPageHeader />
      <main id="main-content" className="flex-1 mx-auto w-full content-padding" style={{ paddingTop: "24px", paddingBottom: "80px", maxWidth: "1280px" }}>
        <h1 className="sr-only">Font lab</h1>

        <div className="grid grid-cols-[minmax(0,1fr)] lg:items-start lg:grid-cols-[400px_minmax(0,1fr)]" style={{ gap: "24px" }}>
          {/* One card in the left column on desktop. Stacked, it splits: fonts and buttons, the sample, then text settings. */}
          <div ref={sample.panel} className="lab-controls min-w-0 rounded-xl border border-neutral-200 bg-white">
            <div className="lab-part bg-white flex flex-col min-w-0" style={{ gap: "16px" }}>
              <FontPicker label="Header font" fonts={sorted} value={header} onChange={chooseHeader}
                action={<LockButton label="header font" locked={headerLocked} onToggle={() => toggleLock(setHeaderLocked)} />} />
              <FontPicker label="Body font" fonts={sorted} value={bodyFont} onChange={chooseBody}
                action={<LockButton label="body font" locked={bodyLocked} onToggle={() => toggleLock(setBodyLocked)} />} />
              <div className="flex" style={{ gap: "8px", position: "relative" }}>
                <button type="button" onClick={shuffle} className="outline-btn lab-button flex flex-1 items-center justify-center rounded-lg" style={{ gap: "4px" }}>
                  <ShuffleIcon />
                  Shuffle
                </button>
                <button type="button" onClick={swap} aria-label="Swap header and body fonts" className="outline-btn lab-button flex flex-1 items-center justify-center rounded-lg" style={{ gap: "4px" }}>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M7 4v12m0 0-3-3m3 3 3-3M13 16V4m0 0-3 3m3-3 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Swap fonts
                </button>
                <div role="status" style={{ position: "absolute", left: 0, right: 0, top: "100%", marginTop: "4px", zIndex: 10, pointerEvents: "none" }}>
                  {notice && <div ref={noticeRef} className="rounded-lg shadow-lg" style={{ background: "var(--bg-input)", border: "2px solid var(--border)", padding: "8px 16px", fontSize: "16px", lineHeight: 1.4, color: "var(--text-ransom)" }}>{LOCKED_MESSAGE}</div>}
                </div>
              </div>
            </div>

            <div className="lab-part bg-white flex flex-col min-w-0" style={{ gap: "24px" }}>
            <div className="flex flex-col" style={{ gap: "16px" }}>
              <SampleField id="lab-headline" label="Header text" value={headline} onChange={setHeadline}
                expanded={expanded === "header"} onExpand={(o) => setExpanded(o ? "header" : null)}
                menu={<CaseMenu label="Header text options" value={headerCase} onChange={setHeaderCase}
                  leading={{ name: "Header leading", value: headerLeading, auto: headerLeadingAuto, min: HEADER_LEADING.min, max: HEADER_LEADING.max, onChange: chooseLeading(setHeaderLeading, setHeaderLeadingAuto) }} />} />
              <SizeControl id="lab-header-size" label="Header size" value={headerSize} {...HEADER_RANGE} onChange={(n) => { setHeaderAuto(false); setHeaderSize(n); }} />
            </div>

            <div className="flex flex-col" style={{ borderTop: "1px solid var(--border)", paddingTop: "24px", gap: "16px" }}>
              <SampleField id="lab-body" label="Body text" value={bodyText} onChange={setBodyText}
                expanded={expanded === "body"} onExpand={(o) => setExpanded(o ? "body" : null)}
                menu={<CaseMenu label="Body text options" value={bodyCase} onChange={setBodyCase}
                  leading={{ name: "Body leading", value: bodyLeading, auto: bodyLeadingAuto, min: BODY_LEADING.min, max: BODY_LEADING.max, onChange: chooseLeading(setBodyLeading, setBodyLeadingAuto) }} />} />
              <SizeControl id="lab-body-size" label="Body size" value={bodySize} {...BODY_RANGE} onChange={(n) => { setBodyAuto(false); setBodySize(n); }} />
            </div>
            </div>
          </div>

          {/* Sample: between the two control cards on phone and tablet, right column and sticky on desktop */}
          <div className="lab-sample min-w-0 lg:sticky" style={{ top: "96px" }}>
            <div ref={sample.card}>
            <SectionCard style={{ padding: "32px 24px" }}>
              <div className="uppercase text-neutral-400" style={{ ...fieldLabel, marginBottom: "16px" }}>
                {header.name} + {bodyFont.name}
              </div>
              <h2 ref={sample.heading} style={{ fontFamily: getFontFamily(header.name, header.source), fontSize: `${headerSize}px`, lineHeight: headerLeading, color: "var(--text-heading)", fontWeight: 700, marginBottom: "16px", overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>
                {headingShown}
              </h2>
              <p ref={sample.body} style={{ fontFamily: getFontFamily(bodyFont.name, bodyFont.source), fontSize: `${bodySize}px`, lineHeight: bodyLeading, color: "var(--text-body, var(--text-heading))", maxWidth: "70ch", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {bodyShown}
              </p>
            </SectionCard>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
