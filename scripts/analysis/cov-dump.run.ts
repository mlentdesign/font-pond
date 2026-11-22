// Model-free: lists every pair the site knows with whether it has a written description.
import { test } from "vitest";
import fs from "fs";
import { fontPairs, ensureDynamicPairs } from "@/data/pairs";
test("dump", () => {
  ensureDynamicPairs();
  const out = (fontPairs as any[]).map((p) => ({ id: p.id, slug: p.slug, has: !!p.aboutPair, h: p.headerFontId, b: p.bodyFontId }));
  fs.writeFileSync(process.env.OUT_FILE!, JSON.stringify(out));
});
