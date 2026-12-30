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

// Where each blade's curved edge sits, in vw: blades up to the open one stack
// on the left, the rest on the right.
const LEFT = 4;
const RIGHT = 92;
const STRIP = 3.4;

function edgeOf(index: number, open: number): number {
  return index <= open ? LEFT + index * STRIP : RIGHT - (BLADES.length - 1 - index) * STRIP;
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(timer);
  }, []);
  return <span>{now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>;
}

function Glyph({ letter }: { letter: string }) {
  return <span className={`glyph glyph-${letter.toLowerCase()}`}>{letter}</span>;
}

export function Shell({
  initial = "libraries",
  content,
  hints = [
    ["Y", "Search"],
    ["B", "Back"],
    ["A", "Select"],
  ],
}: {
  initial?: BladeId;
  content: (id: BladeId) => ReactNode;
  hints?: [string, string][];
}) {
  const [settings] = useSettings();
  const [open, setOpen] = useState(BLADES.indexOf(initial));
  const [art, setArt] = useState<string | null>(null);

  const edge = useCallback((dir: "prev" | "next") => {
    setOpen((cur) => Math.min(BLADES.length - 1, Math.max(0, cur + (dir === "next" ? 1 : -1))));
  }, []);
  const api = useMemo<ShellApi>(() => ({ active: BLADES[open], edge, setArt }), [open, edge]);
  const contentLeft = edgeOf(open, open) + STRIP * 1.9;
  const contentRight = open === BLADES.length - 1 ? LEFT : 100 - edgeOf(open + 1, open) + 1.5;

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
              style={{ left: `${edgeOf(index, open)}vw`, zIndex: 10 + index * 10 }}
              onClick={() => setOpen(index)}
            >
              <span className="blade-label">{BLADE_LABELS[id]}</span>
            </button>
          ))}
        </div>
        <main
          key={BLADES[open]}
          className="panel"
          style={{ left: `${contentLeft}vw`, right: `${contentRight}vw`, zIndex: 15 + open * 10 }}
        >
          <header className="panel-head">
            <h1>{BLADE_TITLES[BLADES[open]]}</h1>
            <div className="status-pill" aria-label="Status">
              <svg className="status-search" viewBox="0 0 24 24" aria-hidden>
                <circle cx="14" cy="10" r="6" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <path
                  d="M9.6 14.4 4 20"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              <span className="status-sep" />
              <span className="status-brand">NeilFlix</span>
              <span className="status-sep" />
              <Clock />
            </div>
          </header>
          <section className="panel-body">{content(BLADES[open])}</section>
          <footer className="panel-foot">
            <span className="kbd-icon" aria-hidden>
              ⌨
            </span>
            <span className="hints">
              {hints.map(([letter, label]) => (
                <span key={letter} className="hint">
                  <Glyph letter={letter} />
                  {label}
                </span>
              ))}
            </span>
          </footer>
        </main>
        <span className="version">NeilFlix Blades</span>
      </div>
    </ShellContext.Provider>
  );
}
