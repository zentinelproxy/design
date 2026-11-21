/**
 * Project banners: `deno task banners`.
 *
 * The Zentinel wordmark with a flat plum bar under it naming one project
 * ("MODSEC", "MODSEC AGENT"). For repositories that need to read as their
 * own thing in a README header while staying inside the Zentinel mark.
 *
 * Both lines are Unbounded 700 (Fontsource on jsDelivr, OFL 1.1), outlined
 * to paths like scripts/marks.ts does, so nothing depends on a font. The
 * bar text is knocked out of the bar in the mono file and drawn in
 * neutral-50 in the colour files. Writes, per entry in BANNERS:
 *
 *   marks/banner/zentinel-<slug>-banner.svg            mono, currentColor
 *   marks/banner/zentinel-<slug>-banner-on-dark.svg    orange-400 + plum-600
 *   marks/banner/zentinel-<slug>-banner-on-light.svg   orange-700 + plum-600
 *
 * Add a project by adding an entry to BANNERS and rerunning.
 */

// @ts-types="npm:@types/opentype.js@1.3.8"
import opentype from "opentype.js";

const BANNERS: { slug: string; label: string }[] = [
  { slug: "modsec", label: "MODSEC" },
  { slug: "agent-modsec", label: "MODSEC AGENT" },
];

const tokens = JSON.parse(await Deno.readTextFile("tokens.json"));
const C = tokens.color;

const FONT_URL =
  "https://cdn.jsdelivr.net/npm/@fontsource/unbounded@5.3.0/files/unbounded-latin-700-normal.woff";
const font = opentype.parse(await (await fetch(FONT_URL)).arrayBuffer());

// Geometry, in wordmark units (the wordmark is set at 100 px/em, as in marks.ts).
const SIZE = 100;
const GAP = 14; // wordmark ink to bar
const BAR_H = 34;
const BAR_R = 4;
const LABEL_SIZE = 21; // px/em of the bar text
const TRACKING = 0.43; // extra advance per glyph, in em of the label

const wm = font.getPath("Zentinel", 0, 0, SIZE, { kerning: true });
const wb = wm.getBoundingBox();
const W = +(wb.x2 - wb.x1).toFixed(2);
const WH = +(wb.y2 - wb.y1).toFixed(2);
const wordmarkD = font.getPath("Zentinel", -wb.x1, -wb.y1, SIZE, { kerning: true }).toPathData(2);

/** Outline `text` with letter-spacing, centred in the bar. */
function label(text: string, barY: number): string {
  const scale = LABEL_SIZE / font.unitsPerEm;
  const glyphs = font.stringToGlyphs(text);
  const track = TRACKING * LABEL_SIZE;
  // Width = advances + tracking between glyphs (not after the last one).
  let width = 0;
  glyphs.forEach((g, i) => {
    width += (g.advanceWidth ?? 0) * scale + (i < glyphs.length - 1 ? track : 0);
  });
  // Vertical centre on the cap height, so the bar looks balanced without descenders.
  const capH = (font.tables.os2?.sCapHeight ?? 700) * scale;
  const baseline = barY + BAR_H / 2 + capH / 2;
  let x = (W - width) / 2;
  const parts: string[] = [];
  for (const g of glyphs) {
    parts.push(g.getPath(x, baseline, LABEL_SIZE).toPathData(2));
    x += (g.advanceWidth ?? 0) * scale + track;
  }
  return parts.join("");
}

await Deno.mkdir("marks/banner", { recursive: true });

for (const { slug, label: text } of BANNERS) {
  const barY = WH + GAP;
  const H = +(barY + BAR_H).toFixed(2);
  const textD = label(text, barY);
  const title = `Zentinel ${text.toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}`;
  const head = (variant: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">\n` +
    `<!-- Zentinel project banner (${variant}): wordmark and "${text}" in Unbounded 700 (SIL OFL 1.1), outlined by design/scripts/banners.ts. Generated; do not edit by hand. -->\n` +
    `<title>${title}</title>\n`;
  const bar = `M${BAR_R} ${barY}H${W - BAR_R}A${BAR_R} ${BAR_R} 0 0 1 ${W} ${barY + BAR_R}V${
    barY + BAR_H - BAR_R
  }A${BAR_R} ${BAR_R} 0 0 1 ${W - BAR_R} ${barY + BAR_H}H${BAR_R}A${BAR_R} ${BAR_R} 0 0 1 0 ${
    barY + BAR_H - BAR_R
  }V${barY + BAR_R}A${BAR_R} ${BAR_R} 0 0 1 ${BAR_R} ${barY}Z`;

  const colour = (wordFill: string, variant: string) =>
    head(variant) +
    `<path fill="${wordFill}" d="${wordmarkD}"/>\n` +
    `<path fill="${C.plum["600"]}" d="${bar}"/>\n` +
    `<path fill="${C.neutral["50"]}" d="${textD}"/>\n</svg>\n`;

  // Mono: one colour, the label cut out of the bar with a mask.
  const mono = head("mono") +
    `<mask id="cut" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">` +
    `<rect width="${W}" height="${H}" fill="#fff"/><path fill="#000" d="${textD}"/></mask>\n` +
    `<g fill="currentColor"><path d="${wordmarkD}"/><path mask="url(#cut)" d="${bar}"/></g>\n</svg>\n`;

  await Deno.writeTextFile(`marks/banner/zentinel-${slug}-banner.svg`, mono);
  await Deno.writeTextFile(
    `marks/banner/zentinel-${slug}-banner-on-dark.svg`,
    colour(C.orange["400"], "on-dark"),
  );
  await Deno.writeTextFile(
    `marks/banner/zentinel-${slug}-banner-on-light.svg`,
    colour(C.orange["700"], "on-light"),
  );
  console.log(`${slug}: ${W}x${H}`);
}
