import { cx } from "@/design-system";
import type { RosetteArtSpec } from "@/lib/commerce/types";
import { RosetteArt } from "./RosetteArt";

/**
 * A rosette picture used as a swatch: the head of the rosette (rings and centre) in a round frame. Decorative: the
 * control that holds it names the design in text. Size comes from the className (e.g. h-8 w-8).
 */
export function RosetteSwatch({ spec, className }: { spec: RosetteArtSpec; className?: string }) {
  return (
    <span aria-hidden="true" className={cx("block flex-none overflow-hidden rounded-full bg-surface-sunken shadow-[inset_0_0_0_1px_rgb(var(--ds-color-line))]", className)}>
      <RosetteArt spec={spec} crop="head" className="h-full w-full" />
    </span>
  );
}
