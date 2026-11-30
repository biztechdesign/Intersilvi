"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import { Breadcrumbs, Button, Icon, cx } from "@/design-system";
import { HOME } from "../base";

const ACCEPT = ".jpg,.jpeg,.png,.webp,.avif";

/**
 * Category header (no outer card): breadcrumb, then the title on the left and the intro on the right, then a wide
 * panoramic photo slot with a "Fast delivery" pill on its lower right.
 * The final horse photograph is not supplied yet, so the slot is a drop zone: a reviewer can drop or browse a wide photo
 * to preview it in place. PROTOTYPE: the photo stays in this browser tab only (an object URL), nothing is uploaded.
 */
export function ListingBanner() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => void (photo && URL.revokeObjectURL(photo)), [photo]);

  function pick(file: File | undefined | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError(`${file.name} isn't an image. Use a JPG, PNG, WebP or AVIF photo.`);
      return;
    }
    setError("");
    setPhoto(URL.createObjectURL(file));
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    pick(e.dataTransfer.files[0]);
  }

  return (
    <header>
      <Breadcrumbs items={[{ label: "Home", href: HOME }, { label: "Horse rosettes" }]} />
      <div className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] md:items-end md:gap-10">
        <h1 className="text-h1">Horse Rosettes</h1>
        <p className="max-w-[46ch] text-body text-fg-secondary md:pb-1">Ready-made horse rosettes for fast and easy ordering. Find the rosette model and simply add your logo in the cart.</p>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cx(
          "relative mt-4 aspect-[2/1] overflow-hidden rounded-md transition-colors duration-fast ease-standard sm:aspect-[4/1] lg:aspect-[15/2]",
          /* Empty: the design-system drop-zone look (FileUpload): 1.5px dashed input border on surface-alt. */
          photo ? "bg-surface-sunken" : "border-[1.5px] border-dashed",
          !photo && (dragging ? "border-fg-secondary bg-surface-soft" : "border-line-input bg-surface-alt hover:border-fg-secondary hover:bg-surface-soft"),
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {photo ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a dropped file (object URL), not a site asset */}
            <img src={photo} alt="Horse rosettes banner photo (preview)" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute left-3 top-3 flex flex-wrap gap-2 sm:left-4 sm:top-4">
              <Button variant="secondary" iconStart="rotate" className="shadow-xs" onClick={() => inputRef.current?.click()}>
                Replace photo
              </Button>
              <Button variant="secondary" iconStart="trash" className="shadow-xs" onClick={() => setPhoto(null)}>
                Remove
              </Button>
            </div>
          </>
        ) : (
          <div className="absolute inset-0 grid place-content-center justify-items-center gap-2 p-4 pb-16 text-center sm:pb-4">
            <Icon name="image" size={32} className="text-fg-muted" />
            <p className="text-body-sm font-semibold text-fg">Drop wide horse photo (panoramic)</p>
            <p className="text-caption text-fg-muted">
              or{" "}
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="rounded-sm text-fg-link underline decoration-line-strong underline-offset-[0.2em] transition-colors duration-fast hover:decoration-fg-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                browse files
              </button>
            </p>
            {error ? (
              <p role="alert" className="text-body-sm text-status-error">
                {error}
              </p>
            ) : null}
          </div>
        )}

        <p className="absolute bottom-3 right-3 inline-flex items-center gap-2.5 rounded-full bg-surface py-1.5 pl-1.5 pr-4 text-body-sm font-bold text-fg shadow-md sm:bottom-4 sm:right-4">
          <span aria-hidden="true" className="grid h-8 w-8 flex-none place-items-center rounded-full bg-brand-yellow text-fg-on-accent">
            <Icon name="truck" size={18} />
          </span>
          Fast delivery on stock rosettes
        </p>
      </div>
    </header>
  );
}
