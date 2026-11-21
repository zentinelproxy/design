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

// One entry per repository `zentinelproxy/zentinel-<slug>`.
const BANNERS: { slug: string; label: string }[] = [
  { slug: "modsec", label: "MODSEC" },
  { slug: "agent-modsec", label: "MODSEC AGENT" },
  { slug: "agent-ai-gateway", label: "AI GATEWAY AGENT" },
  { slug: "agent-api-deprecation", label: "API DEPRECATION AGENT" },
  { slug: "agent-audit-logger", label: "AUDIT LOGGER AGENT" },
  { slug: "agent-auth", label: "AUTH AGENT" },
  { slug: "agent-bot-management", label: "BOT MANAGEMENT AGENT" },
  { slug: "agent-chaos", label: "CHAOS AGENT" },
  { slug: "agent-content-scanner", label: "CONTENT SCANNER AGENT" },
  { slug: "agent-denylist", label: "DENYLIST AGENT" },
  { slug: "agent-graphql-security", label: "GRAPHQL SECURITY AGENT" },
  { slug: "agent-grpc-inspector", label: "GRPC INSPECTOR AGENT" },
  { slug: "agent-image-optimization", label: "IMAGE OPTIMIZATION AGENT" },
  { slug: "agent-ip-reputation", label: "IP REPUTATION AGENT" },
  { slug: "agent-js", label: "JAVASCRIPT AGENT" },
  { slug: "agent-lua", label: "LUA AGENT" },
  { slug: "agent-mock-server", label: "MOCK SERVER AGENT" },
  { slug: "agent-mqtt-gateway", label: "MQTT GATEWAY AGENT" },
  { slug: "agent-policy", label: "POLICY AGENT" },
  { slug: "agent-ratelimit", label: "RATE LIMIT AGENT" },
  { slug: "agent-soap", label: "SOAP AGENT" },
  { slug: "agent-spiffe", label: "SPIFFE AGENT" },
  { slug: "agent-transform", label: "TRANSFORM AGENT" },
  { slug: "agent-waf", label: "WAF AGENT" },
  { slug: "agent-wasm", label: "WASM AGENT" },
  { slug: "agent-websocket-inspector", label: "WEBSOCKET INSPECTOR AGENT" },
  { slug: "agent-zentinelsec", label: "ZENTINELSEC AGENT" },
  { slug: "agent-elixir-sdk", label: "ELIXIR SDK" },
  { slug: "agent-go-sdk", label: "GO SDK" },
  { slug: "agent-haskell-sdk", label: "HASKELL SDK" },
  { slug: "agent-kotlin-sdk", label: "KOTLIN SDK" },
  { slug: "agent-python-sdk", label: "PYTHON SDK" },
  { slug: "agent-rust-sdk", label: "RUST SDK" },
  { slug: "agent-typescript-sdk", label: "TYPESCRIPT SDK" },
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

const LABEL_PAD = 14; // minimum space between the label and the bar's ends
const MIN_TRACKING = 0.12;
const MIN_LABEL_SIZE = 14;

/** Width of `text` set at `size` px/em with `tracking` em between glyphs. */
function labelWidth(text: string, size: number, tracking: number): number {
  const scale = size / font.unitsPerEm;
  const glyphs = font.stringToGlyphs(text);
  let width = 0;
  glyphs.forEach((g, i) => {
    width += (g.advanceWidth ?? 0) * scale + (i < glyphs.length - 1 ? tracking * size : 0);
  });
  return width;
}

/**
 * Outline `text` with letter-spacing, centred in the bar. A label that does not
 * fit at the default size and tracking first loses tracking, then size, so
 * short labels keep the default setting exactly.
 */
function label(text: string, barY: number): string {
  const room = W - 2 * LABEL_PAD;
  let size = LABEL_SIZE;
  let tracking = TRACKING;
  while (labelWidth(text, size, tracking) > room && tracking > MIN_TRACKING) {
    tracking = Math.max(MIN_TRACKING, +(tracking - 0.01).toFixed(2));
  }
  while (labelWidth(text, size, tracking) > room && size > MIN_LABEL_SIZE) {
    size = +(size - 0.5).toFixed(1);
  }
  if (labelWidth(text, size, tracking) > room) throw new Error(`label too long: ${text}`);
  const scale = size / font.unitsPerEm;
  const glyphs = font.stringToGlyphs(text);
  const track = tracking * size;
  const width = labelWidth(text, size, tracking);
  // Vertical centre on the cap height, so the bar looks balanced without descenders.
  const capH = (font.tables.os2?.sCapHeight ?? 700) * scale;
  const baseline = barY + BAR_H / 2 + capH / 2;
  let x = (W - width) / 2;
  const parts: string[] = [];
  for (const g of glyphs) {
    parts.push(g.getPath(x, baseline, size).toPathData(2));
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
