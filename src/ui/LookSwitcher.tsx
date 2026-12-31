import { useEffect, useRef, useState } from "react";

import { chooseLook, type Look, LOOK_NAMES, LOOKS } from "../look";

/** The bottom-left button on every look: a menu of NeilFlix, Blades and XMB. */
export function LookSwitcher({ current }: { current: Look }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", away);
    return () => window.removeEventListener("pointerdown", away);
  }, [open]);

  return (
    <div className="look-switcher" ref={root}>
      {open && (
        <div className="look-menu" role="menu" aria-label="Look">
          {LOOKS.map((look) => (
            <button
              key={look}
              type="button"
              role="menuitemradio"
              aria-checked={look === current}
              className={look === current ? "look-on" : undefined}
              onClick={() => (look === current ? setOpen(false) : chooseLook(look))}
            >
              {LOOK_NAMES[look]}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className="look-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Look: ${LOOK_NAMES[current]}`}
        onClick={() => setOpen((o) => !o)}
      >
        {LOOK_NAMES[current]}
      </button>
    </div>
  );
}
