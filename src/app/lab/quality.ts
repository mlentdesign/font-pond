import type { Font } from "@/data/types";
import { SEVERELY_ILLEGIBLE_FONT_IDS } from "@/data/illegible-fonts";
import { pairQuality } from "@/lib/pair-generator";

/** The pair scores a visitor can set a minimum for, named as on the pair pages. Each range is what the scoring can produce. */
export const QUALITY = [
  { key: "personalityContrast", label: "Personality contrast", min: 3, max: 8 },
  { key: "legibility", label: "Legibility", min: 1, max: 10 },
  { key: "roleFitness", label: "Role fitness", min: 1, max: 10 },
  { key: "xHeightHarmony", label: "X-height harmony", min: 5, max: 9 },
] as const;

export type QualityKey = (typeof QUALITY)[number]["key"];
export type Minimums = Record<QualityKey, number>;

export const NO_MINIMUMS = Object.fromEntries(QUALITY.map((q) => [q.key, q.min])) as Minimums;

export function readMinimums(saved?: Partial<Minimums>): Minimums {
  const out = { ...NO_MINIMUMS };
  for (const q of QUALITY) {
    const n = saved?.[q.key];
    if (typeof n === "number" && Number.isFinite(n)) out[q.key] = Math.min(q.max, Math.max(q.min, Math.round(n)));
  }
  return out;
}

export const countFilters = (m: Minimums) => QUALITY.filter((q) => m[q.key] > q.min).length;
export const isFiltering = (m: Minimums) => countFilters(m) > 0;

/** Scores for one pair, with the same markdowns the pair pages give fonts that cannot really be read. */
export function pairScores(header: Font, body: Font): Minimums {
  const { personalityContrast, legibility, roleFitness, xHeightHarmony } = pairQuality(header, body);
  const badHeader = SEVERELY_ILLEGIBLE_FONT_IDS.has(header.id);
  const badBody = SEVERELY_ILLEGIBLE_FONT_IDS.has(body.id);
  return {
    personalityContrast,
    xHeightHarmony,
    legibility: badBody ? 1 : badHeader ? Math.min(2, legibility) : legibility,
    roleFitness: badHeader ? Math.max(1, roleFitness - 5) : roleFitness,
  };
}

export function clearsBar(header: Font, body: Font, m: Minimums): boolean {
  const s = pairScores(header, body);
  return QUALITY.every((q) => m[q.key] <= q.min || s[q.key] >= m[q.key]);
}

/** A random pair that clears the bar, avoiding the fonts on screen for any side free to change. Null when there is none. */
export function pickPair(headers: Font[], bodies: Font[], current: { header: Font; body: Font }, locked: { header: boolean; body: boolean }, m: Minimums, random = Math.random): [Font, Font] | null {
  const heads = locked.header ? [current.header] : headers.filter((f) => f.id !== current.header.id);
  const tails = locked.body ? [current.body] : bodies.filter((f) => f.id !== current.body.id);
  // Try headers in random order and stop at the first that has a partner.
  for (let left = heads.length; left > 0; left--) {
    const at = Math.floor(random() * left);
    const header = heads[at];
    heads[at] = heads[left - 1];
    const partners = tails.filter((body) => body.id !== header.id && clearsBar(header, body, m));
    if (partners.length) return [header, partners[Math.floor(random() * partners.length)]];
  }
  return null;
}

/**
 * The pair to show when a minimum moves: a new one that clears it, so every step is visible. If only one font
 * can change, the body goes before the header. Locked fonts never move. The pair on screen stays when it is
 * the only match. Null when nothing can clear the bar.
 */
export function freshPair(headers: Font[], bodies: Font[], current: { header: Font; body: Font }, locked: { header: boolean; body: boolean }, m: Minimums, random = Math.random): [Font, Font] | null {
  for (const keep of [locked, { header: true, body: locked.body }, { header: locked.header, body: true }]) {
    if (keep.header && keep.body) continue;
    const found = pickPair(headers, bodies, current, keep, m, random);
    if (found) return found;
  }
  return clearsBar(current.header, current.body, m) ? [current.header, current.body] : null;
}
