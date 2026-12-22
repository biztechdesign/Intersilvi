/**
 * Logo image processing, in the browser, on a canvas. No network calls: the prototype prepares the artwork locally and the
 * storefront later uploads the result (or sends the same instructions to a server-side service).
 *
 * Pipeline: source → cleanup (remove background and/or white) → optional colour reduction (k-means to N colours) →
 * optional recolouring (each detected colour mapped to a new one).
 */

export type RGB = [number, number, number];

/** Longest side the preview works at. Large enough for a sharp preview, small enough to stay fast. */
const MAX_SIDE = 800;

/** Formats the browser can decode into pixels. PDFs can only be kept as they are. */
export const processable = (file: File) => /^image\/(png|jpe?g|svg\+xml|webp|gif)$/.test(file.type) || /\.(png|jpe?g|svg|webp|gif)$/i.test(file.name);

export async function loadImageData(file: File): Promise<ImageData> {
  const url = URL.createObjectURL(file);
  try {
    return await loadImageDataFromUrl(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Same, for artwork that already has an object URL or data URL. */
export async function loadImageDataFromUrl(url: string, maxSide = MAX_SIDE): Promise<ImageData> {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  await img.decode();
  const w0 = img.naturalWidth || 600;
  const h0 = img.naturalHeight || 600;
  const scale = Math.min(1, maxSide / Math.max(w0, h0));
  const w = Math.max(1, Math.round(w0 * scale));
  const h = Math.max(1, Math.round(h0 * scale));
  const ctx = context(w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}

function context(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d", { willReadFrequently: true })!;
}

export function toDataUrl(data: ImageData): string {
  const ctx = context(data.width, data.height);
  ctx.putImageData(data, 0, 0);
  return ctx.canvas.toDataURL("image/png");
}

const clone = (d: ImageData) => new ImageData(new Uint8ClampedArray(d.data), d.width, d.height);
const dist2 = (r1: number, g1: number, b1: number, r2: number, g2: number, b2: number) => {
  /* Weighted RGB distance: closer to how different two colours look than plain RGB. */
  const rm = (r1 + r2) / 2;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
};

/**
 * Removes the background: flood-fills from every edge pixel that matches the most common edge colour, so only the area
 * connected to the border becomes transparent (white inside the logo stays).
 */
export function removeBackground(src: ImageData, tolerance = 2400): ImageData {
  const out = clone(src);
  const { width: w, height: h, data } = out;
  const counts = new Map<number, number>();
  const edge: number[] = [];
  for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
  for (const p of edge) {
    const i = p * 4;
    if (data[i + 3]! < 16) continue;
    const key = ((data[i]! >> 3) << 10) | ((data[i + 1]! >> 3) << 5) | (data[i + 2]! >> 3);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  if (!counts.size) return out;
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]![0];
  const br = ((top >> 10) & 31) * 8 + 4;
  const bg = ((top >> 5) & 31) * 8 + 4;
  const bb = (top & 31) * 8 + 4;
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  for (const p of edge) stack.push(p);
  while (stack.length) {
    const p = stack.pop()!;
    if (seen[p]) continue;
    seen[p] = 1;
    const i = p * 4;
    if (data[i + 3]! >= 16 && dist2(data[i]!, data[i + 1]!, data[i + 2]!, br, bg, bb) > tolerance) continue;
    data[i + 3] = 0;
    const x = p % w;
    if (x > 0) stack.push(p - 1);
    if (x < w - 1) stack.push(p + 1);
    if (p >= w) stack.push(p - w);
    if (p < w * (h - 1)) stack.push(p + w);
  }
  return out;
}

/** Removes every near-white pixel, inside the logo too (for printing on a white product). */
export function removeWhite(src: ImageData, threshold = 232): ImageData {
  const out = clone(src);
  const d = out.data;
  for (let i = 0; i < d.length; i += 4) if (d[i]! >= threshold && d[i + 1]! >= threshold && d[i + 2]! >= threshold) d[i + 3] = 0;
  return out;
}

/** Opaque pixels, sampled evenly to at most `max` for clustering. */
function samples(src: ImageData, max = 24000): RGB[] {
  const d = src.data;
  const total = d.length / 4;
  const step = Math.max(1, Math.floor(total / max));
  const out: RGB[] = [];
  for (let p = 0; p < total; p += step) {
    const i = p * 4;
    if (d[i + 3]! >= 128) out.push([d[i]!, d[i + 1]!, d[i + 2]!]);
  }
  return out;
}

const nearest = (pal: RGB[], r: number, g: number, b: number) => {
  let best = 0;
  let bd = Infinity;
  for (let k = 0; k < pal.length; k++) {
    const c = pal[k]!;
    const dd = dist2(r, g, b, c[0], c[1], c[2]);
    if (dd < bd) {
      bd = dd;
      best = k;
    }
  }
  return best;
};

/**
 * Finds the `count` main colours (k-means seeded from a colour histogram, so results are stable), ordered by how much of the logo
 * each covers.
 */
export function detectPalette(src: ImageData, count: number): RGB[] {
  return detectPaletteShares(src, count).map((x) => x.colour);
}

/** detectPalette, with the share of the logo (0–1) each colour covers. */
export function detectPaletteShares(src: ImageData, count: number): { colour: RGB; share: number }[] {
  const pts = samples(src);
  if (!pts.length) return [];
  const k = Math.max(1, Math.min(count, pts.length));
  /*
   * Seed from a colour histogram (5 bits a channel): start with the most common colour, then repeatedly take the colour
   * with the best mix of "common" and "far from the chosen ones" (count × distance). Rare anti-aliased edge colours lose to
   * large flat areas, and the result is the same every time.
   */
  const hist = new Map<number, { c: RGB; n: number }>();
  for (const p of pts) {
    const key = ((p[0] >> 3) << 10) | ((p[1] >> 3) << 5) | (p[2] >> 3);
    const h = hist.get(key);
    if (h) h.n++;
    else hist.set(key, { c: p, n: 1 });
  }
  const bins = [...hist.values()].sort((a, b) => b.n - a.n);
  const centres: RGB[] = [[...bins[0]!.c] as RGB];
  const dmin = bins.map((b) => dist2(b.c[0], b.c[1], b.c[2], centres[0]![0], centres[0]![1], centres[0]![2]));
  while (centres.length < k) {
    let best = -1;
    let score = 0;
    for (let i = 0; i < bins.length; i++) {
      const sc = bins[i]!.n * dmin[i]!;
      if (sc > score) {
        score = sc;
        best = i;
      }
    }
    if (best < 0) break;
    const c = bins[best]!.c;
    centres.push([...c] as RGB);
    for (let i = 0; i < bins.length; i++) dmin[i] = Math.min(dmin[i]!, dist2(bins[i]!.c[0], bins[i]!.c[1], bins[i]!.c[2], c[0], c[1], c[2]));
  }
  const sizes = new Array(centres.length).fill(0);
  for (let iter = 0; iter < 12; iter++) {
    const sum = centres.map(() => [0, 0, 0]);
    sizes.fill(0);
    for (const p of pts) {
      const n = nearest(centres, p[0], p[1], p[2]);
      sum[n]![0]! += p[0];
      sum[n]![1]! += p[1];
      sum[n]![2]! += p[2];
      sizes[n]++;
    }
    let moved = false;
    centres.forEach((c, n) => {
      if (!sizes[n]) return;
      const next: RGB = [Math.round(sum[n]![0]! / sizes[n]), Math.round(sum[n]![1]! / sizes[n]), Math.round(sum[n]![2]! / sizes[n])];
      if (next.some((v, j) => v !== c[j])) moved = true;
      centres[n] = next;
    });
    if (!moved) break;
  }
  return centres
    .map((c, n) => ({ colour: c, share: sizes[n] / pts.length }))
    .filter((x) => x.share > 0)
    .sort((a, b) => b.share - a.share);
}

/**
 * A sensible starting colour count: the main colours that are clearly different from each other (1–max). Colours covering
 * under 2% of the logo are left out, so soft anti-aliased edges don't count as colours of their own.
 */
export function suggestCount(src: ImageData, max = 15): number {
  const pal = detectPaletteShares(src, max).filter((x) => x.share >= 0.02);
  const kept: RGB[] = [];
  for (const { colour: c } of pal) if (kept.every((k) => dist2(c[0], c[1], c[2], k[0], k[1], k[2]) > 3000)) kept.push(c);
  return Math.max(1, Math.min(max, kept.length));
}

/**
 * Redraws the logo with only the palette's colours, each replaced by its mapping. Transparency is kept, so edges stay
 * smooth against the background.
 */
export function recolour(src: ImageData, palette: RGB[], mapping: RGB[]): ImageData {
  const out = clone(src);
  const d = out.data;
  if (!palette.length) return out;
  const cache = new Map<number, number>();
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const key = (d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!;
    let n = cache.get(key);
    if (n === undefined) {
      n = nearest(palette, d[i]!, d[i + 1]!, d[i + 2]!);
      cache.set(key, n);
    }
    const m = mapping[n] ?? palette[n]!;
    d[i] = m[0];
    d[i + 1] = m[1];
    d[i + 2] = m[2];
  }
  return out;
}

/**
 * Turns artwork into a one-colour stencil: transparency says how much ink each pixel takes. The background (the usual
 * border colour, or white when the border is transparent) takes none, the colour furthest from it takes full ink, and
 * tones between keep their detail. White-only artwork on transparency keeps its own shape.
 */
export function inkStencil(src: ImageData): ImageData {
  const out = clone(src);
  const { width: w, height: h, data: d } = out;
  const counts = new Map<number, { n: number; c: RGB }>();
  let border = 0;
  const visit = (p: number) => {
    border++;
    const i = p * 4;
    if (d[i + 3]! < 128) return;
    const key = ((d[i]! >> 4) << 8) | ((d[i + 1]! >> 4) << 4) | (d[i + 2]! >> 4);
    const seen = counts.get(key);
    if (seen) seen.n++;
    else counts.set(key, { n: 1, c: [d[i]!, d[i + 1]!, d[i + 2]!] });
  };
  for (let x = 0; x < w; x++) {
    visit(x);
    visit((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    visit(y * w);
    visit(y * w + w - 1);
  }
  const top = [...counts.values()].sort((a, b) => b.n - a.n)[0];
  const paper: RGB = top && top.n > border / 2 ? top.c : [255, 255, 255];
  const away = new Float32Array(w * h);
  let furthest = 0;
  for (let p = 0; p < away.length; p++) {
    const i = p * 4;
    if (d[i + 3]! < 16) continue;
    away[p] = Math.sqrt(dist2(d[i]!, d[i + 1]!, d[i + 2]!, paper[0], paper[1], paper[2]));
    if (away[p]! > furthest) furthest = away[p]!;
  }
  /* Nothing stands out from the paper (white artwork on transparency): its own transparency is the shape. */
  if (furthest < 40) return out;
  for (let p = 0; p < away.length; p++) {
    const ink = Math.min(1, Math.max(0, (away[p]! / furthest - 0.08) / 0.8));
    d[p * 4 + 3] = Math.round(d[p * 4 + 3]! * ink);
  }
  return out;
}

/** Prints a stencil in one colour, or in a diagonal blend of shades (metallics). Returns a PNG data URL. */
export function printStencil(stencil: ImageData, shades: string[]): string {
  const ctx = context(stencil.width, stencil.height);
  ctx.putImageData(stencil, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  if (shades.length > 1) {
    const blend = ctx.createLinearGradient(0, 0, stencil.width, stencil.height);
    shades.forEach((s, i) => blend.addColorStop(i / (shades.length - 1), s));
    ctx.fillStyle = blend;
  } else ctx.fillStyle = shades[0] ?? "#000000";
  ctx.fillRect(0, 0, stencil.width, stencil.height);
  return ctx.canvas.toDataURL("image/png");
}

export const toHex = (c: RGB) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
export function fromHex(hex: string): RGB | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** Plain-language name for a colour, for screen readers and labels ("dark orange"). */
export function colourName([r, g, b]: RGB): string {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 510;
  const s = max === min ? 0 : (max - min) / (l > 0.5 ? 510 - max - min : max + min);
  if (s < 0.15) return l > 0.9 ? "white" : l < 0.12 ? "black" : l > 0.6 ? "light grey" : l < 0.35 ? "dark grey" : "grey";
  let h = 0;
  if (max === r) h = ((g - b) / (max - min)) % 6;
  else if (max === g) h = (b - r) / (max - min) + 2;
  else h = (r - g) / (max - min) + 4;
  h = (h * 60 + 360) % 360;
  const hue = h < 15 || h >= 345 ? "red" : h < 40 ? "orange" : h < 65 ? "yellow" : h < 160 ? "green" : h < 200 ? "turquoise" : h < 255 ? "blue" : h < 290 ? "purple" : "pink";
  return `${l < 0.3 ? "dark " : l > 0.72 ? "light " : ""}${hue}`;
}
