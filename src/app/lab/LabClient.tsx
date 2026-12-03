"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DetailPageHeader } from "@/components/DetailPageHeader";
import { SectionCard } from "@/components/SectionCard";
import { fonts, getFont } from "@/data/fonts";
import type { Font } from "@/data/types";
import { loadFont, pinFonts, ensureFontsRendered, getFontFamily, waitForFace } from "@/lib/fonts";
import { DEFAULT_HEADLINE, DEFAULT_BODY, DEFAULT_HEADER_SIZE, DEFAULT_BODY_SIZE } from "@/lib/store";
import { FontPicker, ShuffleIcon } from "./FontPicker";
import { CaseMenu, LockButton, QualityMenu, SampleField, SizeControl, type CaseMode } from "./LabControls";
import { NO_MINIMUMS, QUALITY, clearsBar, isFiltering, meetBar, pickPair, readMinimums, type Minimums } from "./quality";
import { useKeepOnScreen } from "@/lib/use-keep-on-screen";
import { useHoldInPlace } from "./use-hold-in-place";
import { HEADER_RANGE, BODY_RANGE, HEADER_LEADING, BODY_LEADING, labAutoResizeOn, useFitSizes } from "./use-fit-sizes";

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
  autoResize: boolean;
  autoResizeUserSet?: boolean; // true only after the Settings checkbox is clicked
  headerAuto?: boolean; bodyAuto?: boolean; // older sessions, before the Settings checkbox
  headerLeading: number; bodyLeading: number;
  headerLeadingAuto: boolean; bodyLeadingAuto: boolean;
  headerLocked: boolean; bodyLocked: boolean;
  minimums: Minimums;
}

const DEFAULT_HEADER_ID = "playfair-display";
const DEFAULT_BODY_ID = "inter";

const fieldLabel = { fontSize: "12px", letterSpacing: "0.08em", marginBottom: "8px" } as const;
const LOCKED_MESSAGE = "Unlock the header or the body font to see a shuffle happen";
const NO_PAIR_MESSAGE = "No other pair clears your quality filters. Lower one to shuffle";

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
  // Checked in Settings: sizes fill the sample for this layout. A typed size pauses until a new font.
  const [autoResize, setAutoResize] = useState(true);
  const [autoResizeUserSet, setAutoResizeUserSet] = useState(false);
  const [autoFitPaused, setAutoFitPaused] = useState(false);
  // Leading chosen in a text menu holds until it is reset.
  const [headerLeading, setHeaderLeading] = useState(HEADER_LEADING.auto);
  const [bodyLeading, setBodyLeading] = useState(BODY_LEADING.auto);
  const [headerLeadingAuto, setHeaderLeadingAuto] = useState(true);
  const [bodyLeadingAuto, setBodyLeadingAuto] = useState(true);
  const [headerLocked, setHeaderLocked] = useState(false);
  const [bodyLocked, setBodyLocked] = useState(false);
  const [expanded, setExpanded] = useState<"header" | "body" | null>(null); // one text box open at a time
  const [notice, setNotice] = useState<string | null>(null);
  const [minimums, setMinimums] = useState<Minimums>(NO_MINIMUMS);
  const [noMatch, setNoMatch] = useState(false); // the last minimum change found no pair
  const [shownPair, setShownPair] = useState(""); // the pair whose font files have arrived
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(noticeTimer.current), []);
  const noticeRef = useRef<HTMLDivElement>(null);
  useKeepOnScreen(noticeRef, !!notice);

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
    if (s.bodySize) setBodySize(Math.max(BODY_RANGE.min, s.bodySize));
    setAutoResize(labAutoResizeOn(s));
    setAutoResizeUserSet(s.autoResizeUserSet === true);
    if (s.headerLeading) setHeaderLeading(s.headerLeading);
    if (s.bodyLeading) setBodyLeading(s.bodyLeading);
    setHeaderLeadingAuto(s.headerLeadingAuto !== false);
    setBodyLeadingAuto(s.bodyLeadingAuto !== false);
    setHeaderLocked(s.headerLocked === true);
    setBodyLocked(s.bodyLocked === true);
    setMinimums(readMinimums(s.minimums));
    setReady(true);
  }, [sorted]);

  useEffect(() => {
    if (!ready || !header || !bodyFont) return;
    const saved: Saved = { headerId: header.id, bodyId: bodyFont.id, headline, body: bodyText, headerCase, bodyCase, headerSize, bodySize, autoResize, autoResizeUserSet, headerLeading, bodyLeading, headerLeadingAuto, bodyLeadingAuto, headerLocked, bodyLocked, minimums };
    try { localStorage.setItem(STORE_KEY, JSON.stringify(saved)); } catch { /* ignore */ }
  }, [ready, header, bodyFont, headline, bodyText, headerCase, bodyCase, headerSize, bodySize, autoResize, autoResizeUserSet, headerLeading, bodyLeading, headerLeadingAuto, bodyLeadingAuto, headerLocked, bodyLocked, minimums]);

  // Load and pin just the two chosen fonts so the CDN cap never evicts them.
  useEffect(() => {
    const chosen = [header, bodyFont].filter((f): f is Font => !!f);
    if (!chosen.length) return;
    chosen.forEach(loadFont);
    ensureFontsRendered(chosen.map((f) => f.name));
    return pinFonts(chosen);
  }, [header, bodyFont]);

  // The sample waits behind a spinner until both new fonts can be drawn.
  const pairKey = header && bodyFont ? `${header.id} ${bodyFont.id}` : "";
  useEffect(() => {
    if (!header || !bodyFont) return;
    let current = true;
    Promise.all([waitForFace(header.name, 700), waitForFace(bodyFont.name, 400)])
      .then(() => { if (current) setShownPair(`${header.id} ${bodyFont.id}`); });
    return () => { current = false; };
  }, [header, bodyFont]);
  const loading = pairKey !== shownPair;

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
  // With a quality filter set, each font list offers only fonts that clear it beside the other chosen font.
  const filtering = isFiltering(minimums);
  const headerPasses = useMemo(() => (filtering && bodyFont ? (f: Font) => clearsBar(f, bodyFont, minimums) : undefined), [filtering, bodyFont, minimums]);
  const bodyPasses = useMemo(() => (filtering && header ? (f: Font) => clearsBar(header, f, minimums) : undefined), [filtering, header, minimums]);
  const headingShown = applyCase(headline, headerCase);
  const bodyShown = applyCase(bodyText, bodyCase);
  const sample = useFitSizes({
    headerSize, bodySize, autoResize: autoResize && !autoFitPaused, setHeaderSize, setBodySize,
    headerLeading, bodyLeading, headerLeadingAuto, bodyLeadingAuto, setHeaderLeading, setBodyLeading,
    mounted: !!header && !!bodyFont,
    content: [header?.id, bodyFont?.id, headingShown, bodyShown].join("\n"),
  });
  const steady = useHoldInPlace(); // after useFitSizes, so it corrects the finished layout
  const holdTarget = (e: React.SyntheticEvent) => steady.hold(e.target as Element);
  const resumeFit = () => setAutoFitPaused(false);
  const chooseHeader = (f: Font) => { resumeFit(); setHeader(f); };
  const chooseBody = (f: Font) => { resumeFit(); setBodyFont(f); };

  // A typed or dragged size pauses auto-resize; the checkbox stays as the user left it.
  const chooseSize = (set: (n: number) => void) => (n: number) => {
    setAutoFitPaused(true);
    set(n);
  };
  // Auto sizes refit around a chosen leading. Reset hands the leading back to the page.
  const chooseLeading = (set: (n: number) => void, setAuto: (a: boolean) => void) => (n: number | null) => {
    setAuto(n === null);
    if (n !== null) set(n);
  };

  // Shuffle changes only the unlocked fonts.
  const shuffle = () => {
    clearTimeout(noticeTimer.current);
    const say = (message: string) => {
      setNotice(message);
      noticeTimer.current = setTimeout(() => setNotice(null), 4000);
    };
    if (headerLocked && bodyLocked) return say(LOCKED_MESSAGE);
    if (filtering) {
      if (!header || !bodyFont) return;
      const found = pickPair(headerPool, bodyPool, { header, body: bodyFont }, { header: headerLocked, body: bodyLocked }, minimums);
      if (!found) return say(NO_PAIR_MESSAGE);
      setNotice(null);
      resumeFit();
      setHeader(found[0]);
      setBodyFont(found[1]);
      return;
    }
    setNotice(null);
    resumeFit();
    if (!headerLocked) setHeader((h) => pick(headerPool, h));
    if (!bodyLocked) setBodyFont((b) => pick(bodyPool, b));
  };

  // A changed minimum applies to the pair on screen straight away.
  const changeMinimums = (next: Minimums) => {
    if (QUALITY.every((q) => next[q.key] === minimums[q.key])) return;
    setNotice(null);
    setMinimums(next);
    setNoMatch(false);
    if (!header || !bodyFont) return;
    const found = meetBar(headerPool, bodyPool, { header, body: bodyFont }, { header: headerLocked, body: bodyLocked }, next);
    if (!found) return setNoMatch(true);
    if (found[0] === header && found[1] === bodyFont) return;
    resumeFit();
    setHeader(found[0]);
    setBodyFont(found[1]);
  };

  // A lock belongs to its font, so it moves with it on a swap.
  const swap = () => {
    resumeFit();
    setHeader(bodyFont);
    setBodyFont(header);
    setHeaderLocked(bodyLocked);
    setBodyLocked(headerLocked);
  };

  const toggleLock = (set: React.Dispatch<React.SetStateAction<boolean>>) => {
    setNotice(null);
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

  // Said in the menu when the pair on screen is below the minimums (a lock or a swap can leave it there).
  const warning = !filtering || clearsBar(header, bodyFont, minimums) ? null
    : headerLocked || bodyLocked ? "A locked font keeps this pair below these scores. Unlock it or lower a score"
    : noMatch ? "No pair meets all of these scores. Lower one"
    : "This pair is below these scores. Shuffle for one that meets them";

  return (
    <div className="flex-1 flex flex-col">
      <DetailPageHeader />
      {/* Equal space above and below: 80px from the header to the title and from the last card to the footer. */}
      <main id="main-content" className="flex-1 flex flex-col justify-center mx-auto w-full content-padding" style={{ paddingTop: "80px", paddingBottom: "80px", maxWidth: "1280px" }}>
        <div ref={steady.above} aria-hidden="true" className="shrink-0" />
        <div className="lab-title flex items-center justify-between" style={{ gap: "16px", marginBottom: "24px" }}
          onChangeCapture={holdTarget} onClickCapture={holdTarget} onKeyDownCapture={holdTarget} onBlurCapture={holdTarget}>
          <h1 className="font-semibold tracking-tight describe-heading" style={{ color: "var(--text-heading)", fontSize: "24px", lineHeight: "32px" }}>Font lab</h1>
          <QualityMenu
            autoResize={autoResize}
            onAutoResize={(on) => {
              setAutoResizeUserSet(true);
              setAutoResize(on);
              setAutoFitPaused(false);
            }}
            value={minimums}
            onChange={changeMinimums}
            warning={warning}
            loading={loading}
          />
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] lg:items-start lg:grid-cols-[400px_minmax(0,1fr)]" style={{ gap: "24px" }}>
          {/* One card in the left column on desktop. Stacked, it splits: fonts and buttons, the sample, then text settings. */}
          <div ref={sample.panel} className="lab-controls min-w-0 rounded-xl border border-neutral-200 bg-white">
            <div className="lab-part bg-white flex flex-col min-w-0" style={{ gap: "16px" }}>
              <FontPicker label="Header font" fonts={sorted} value={header} onChange={chooseHeader} passes={headerPasses}
                action={<LockButton label="header font" locked={headerLocked} onToggle={() => toggleLock(setHeaderLocked)} />} />
              <FontPicker label="Body font" fonts={sorted} value={bodyFont} onChange={chooseBody} passes={bodyPasses}
                action={<LockButton label="body font" locked={bodyLocked} onToggle={() => toggleLock(setBodyLocked)} />} />
              <div className="flex flex-wrap" style={{ gap: "8px", position: "relative" }}>
                <button type="button" onClick={swap} aria-label="Swap header and body fonts" className="outline-btn lab-button flex flex-1 items-center justify-center rounded-lg" style={{ gap: "4px" }}>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M7 4v12m0 0-3-3m3 3 3-3M13 16V4m0 0-3 3m3-3 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Swap fonts
                </button>
                <button type="button" onClick={shuffle} className="btn-generate lab-button flex flex-1 items-center justify-center rounded-lg" style={{ gap: "4px" }}>
                  <ShuffleIcon />
                  Shuffle
                </button>
                <div role="status" style={{ position: "absolute", left: 0, right: 0, top: "100%", marginTop: "4px", zIndex: 10, pointerEvents: "none" }}>
                  {notice && <div ref={noticeRef} className="rounded-lg shadow-lg" style={{ background: "var(--bg-input)", border: "2px solid var(--border)", padding: "8px 16px", fontSize: "16px", lineHeight: 1.4, color: "var(--text-ransom)" }}>{notice}</div>}
                </div>
              </div>
            </div>

            <div className="lab-part bg-white flex flex-col min-w-0" style={{ gap: "24px" }}
              onChangeCapture={holdTarget} onClickCapture={holdTarget} onKeyDownCapture={holdTarget} onBlurCapture={holdTarget}>
            <div className="flex flex-col" style={{ gap: "16px" }}>
              <SampleField id="lab-headline" label="Header text" value={headline} onChange={setHeadline}
                expanded={expanded === "header"} onExpand={(o) => setExpanded(o ? "header" : null)}
                menu={<CaseMenu label="Header text options" value={headerCase} onChange={setHeaderCase}
                  leading={{ name: "Header leading", value: headerLeading, auto: headerLeadingAuto, min: HEADER_LEADING.min, max: HEADER_LEADING.max, onChange: chooseLeading(setHeaderLeading, setHeaderLeadingAuto) }} />} />
              <SizeControl id="lab-header-size" label="Header size" value={headerSize} {...HEADER_RANGE} unit="px" onChange={chooseSize(setHeaderSize)} />
            </div>

            <div className="flex flex-col" style={{ borderTop: "1px solid var(--border)", paddingTop: "24px", gap: "16px" }}>
              <SampleField id="lab-body" label="Body text" value={bodyText} onChange={setBodyText}
                expanded={expanded === "body"} onExpand={(o) => setExpanded(o ? "body" : null)}
                menu={<CaseMenu label="Body text options" value={bodyCase} onChange={setBodyCase}
                  leading={{ name: "Body leading", value: bodyLeading, auto: bodyLeadingAuto, min: BODY_LEADING.min, max: BODY_LEADING.max, onChange: chooseLeading(setBodyLeading, setBodyLeadingAuto) }} />} />
              <SizeControl id="lab-body-size" label="Body size" value={bodySize} {...BODY_RANGE} unit="px" onChange={chooseSize(setBodySize)} />
            </div>
            </div>
          </div>

          {/* Sample: between the two control cards on phone and tablet, right column and sticky on desktop */}
          <div className="lab-sample min-w-0 lg:sticky" style={{ top: "96px" }}>
            <div ref={sample.card} data-loading={loading} data-auto-resize={autoResize} aria-busy={loading} style={{ position: "relative" }}>
            <SectionCard style={{ padding: "32px 24px" }}>
              <div className="uppercase text-neutral-400" style={fieldLabel}>
                {header.name} + {bodyFont.name}
              </div>
              <h2 ref={sample.heading} style={{ fontFamily: getFontFamily(header.name, header.source), fontSize: `${headerSize}px`, lineHeight: headerLeading, color: "var(--text-heading)", fontWeight: 700, marginBottom: "16px", overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>
                {headingShown}
              </h2>
              <p ref={sample.body} style={{ fontFamily: getFontFamily(bodyFont.name, bodyFont.source), fontSize: `${bodySize}px`, lineHeight: bodyLeading, color: "var(--text-body, var(--text-heading))", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {bodyShown}
              </p>
            </SectionCard>
            {loading && <div role="status" aria-label="Loading fonts" className="lab-loader"><span aria-hidden="true" className="lab-spinner" /></div>}
            </div>
          </div>
        </div>
        <div ref={steady.below} aria-hidden="true" className="shrink-0" />
      </main>
    </div>
  );
}
