"use client";

import { useState, useCallback, useRef, Suspense } from "react";
import { useRouter } from "next/navigation";
import { RansomHeader } from "./RansomHeader";
import { navigateToFont } from "@/lib/navigate";
import { useKeepOnScreen } from "@/lib/use-keep-on-screen";

export function HeaderWithFontInfo() {
  const [currentFont, setCurrentFont] = useState("");
  const [currentSlug, setCurrentSlug] = useState("");
  const [showTooltip, setShowTooltip] = useState(false);
  const hideTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();
  const tipRef = useRef<HTMLSpanElement>(null);
  useKeepOnScreen(tipRef, showTooltip);

  const handleFontChange = useCallback((fontName: string, fontSlug: string) => {
    setCurrentFont(fontName);
    setCurrentSlug(fontSlug);
  }, []);

  const scheduleHide = () => {
    hideTimeout.current = setTimeout(() => setShowTooltip(false), 300);
  };
  const cancelHide = () => {
    if (hideTimeout.current) clearTimeout(hideTimeout.current);
  };

  const handleFontClick = () => {
    if (currentSlug) {
      navigateToFont(router, currentSlug);
      setShowTooltip(false);
    }
  };

  // Desktop: clicking the eye itself navigates straight to the font page.
  // Mobile: there's no hover, so a tap still has to reveal the tooltip first
  // (then the user taps the font name to navigate, as before).
  const handleEyeActivate = () => {
    const desktop =
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (desktop && currentSlug) {
      handleFontClick();
    } else {
      setShowTooltip((v) => !v);
    }
  };

  return (
    <span className="inline-flex items-center" style={{ gap: "8px" }}>
      {/* inline-flex so the display-font glyph box itself is the centred box.
          As a plain inline span, the system-ui strut (body line-height 1.5)
          set the box height and the custom font hung off ITS baseline —
          per-font drift the translateY offset couldn't correct. */}
      <span className="ransom-title inline-flex items-center">
        {/* Suspense boundary required because RansomHeader uses useSearchParams,
            which needs Suspense during static prerender (output: export). */}
        <Suspense fallback={<span style={{ color: "var(--text-ransom)", fontWeight: 700 }}>FONT POND</span>}>
          <RansomHeader onFontChange={handleFontChange} />
        </Suspense>
      </span>

      {currentFont && (
        <span
          className="relative shrink-0"
          onMouseEnter={() => { cancelHide(); setShowTooltip(true); }}
          onMouseLeave={scheduleHide}
          onClick={(e) => { e.stopPropagation(); handleEyeActivate(); }}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); handleEyeActivate(); } }}
          role="button"
          tabIndex={0}
          aria-label="View current font name"
          style={{ cursor: "pointer" }}
        >
          {/* Eye icon — stylized outline, no circle background */}
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ color: "var(--text-ransom)", display: "block" }}
          >
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>

          {showTooltip && (
            <span
              ref={tipRef}
              className="absolute rounded-lg shadow-lg card-hover"
              onMouseEnter={cancelHide}
              onMouseLeave={scheduleHide}
              style={{
                top: "calc(100% + 4px)",
                left: "50%",
                transform: "translateX(-50%)",
                background: "color-mix(in srgb, var(--bg-input) 90%, transparent)",
                WebkitBackdropFilter: "blur(2px)",
                backdropFilter: "blur(2px)",
                border: "2px solid var(--border)",
                padding: "8px 16px",
                whiteSpace: "nowrap",
                fontSize: "16px",
                color: "var(--text-ransom)",
                zIndex: 100,
                cursor: "pointer",
              }}
              role="link"
              tabIndex={0}
              onClick={(e) => { e.stopPropagation(); handleFontClick(); }}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); handleFontClick(); } }}
            >
              {currentFont}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
