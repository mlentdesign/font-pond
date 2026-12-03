"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store";
import { fonts } from "@/data/fonts";
import type { RecentHistoryItem } from "@/data/types";
import { loadFont, getFontFamily } from "@/lib/fonts";
import { useKeepOnScreen } from "@/lib/use-keep-on-screen";
import { historyChipBottom } from "@/lib/history-chip";

const byName = new Map(fonts.map((f) => [f.name, f]));

/** The saved label, with each font name set in its own font. */
function InOwnFont({ item }: { item: RecentHistoryItem }) {
  const names = item.type === "pair" ? item.label.split(" + ") : [item.label];
  return names.map((name, i) => {
    const font = byName.get(name);
    return (
      <span key={i}>
        {i > 0 && " + "}
        <span style={font && { fontFamily: getFontFamily(font.name, font.source) }}>{name}</span>
      </span>
    );
  });
}

export function RecentHistory() {
  const { recentItems } = useAppState();
  const [isOpen, setIsOpen] = useState(false);
  const chipRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  // Keep the menu mounted for a moment after closing so it can play its exit animation
  const [menuMounted, setMenuMounted] = useState(false);
  useEffect(() => {
    if (isOpen) { setMenuMounted(true); return; }
    const id = setTimeout(() => setMenuMounted(false), 160);
    return () => clearTimeout(id);
  }, [isOpen]);

  useKeepOnScreen(menuRef, isOpen && menuMounted, containerRef);
  useEffect(() => {
    if (!isOpen) return;
    for (const item of recentItems) {
      for (const name of item.label.split(" + ")) {
        const font = byName.get(name);
        if (font) loadFont(font);
      }
    }
  }, [isOpen, recentItems]);

  // Close on click outside
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isOpen]);

  // Close when cursor moves more than 80px away from the combined chip + menu area
  const handleMouseMove = useCallback((e: MouseEvent) => {
    // Build a combined bounding rect from chip and menu
    const chipRect = containerRef.current?.getBoundingClientRect();
    const menuRect = menuRef.current?.getBoundingClientRect();
    if (!chipRect) return;

    const top = menuRect ? Math.min(chipRect.top, menuRect.top) : chipRect.top;
    const bottom = Math.max(chipRect.bottom, menuRect?.bottom ?? chipRect.bottom);
    const left = Math.min(chipRect.left, menuRect?.left ?? chipRect.left);
    const right = Math.max(chipRect.right, menuRect?.right ?? chipRect.right);

    const dx = Math.max(0, left - e.clientX, e.clientX - right);
    const dy = Math.max(0, top - e.clientY, e.clientY - bottom);
    if (Math.sqrt(dx * dx + dy * dy) > 80) {
      setIsOpen(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    document.addEventListener("mousemove", handleMouseMove);
    return () => document.removeEventListener("mousemove", handleMouseMove);
  }, [isOpen, handleMouseMove]);

  // Float until the compact footer bar arrives, then ride that bar so pause,
  // tagline and history stay on one line as extra footer links come into view.
  useEffect(() => {
    const chip = chipRef.current;
    if (!chip) return;
    let raf = 0;
    const schedule = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const bar = document.querySelector(".footer-bar");
        if (!bar) return;
        const r = bar.getBoundingClientRect();
        chip.style.setProperty(
          "--history-nested-bottom",
          `${historyChipBottom(window.innerHeight, r.top, r.height, chip.offsetHeight, 0)}px`,
        );
      });
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [recentItems.length]);

  if (recentItems.length < 2) return null;

  return (
    <div ref={chipRef} className="fixed z-50 fixed-right history-chip-fixed">
      <div className="relative" ref={containerRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center rounded-lg shadow-sm card-hover history-chip-btn"
          style={{
            fontSize: "16px",
            color: "var(--text-ransom)",
            background: "var(--bg-input)",
            border: "2px solid var(--border)",
            padding: "8px 12px",
            gap: "8px",
            height: "40px",
          }}
          aria-expanded={isOpen}
          aria-label="Recently viewed"
        >
          <svg className={`history-clock${isOpen ? " is-open" : ""}`} width="20" height="20" viewBox="0 0 20 20" fill="none">
            <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10 6.5V10L12 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="hidden sm:inline">History</span>
        </button>

        {menuMounted && (
          <div
            ref={menuRef}
            className={`absolute bottom-full right-0 rounded-xl shadow-lg overflow-hidden ${isOpen ? "history-menu-in" : "history-menu-out"}`}
            style={{ background: "var(--bg-card)", border: "2px solid var(--border)", marginBottom: "8px", width: "260px" }}
          >
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--divider)" }}>
              <h3 className="font-medium uppercase tracking-wider" style={{ fontSize: "12px", color: "var(--text-label)" }}>RECENTLY VIEWED</h3>
            </div>
            <ul className="overflow-y-auto" style={{ maxHeight: "min(280px, calc(100dvh - 144px))" }}>
              {recentItems.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.type === "pair" ? `/pair?p=${item.slug}` : `/font?f=${item.slug}`}
                    className="flex items-center card-hover"
                    style={{ padding: "8px 16px", gap: "8px" }}
                    onClick={() => setIsOpen(false)}
                  >
                    <span
                      className="shrink-0 rounded uppercase tracking-wider font-medium"
                      style={{
                        fontSize: "10px",
                        padding: "2px 6px",
                        background: item.type === "pair" ? "var(--accent)" : "var(--border)",
                        color: item.type === "pair" ? "var(--btn-text)" : "var(--text-muted)",
                      }}
                    >
                      {item.type === "pair" ? "Pair" : "Font"}
                    </span>
                    <p className="truncate flex-1" style={{ fontSize: "16px", lineHeight: "24px", color: "var(--text-body)" }}>
                      <InOwnFont item={item} />
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
