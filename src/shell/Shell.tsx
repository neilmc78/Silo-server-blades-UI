import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { Background } from "./Background";
import { BLADES, BLADE_LABELS, BLADE_TITLES, type BladeId } from "./blades";
import { type ShellApi, ShellContext } from "./context";
import { useSettings } from "./settings";

// Where each blade's curved edge sits: blades up to the open one stack on the
// left, the rest on the right. --left, --right and --strip come from the CSS,
// so phones get wider strips than desktops.
const COUNT = BLADES.length;

function edgeOf(index: number, open: number): string {
  return index <= open
    ? `calc(var(--left) + ${index} * var(--strip))`
    : `calc(var(--right) - ${COUNT - 1 - index} * var(--strip))`;
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(timer);
  }, []);
  return <span>{now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>;
}

// Focus rings are for keyboard and gamepad use; a tap or click hides them again.
function useInputModality() {
  useEffect(() => {
    const root = document.documentElement;
    const keys = (e: KeyboardEvent) => {
      if (e.key.startsWith("Arrow") || e.key === "Tab") root.classList.add("kbd");
    };
    const pointer = () => root.classList.remove("kbd");
    window.addEventListener("keydown", keys);
    window.addEventListener("pointerdown", pointer);
    return () => {
      window.removeEventListener("keydown", keys);
      window.removeEventListener("pointerdown", pointer);
    };
  }, []);
}

export function Shell({
  initial = "libraries",
  content,
  search,
}: {
  initial?: BladeId;
  content: (id: BladeId) => ReactNode;
  /** The library search, shown in place of the open blade. */
  search?: (close: () => void) => ReactNode;
}) {
  const [settings] = useSettings();
  const [open, setOpen] = useState(BLADES.indexOf(initial));
  const [art, setArt] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const closeSearch = useCallback(() => setSearching(false), []);
  useInputModality();

  const edge = useCallback((dir: "prev" | "next") => {
    setOpen((cur) => Math.min(BLADES.length - 1, Math.max(0, cur + (dir === "next" ? 1 : -1))));
  }, []);
  const api = useMemo<ShellApi>(() => ({ active: BLADES[open], edge, setArt }), [open, edge]);
  const contentLeft = `calc(var(--left) + ${open + 1.9} * var(--strip))`;
  const contentRight =
    open === COUNT - 1
      ? "var(--left)"
      : `calc(100vw - var(--right) + ${COUNT - 2 - open} * var(--strip) + var(--gap))`;

  return (
    <ShellContext.Provider value={api}>
      <div className="shell" style={{ "--glass": settings.glass } as CSSProperties}>
        <Background settings={settings} art={art} />
        <div className="band band-top" />
        <div className="band band-bottom" />
        <div role="tablist" aria-label="Blades">
          {BLADES.map((id, index) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={index === open}
              aria-label={BLADE_LABELS[id]}
              className={`blade${index === open ? " blade-open" : ""}`}
              style={{ left: edgeOf(index, open), zIndex: 10 + index * 10 }}
              onClick={() => (setOpen(index), setSearching(false))}
            >
              <span className="blade-label">{BLADE_LABELS[id]}</span>
            </button>
          ))}
        </div>
        <main
          key={searching ? "search" : BLADES[open]}
          className="panel"
          style={{ left: contentLeft, right: contentRight, zIndex: 15 + open * 10 }}
        >
          <header className="panel-head">
            <h1>{searching ? "Search" : BLADE_TITLES[BLADES[open]]}</h1>
            <div className="status-pill">
              <button
                type="button"
                className="status-search-button"
                aria-label="Search your libraries"
                onClick={() => setSearching(true)}
              >
                <svg className="status-search" viewBox="0 0 24 24" aria-hidden>
                  <circle
                    cx="14"
                    cy="10"
                    r="6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M9.6 14.4 4 20"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
              <span className="status-sep" />
              <span className="status-brand">NeilFlix</span>
              <span className="status-sep" />
              <Clock />
            </div>
          </header>
          <section className="panel-body">
            {searching && search ? search(closeSearch) : content(BLADES[open])}
          </section>
        </main>
        <span className="version">NeilFlix Blades</span>
      </div>
    </ShellContext.Provider>
  );
}
