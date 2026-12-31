import { type CSSProperties, useEffect, useState } from "react";

import { hueFor, type XmbSettings } from "./settings";

function prefersLessMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// One ribbon: a soft sine band two screens wide, so sliding it by one screen loops.
function ribbon(amplitude: number, phase: number, thickness: number): string {
  const points: string[] = [];
  for (let x = 0; x <= 2400; x += 40) {
    points.push(`${x},${300 + amplitude * Math.sin((x / 1200) * 2 * Math.PI * 2 + phase)}`);
  }
  const back = points
    .slice()
    .reverse()
    .map((p) => {
      const [x, y] = p.split(",").map(Number);
      return `${x},${y + thickness + 10 * Math.sin(x / 300 + phase)}`;
    });
  return `M${points.join(" L")} L${back.join(" L")} Z`;
}

/** The glowing ribbons behind the XMB, in the chosen colour. */
export function Wave({ settings }: { settings: XmbSettings }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (settings.colour !== "time") return;
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, [settings.colour]);
  const moving = settings.motion && !prefersLessMotion();
  const hue = hueFor(settings.colour, now);

  return (
    <div
      className={`wave ${moving ? "wave-moving" : "wave-still"}`}
      style={{ "--hue": hue } as CSSProperties}
      aria-hidden
    >
      <svg className="wave-ribbons" viewBox="0 0 1200 600" preserveAspectRatio="none">
        <path className="ribbon ribbon-1" d={ribbon(70, 0, 26)} />
        <path className="ribbon ribbon-2" d={ribbon(50, 1.7, 14)} />
        <path className="ribbon ribbon-3" d={ribbon(90, 3.4, 6)} />
      </svg>
    </div>
  );
}
