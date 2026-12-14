import { useId } from "react";
import type { RibbonColourId, RibbonPatternId, RosetteArtSpec } from "@/lib/commerce/types";
import { ribbonHex, ribbonName } from "@/lib/commerce/mock/ribbons";
import { inkOn, shade } from "./color";

/**
 * Parametric rosette illustration (a temporary stand-in for product photography).
 * This is an art primitive with no concept styling, so a future Concept B preview can reuse it.
 */

interface RosetteArtProps {
  spec: RosetteArtSpec;
  /** Accessible description. Omit when decorative (the art is then hidden from assistive tech). */
  label?: string;
  className?: string;
  /** "head" frames only the pleated rings and centre (no tails), for small swatches. Default: the whole rosette. */
  crop?: "full" | "head";
  /** Makes each part clickable (mouse only; the caller offers the same choice as real controls). */
  onPart?: (part: RosettePart) => void;
  /** Outlines this part, e.g. the one being edited. */
  activePart?: RosettePart;
  /** Draws this one part on its own, framed to fill the picture (part thumbnails). */
  only?: RosettePart;
}

/** The clickable parts: outer ring, inner ring, centre button, ribbon tails. */
export type RosettePart = "ring-0" | "ring-1" | "centre" | "tails";

const TILE = 16;

function starPoints(cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(" ");
}

/** One tile of a printed pattern, drawn in `ink` over the ribbon colour. */
export function PatternTile({ id, kind, ink }: { id: string; kind: RibbonPatternId; ink: string }) {
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width={TILE} height={TILE}>
      <g fill={ink} stroke="none" opacity="0.7">
        {kind === "stripes" ? <rect x="0" y="0" width="5" height={TILE} /> : null}
        {kind === "lines" ? <rect x="0" y="7" width={TILE} height="1.6" /> : null}
        {kind === "dots" ? (
          <>
            <circle cx="4" cy="4" r="1.9" />
            <circle cx="12" cy="12" r="1.9" />
          </>
        ) : null}
        {kind === "stars" ? <polygon points={starPoints(8, 8.5, 4.6)} /> : null}
        {kind === "hearts" ? <path d="M8 12.5C3.2 9 3.6 4.6 6.1 4.6c1 0 1.6.6 1.9 1.3.3-.7.9-1.3 1.9-1.3 2.5 0 2.9 4.4-1.9 7.9Z" /> : null}
        {kind === "paws" ? (
          <>
            <ellipse cx="8" cy="10.4" rx="2.6" ry="2.1" />
            <circle cx="4.6" cy="7" r="1.1" />
            <circle cx="6.8" cy="5.3" r="1.1" />
            <circle cx="9.2" cy="5.3" r="1.1" />
            <circle cx="11.4" cy="7" r="1.1" />
          </>
        ) : null}
        {kind === "checks" ? (
          <>
            <rect x="0" y="0" width="8" height="8" />
            <rect x="8" y="8" width="8" height="8" />
          </>
        ) : null}
      </g>
    </pattern>
  );
}

const CX = 100;
const CY = 96;
const LIGHT = (-3 * Math.PI) / 4; // light from upper left

type Ring = { outer: number; inner: number; pleats: number; depth: number };

const SHAPES: Record<
  RosetteArtSpec["shape"],
  {
    rings: Ring[];
    centre: number;
    tail: { w: number; len: number; spread: number };
  }
> = {
  classic: {
    rings: [
      { outer: 74, inner: 44, pleats: 30, depth: 7 },
      { outer: 56, inner: 30, pleats: 26, depth: 5 },
    ],
    centre: 33,
    tail: { w: 30, len: 186, spread: 13 },
  },
  luxury: {
    rings: [
      { outer: 86, inner: 52, pleats: 36, depth: 8 },
      { outer: 68, inner: 40, pleats: 32, depth: 6 },
      { outer: 52, inner: 30, pleats: 28, depth: 4 },
    ],
    centre: 34,
    tail: { w: 32, len: 196, spread: 11 },
  },
  flat: {
    rings: [
      { outer: 72, inner: 40, pleats: 18, depth: 10 },
      { outer: 52, inner: 30, pleats: 16, depth: 7 },
    ],
    centre: 32,
    tail: { w: 30, len: 180, spread: 15 },
  },
};

function polar(r: number, a: number): string {
  return `${(CX + r * Math.cos(a)).toFixed(2)},${(CY + r * Math.sin(a)).toFixed(2)}`;
}

function ringPaths(ring: Ring, hex: string) {
  const step = (Math.PI * 2) / ring.pleats;
  const paths: { d: string; fill: string }[] = [];
  for (let i = 0; i < ring.pleats; i++) {
    const a0 = i * step - Math.PI / 2;
    const a1 = a0 + step / 2;
    const a2 = a0 + step;
    const light = Math.cos(a1 - LIGHT); // 1 facing the light, -1 away
    const front = `M${polar(ring.inner, a0)} L${polar(ring.outer, a0)} L${polar(ring.outer + ring.depth * 0.45, a1)} L${polar(ring.inner, a1)} Z`;
    const back = `M${polar(ring.inner, a1)} L${polar(ring.outer + ring.depth * 0.45, a1)} L${polar(ring.outer, a2)} L${polar(ring.inner, a2)} Z`;
    paths.push({ d: front, fill: shade(hex, 0.16 * light + 0.04) });
    paths.push({ d: back, fill: shade(hex, 0.16 * light - 0.2) });
  }
  return paths;
}

function tailPoints(w: number, len: number): string {
  const x0 = CX - w / 2;
  const x1 = CX + w / 2;
  const top = CY;
  const bottom = CY + len;
  const notch = w * 0.55;
  return `${x0},${top} ${x1},${top} ${x1},${bottom} ${CX},${bottom - notch} ${x0},${bottom}`;
}

export function RosetteArt({ spec, label, className, crop = "full", onPart, activePart, only }: RosetteArtProps) {
  const uid = useId().replace(/:/g, "");
  const shape = SHAPES[spec.shape];
  const tailCount = spec.tails.length;
  const centreHex = ribbonHex(spec.centre);
  const decorative = !label;
  const pat = spec.patterns;
  const patId = (part: RosettePart) => `pat-${part}-${uid}`;
  const tailPattern = pat?.tails;
  const ringPattern = (r: number) => pat?.rings?.[r];
  const inks = spec.patternInks;
  /* Pattern ink: the chosen print colour, or a legible ink on the part colour. */
  const inkFor = (chosen: RibbonColourId | undefined, base: string) => (chosen ? ribbonHex(chosen) : inkOn(base));
  const show = (part: RosettePart) => !only || only === part;
  const ringPart = (r: number) => `ring-${Math.min(r, 1)}` as RosettePart;
  /* Framing for a single part: a square around the part, or the fanned tails. */
  const onlyBox = (() => {
    if (!only) return null;
    if (only === "tails") return "28 88 144 196";
    const r =
      only === "centre"
        ? shape.centre + 3
        : Math.max(...shape.rings.filter((_, i) => ringPart(i) === only).map((ring) => ring.outer + ring.depth * 0.45)) + 6;
    return `${CX - r} ${CY - r} ${r * 2} ${r * 2}`;
  })();
  /* Pointer props for a clickable part. */
  const hit = (part: RosettePart) =>
    onPart
      ? {
          onClick: () => onPart(part),
          style: { cursor: "pointer" } as const,
          "data-part": part,
        }
      : {};
  const outline = (part: RosettePart) => (activePart === part ? { stroke: "#f2c230", strokeWidth: 3, strokeLinejoin: "round" as const } : {});

  const describe = label ?? `Rosette in ${spec.rings.map(ribbonName).join(", ").toLowerCase()}`;

  return (
    <svg
      className={className}
      viewBox={onlyBox ?? (crop === "head" ? "16 12 168 168" : "0 0 200 300")}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : describe}
      focusable="false"
    >
      <defs>
        <linearGradient id={`tailShade-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.32" />
          <stop offset="0.28" stopColor="#000" stopOpacity="0" />
          <stop offset="0.85" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="1" stopColor="#000" stopOpacity="0.08" />
        </linearGradient>
        <radialGradient id={`badge-${uid}`} cx="0.38" cy="0.32" r="0.8">
          <stop offset="0" stopColor={shade(centreHex, 0.22)} />
          <stop offset="0.7" stopColor={centreHex} />
          <stop offset="1" stopColor={shade(centreHex, -0.25)} />
        </radialGradient>
        {tailPattern && spec.tails[0] ? <PatternTile id={patId("tails")} kind={tailPattern} ink={inkFor(inks?.tails, ribbonHex(spec.tails[0]))} /> : null}
        {shape.rings.map((_, r) => {
          const kind = ringPattern(r);
          const id = spec.rings[r] ?? spec.rings[spec.rings.length - 1] ?? spec.centre;
          return kind ? <PatternTile key={r} id={patId(`ring-${Math.min(r, 1)}` as RosettePart) + `-${r}`} kind={kind} ink={inkFor(inks?.rings?.[r], ribbonHex(id))} /> : null;
        })}
        {pat?.centre ? <PatternTile id={patId("centre")} kind={pat.centre} ink={inkFor(inks?.centre, centreHex)} /> : null}
        <filter id={`lift-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="3.5" floodColor="#0b1530" floodOpacity="0.22" />
        </filter>
      </defs>

      {/* Tails, fanned behind the rings */}
      {show("tails") ? (
      <g {...hit("tails")}>
        {spec.tails.map((id, i) => {
          const offset = i - (tailCount - 1) / 2;
          const angle = offset * shape.tail.spread;
          const len = shape.tail.len - Math.abs(offset) * 10;
          const hex = ribbonHex(id);
          return (
            <g key={`${id}-${i}`} transform={`rotate(${angle} ${CX} ${CY})`}>
              <polygon points={tailPoints(shape.tail.w, len)} fill={hex} />
              {tailPattern ? <polygon points={tailPoints(shape.tail.w, len)} fill={`url(#${patId("tails")})`} /> : null}
              <polygon points={tailPoints(shape.tail.w, len)} fill={`url(#tailShade-${uid})`} {...outline("tails")} />
              <line x1={CX - shape.tail.w / 2 + 2.5} y1={CY} x2={CX - shape.tail.w / 2 + 2.5} y2={CY + len - 2} stroke={shade(hex, 0.3)} strokeOpacity="0.5" strokeWidth="1" />
              {spec.tailText && i === Math.floor((tailCount - 1) / 2) ? (
                <text
                  x={CX}
                  y={CY + shape.rings[0]!.outer + 14}
                  transform={`rotate(90 ${CX} ${CY + shape.rings[0]!.outer + 14})`}
                  dominantBaseline="central"
                  fill={spec.tailInk ? ribbonHex(spec.tailInk) : inkOn(hex)}
                  fontFamily="inherit"
                  fontWeight="600"
                  fontSize="10"
                  letterSpacing="1.2"
                >
                  {spec.tailText}
                </text>
              ) : null}
            </g>
          );
        })}
      </g>
      ) : null}

      {/* Pleated rings, outer to inner */}
      <g filter={`url(#lift-${uid})`}>
        {shape.rings.map((ring, r) => {
          const id = spec.rings[r] ?? spec.rings[spec.rings.length - 1] ?? spec.centre;
          const part = ringPart(r);
          if (!show(part)) return null;
          const kind = ringPattern(r);
          const paths = ringPaths(ring, ribbonHex(id));
          return (
            <g key={r} {...hit(part)}>
              {paths.map((p, i) => (
                <path key={i} d={p.d} fill={p.fill} />
              ))}
              {kind ? paths.map((p, i) => <path key={`p${i}`} d={p.d} fill={`url(#${patId(part)}-${r})`} />) : null}
              {activePart === part ? <circle cx={CX} cy={CY} r={ring.outer + ring.depth * 0.45 + 1} fill="none" {...outline(part)} /> : null}
            </g>
          );
        })}
        {show("centre") ? (
        <>
        <g {...hit("centre")}>
          <circle cx={CX} cy={CY} r={shape.centre} fill={`url(#badge-${uid})`} />
          {pat?.centre ? <circle cx={CX} cy={CY} r={shape.centre} fill={`url(#${patId("centre")})`} /> : null}
          {activePart === "centre" ? <circle cx={CX} cy={CY} r={shape.centre + 1} fill="none" {...outline("centre")} /> : null}
        </g>
        <circle cx={CX} cy={CY} r={shape.centre - 3.5} fill="none" stroke={inkOn(centreHex)} strokeOpacity="0.45" strokeWidth="1" pointerEvents="none" />
        {spec.centreLabel ? (
          <text
            x={CX}
            y={CY}
            textAnchor="middle"
            dominantBaseline="central"
            fill={inkOn(centreHex)}
            fontFamily="inherit"
            fontWeight="700"
            pointerEvents="none"
            fontSize={spec.centreLabel.length > 2 ? 17 : 26}
            letterSpacing={spec.centreLabel.length > 2 ? 0.5 : 0}
          >
            {spec.centreLabel}
          </text>
        ) : null}
        </>
        ) : null}
      </g>
    </svg>
  );
}
