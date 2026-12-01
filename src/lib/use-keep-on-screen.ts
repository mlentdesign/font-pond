import { useLayoutEffect, type RefObject } from "react";

const EDGE = 8; // smallest space between an open menu and any screen edge

function place(el: HTMLElement, anchor: Element) {
  const scrolled = el.scrollTop;
  if (el.dataset.maxHeight === undefined) {
    el.dataset.maxHeight = el.style.maxHeight;
    el.dataset.overflowY = el.style.overflowY;
  }
  el.style.translate = "";
  el.style.maxHeight = el.dataset.maxHeight;
  el.style.overflowY = el.dataset.overflowY ?? "";

  const width = document.documentElement.clientWidth;
  const height = window.visualViewport?.height ?? window.innerHeight;
  const box = el.getBoundingClientRect();
  const from = anchor.getBoundingClientRect();
  let x = 0;
  let y = 0;
  // The sticky top bar covers page menus, so for them the screen starts below it.
  const bar = document.querySelector("header");
  const top = EDGE + (bar && !bar.contains(el) ? Math.max(0, bar.getBoundingClientRect().bottom) : 0);

  // Not enough room below: open upward if that fits better, and scroll if neither side fits.
  if (box.bottom > height - EDGE) {
    const gap = Math.max(0, box.top - from.bottom);
    const below = height - EDGE - box.top;
    const above = from.top - gap - top;
    const room = box.height <= above ? box.height : Math.max(above, below);
    if (room < box.height) {
      el.style.maxHeight = `${Math.max(room, 40)}px`;
      el.style.overflowY = "auto";
    }
    if (box.height <= above || above > below) y = from.top - gap - room - box.top;
  }
  if (box.top + y < top) y = top - box.top;

  if (box.right > width - EDGE) x = width - EDGE - box.right;
  if (box.left + x < EDGE) x = EDGE - box.left;

  if (x || y) el.style.translate = `${x}px ${y}px`;
  el.scrollTop = scrolled;
}

/**
 * Keeps an open menu or popover at least 8px inside the screen on every side. It re-places after each render;
 * `once` places it only on opening and resizing, for a menu whose controls must not move while in use.
 */
export function useKeepOnScreen(ref: RefObject<HTMLElement | null>, open: boolean, anchorRef?: RefObject<Element | null>, once = false) {
  useLayoutEffect(() => {
    if (!open) return;
    const run = () => {
      const el = ref.current;
      const anchor = anchorRef?.current ?? el?.parentElement;
      if (el && anchor) place(el, anchor);
    };
    run();
    window.addEventListener("resize", run);
    window.visualViewport?.addEventListener("resize", run);
    return () => {
      window.removeEventListener("resize", run);
      window.visualViewport?.removeEventListener("resize", run);
    };
  }, once ? [open] : undefined); // eslint-disable-line react-hooks/exhaustive-deps
}
