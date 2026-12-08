"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon, IconButton, cx, motionClass, type IconName } from "@/design-system";

export interface MenuAction {
  label: string;
  icon: IconName;
  onSelect: () => void;
  destructive?: boolean;
}

/**
 * Compact actions menu for one row ("⋮"). Same panel look as the design-system Dropdown, with menu semantics:
 * arrow keys move between items, Escape closes and returns focus to the button, a click outside closes it.
 * Opens upwards when there is no room below (e.g. above the sticky order summary).
 */
export function ActionMenu({ label, actions }: { label: string; actions: MenuAction[] }) {
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    items.current[0]?.focus();
    const click = (e: PointerEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", click);
    return () => document.removeEventListener("pointerdown", click);
  }, [open]);

  function toggle() {
    const r = ref.current?.getBoundingClientRect();
    setUp(!!r && window.innerHeight - r.bottom < 200);
    setOpen((v) => !v);
  }

  function close() {
    setOpen(false);
    ref.current?.querySelector<HTMLButtonElement>("button")?.focus();
  }

  function onKey(e: KeyboardEvent) {
    const i = items.current.findIndex((el) => el === document.activeElement);
    const n = actions.length;
    const go = (j: number) => items.current[(j + n) % n]?.focus();
    if (e.key === "ArrowDown") go(i + 1);
    else if (e.key === "ArrowUp") go(i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") close();
      else setOpen(false);
      return;
    } else return;
    e.preventDefault();
  }

  return (
    <div ref={ref} className="relative">
      <IconButton icon="more" label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={menuId} onClick={toggle} />
      <ul
        id={menuId}
        role="menu"
        aria-label={label}
        hidden={!open}
        onKeyDown={onKey}
        className={cx("absolute right-0 z-overlay min-w-[12rem] rounded-md border border-line bg-surface p-1.5 shadow-md", motionClass.menuIn, up ? "bottom-[calc(100%+4px)]" : "top-[calc(100%+4px)]")}
      >
        {actions.map((a, i) => (
          <li key={a.label} role="none">
            <button
              ref={(el) => {
                items.current[i] = el;
              }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => {
                setOpen(false);
                a.onSelect();
              }}
              className={cx(
                "flex min-h-11 w-full items-center gap-3 rounded-sm px-3 text-left text-body-sm hover:bg-surface-alt focus-visible:bg-surface-alt focus-visible:outline-none",
                a.destructive ? "text-status-error" : "text-fg",
              )}
            >
              <Icon name={a.icon} size={20} className="flex-none" />
              {a.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
