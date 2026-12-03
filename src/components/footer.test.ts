import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";
import { historyChipBottom } from "@/lib/history-chip";

const footerSrc = readFileSync(resolve(__dirname, "Footer.tsx"), "utf8");
const cssSrc = readFileSync(resolve(__dirname, "../app/globals.css"), "utf8");
const labControlsSrc = readFileSync(resolve(__dirname, "../app/lab/LabControls.tsx"), "utf8");
const waterSrc = readFileSync(resolve(__dirname, "WaterBackground.tsx"), "utf8");

describe("history chip nests on the compact footer bar", () => {
  it("stays at the floating rest position while the bar is below the viewport", () => {
    expect(historyChipBottom(800, 900, 88, 40, 24)).toBe(24);
  });
  it("matches the 24px float when the 88px bar is flush with the bottom", () => {
    expect(historyChipBottom(800, 712, 88, 40, 24)).toBe(24);
  });
  it("rises with the bar once extra footer links come into view", () => {
    expect(historyChipBottom(800, 632, 88, 40, 24)).toBe(104);
  });
});

describe("footer page links", () => {
  it("lists Font lab, the database and favorites as written text", () => {
    expect(footerSrc).toContain("Test the Font lab");
    expect(footerSrc).toContain("See the full font database");
    expect(footerSrc).toContain("Review your favorites");
    expect(footerSrc).toContain('href: "/lab"');
    expect(footerSrc).toContain('href: "/database"');
    expect(footerSrc).toContain('href: "/favorites"');
    expect(footerSrc).toContain("footer-beta");
    expect(footerSrc).toContain("Beta");
  });

  it("sets the page links smaller and lighter, and gives the Beta chip 2px more height", () => {
    expect(cssSrc).toMatch(/\.footer-page-link \{[\s\S]*?min-height:\s*20px/);
    expect(cssSrc).toMatch(/\.footer-page-link \{[\s\S]*?font-size:\s*14px/);
    expect(cssSrc).toMatch(/\.footer-page-link \{[\s\S]*?font-weight:\s*200/);
    expect(cssSrc).toMatch(/\.footer-beta \{[\s\S]*?height:\s*20px/);
    expect(cssSrc).toMatch(/\.footer-beta \{[\s\S]*?line-height:\s*20px/);
    expect(cssSrc).toMatch(/\.footer-beta \{[\s\S]*?padding:\s*0 8px/);
    expect(cssSrc).toMatch(/\.footer-beta \{[\s\S]*?border-radius:\s*4px/);
    expect(cssSrc).toMatch(/\.footer-beta \{[\s\S]*?background:\s*var\(--accent\)/);
    expect(cssSrc).toMatch(/\.footer-beta \{[\s\S]*?color:\s*var\(--bg\)/);
    expect(cssSrc).toMatch(/\.footer-beta \{[\s\S]*?font-weight:\s*400/);
  });

  it("uses the same 90% mix and 2px blur as the cards", () => {
    expect(cssSrc).toMatch(/\.site-footer \{[\s\S]*?color-mix\(in srgb, var\(--bg-footer\) 90%, transparent\)/);
    expect(cssSrc).toMatch(/\.site-footer \{[\s\S]*?backdrop-filter:\s*blur\(2px\)/);
    expect(footerSrc).not.toMatch(/background:\s*"var\(--bg-footer\)"/);
  });

  it("matches the space under the last link to the gap above the first extra link", () => {
    expect(cssSrc).toMatch(/\.footer-pages \{[\s\S]*?padding-bottom:\s*56px/);
  });

  it("sticks the compact bar then adds a fish from the latch and from the real bottom", () => {
    expect(footerSrc).toContain("watchFooterLatch");
    expect(footerSrc).toContain("pond-add-fish");
  });
});

const labClientSrc = readFileSync(resolve(__dirname, "../app/lab/LabClient.tsx"), "utf8");

describe("font lab auto-resize setting", () => {
  it("puts the checkbox first in the settings menu and focuses it", () => {
    expect(labControlsSrc).toContain("Automatically resize pair");
    expect(labControlsSrc).toContain('className="db-checkbox"');
    expect(labControlsSrc).toContain('input[type="checkbox"], [aria-checked="true"], input[type="range"]');
  });

  it("pauses on a size drag and resumes when the fonts change, without unchecking", () => {
    expect(labClientSrc).toContain("setAutoFitPaused(true)");
    expect(labClientSrc).not.toMatch(/chooseSize[\s\S]{0,160}setAutoResize\(false\)/);
    expect(labClientSrc).toContain("labAutoResizeOn");
    expect(labClientSrc).toMatch(/chooseHeader[\s\S]{0,80}resumeFit/);
    expect(labClientSrc).toMatch(/chooseBody[\s\S]{0,80}resumeFit/);
    expect(labClientSrc).toMatch(/const swap[\s\S]{0,80}resumeFit/);
    expect(labClientSrc).toContain("resumeFit()");
  });
});

describe("pair heart water ripples", () => {
  it("skips UI targets and keeps a wide edge fade", () => {
    expect(waterSrc).toContain("isUiTarget");
    expect(waterSrc).toContain("role='button'");
    expect(waterSrc).toMatch(/EDGE_MARGIN = 24/);
    expect(waterSrc).toContain("edgeDist >= EDGE_MARGIN");
  });
});

const databaseSrc = readFileSync(resolve(__dirname, "../app/database/page.tsx"), "utf8");
const fontPickerSrc = readFileSync(resolve(__dirname, "../app/lab/FontPicker.tsx"), "utf8");
const historySrc = readFileSync(resolve(__dirname, "RecentHistory.tsx"), "utf8");
const qrSrc = readFileSync(resolve(__dirname, "CopyrightQR.tsx"), "utf8");

describe("table and overlay glass", () => {
  it("uses the same 90% card mix and 2px blur as the pair cards", () => {
    expect(cssSrc).toMatch(/\.glass-panel,[\s\S]*?color-mix\(in srgb, var\(--bg-card\) 90%, transparent\)/);
    expect(cssSrc).toMatch(/\.db-table-wrap,[\s\S]*?backdrop-filter:\s*blur\(2px\)/);
    expect(cssSrc).toContain(".db-sticky-clip");
    expect(cssSrc).toContain(".db-pagination-footer");
    expect(cssSrc).toContain(".db-filter-dropdown");
    expect(cssSrc).not.toMatch(/\.db-table-body \{[\s\S]{0,120}backdrop-filter:\s*blur\(2px\)/);
  });

  it("does not paint the table or overlay panels with solid card color", () => {
    expect(databaseSrc).not.toMatch(/background:\s*["']var\(--bg-card\)["']/);
    expect(databaseSrc).not.toMatch(/headerFooterBg/);
    expect(labControlsSrc).toContain("glass-panel");
    expect(fontPickerSrc).toContain("glass-panel");
    expect(historySrc).toContain("glass-panel");
    expect(qrSrc).toContain("glass-panel");
  });

  it("keeps the database header's 12px top corners when it sticks", () => {
    expect(databaseSrc).toContain('borderRadius: "12px 12px 0 0"');
    expect(cssSrc).not.toMatch(/\.db-sticky-clip\.is-stuck \{[\s\S]*?border-top-left-radius:\s*0/);
    expect(cssSrc).not.toMatch(/box-shadow:\s*0 -500px 0 500px/);
    expect(cssSrc).toMatch(/\.db-sticky-clip\.is-stuck::before \{[\s\S]*?bottom:\s*100%/);
  });

  it("does not put a horizontal scrollbar on the desktop table", () => {
    expect(databaseSrc).not.toMatch(/overflowX:\s*"auto"/);
    expect(cssSrc).toMatch(/\.db-table-body,[\s\S]*?overflow-x:\s*hidden/);
  });
});

const fontDetailSrc = readFileSync(resolve(__dirname, "../app/font/FontDetailClient.tsx"), "utf8");

describe("font specimens do not fake bold", () => {
  it("turns off font-synthesis and uses a real weight on the big sample", () => {
    expect(cssSrc).toMatch(/\.specimen-48,[\s\S]*?font-synthesis:\s*none/);
    expect(fontDetailSrc).toContain("font.weights.includes(700)");
    expect(fontDetailSrc).not.toMatch(/fontWeight:\s*700,\s*fontSize:\s*"48px"/);
  });
});
