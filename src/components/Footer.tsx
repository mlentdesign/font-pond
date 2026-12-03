"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { setHeaderAnimationPaused } from "./RansomHeader";
import { CopyrightQR } from "./CopyrightQR";
import { useAppState } from "@/lib/store";
import { watchFooterLatch } from "@/lib/footer-latch";

const PAGE_LINKS = [
  { href: "/lab", label: "Test the Font lab", beta: true },
  { href: "/database", label: "See the full font database" },
  { href: "/favorites", label: "Review your favorites" },
] as const;

export function Footer() {
  const [paused, setPaused] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("font-pond-paused") === "true";
  });
  const { recentItems } = useAppState();
  const hasHistory = recentItems.length >= 2;
  const footerRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<HTMLElement>(null);

  // Restore pause state on mount
  useEffect(() => {
    if (paused) {
      setHeaderAnimationPaused(true);
      window.dispatchEvent(new CustomEvent("animationPauseToggle", { detail: true }));
      document.body.classList.add("animations-paused");
    }
  }, []);

  // Extra links live below the compact bar. Make short pages tall enough that
  // those links start below the first viewport, so the compact footer holds
  // until you keep scrolling.
  useEffect(() => {
    const footer = footerRef.current;
    const bar = barRef.current;
    if (!footer || !bar) return;
    const setExtra = () => {
      const extra = Math.max(0, footer.offsetHeight - bar.offsetHeight);
      document.body.style.setProperty("--footer-extra", `${extra}px`);
    };
    setExtra();
    const ro = new ResizeObserver(setExtra);
    ro.observe(footer);
    ro.observe(bar);
    return () => {
      ro.disconnect();
      document.body.style.removeProperty("--footer-extra");
    };
  }, []);

  // Compact bar sticks at the fold for a second of scrolling, then extra links
  // come up. Each visit from above adds a fish; the real page bottom adds another.
  useEffect(() => {
    return watchFooterLatch(
      () => barRef.current,
      () => pagesRef.current,
      () => window.dispatchEvent(new Event("pond-add-fish")),
    );
  }, []);

  const togglePause = () => {
    const next = !paused;
    setPaused(next);
    localStorage.setItem("font-pond-paused", String(next));
    setHeaderAnimationPaused(next);
    window.dispatchEvent(new CustomEvent("animationPauseToggle", { detail: next }));
    document.body.classList.toggle("animations-paused", next);
  };

  return (
    <footer
      ref={footerRef}
      className="w-full mt-auto shell-padding site-footer footer-wrap"
      style={{
        background: "var(--bg-footer)",
        boxShadow: "var(--shadow-edge-top)",
        borderTop: "var(--border-edge)",
      }}
    >
      <div ref={barRef} className="footer-bar">
        <div className="footer-left" style={{ display: "flex", alignItems: "center", minWidth: 0 }}>
          <Link
            href="/database"
            className="footer-tagline hover:opacity-70 hover:underline transition-opacity"
            style={{ fontSize: "16px", color: "var(--text-ransom)" }}
          >
            Free font combinations for design work
          </Link>
          <p style={{ fontSize: "16px", color: "var(--text-ransom)", margin: 0 }}>
            <CopyrightQR />{" "}
            <a
              href="https://www.linkedin.com/in/melanielent/"
              target="_blank"
              rel="noopener noreferrer"
              style={{ textDecoration: "underline" }}
              className="hover:opacity-70 transition-opacity"
            >
              Mel Lent
            </a>
          </p>
        </div>

        <div className="footer-right flex items-center shrink-0" style={{ gap: "24px" }}>
          <button
            onClick={togglePause}
            className="flex items-center hover:opacity-70 footer-pause-btn"
            style={{
              fontSize: "16px",
              color: "var(--text-ransom)",
              background: "transparent",
              border: "none",
              padding: "0",
              gap: "4px",
              cursor: "pointer",
              height: "40px",
            }}
            aria-label={paused ? "Resume animation" : "Pause animation"}
          >
            {paused ? (
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 4v12l9-6L7 4z" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="3.5" width="4" height="13" rx="1" />
                <rect x="12" y="3.5" width="4" height="13" rx="1" />
              </svg>
            )}
            <span className="footer-pause-label">{paused ? "Resume animation" : "Pause animation"}</span>
          </button>
          {hasHistory && (
            <div
              className="footer-spacer"
              aria-hidden="true"
              style={{ visibility: "hidden", height: "40px", width: "110px" }}
            />
          )}
        </div>
      </div>

      <nav ref={pagesRef} className="footer-pages" aria-label="Site pages">
        {PAGE_LINKS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="footer-page-link"
            aria-label={"beta" in item && item.beta ? `${item.label}, Beta` : item.label}
          >
            <span className="footer-page-text">{item.label}</span>
            {"beta" in item && item.beta ? <span className="footer-beta">Beta</span> : null}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
