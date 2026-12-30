import { useEffect, useState } from "react";

import type { Settings } from "./settings";

/** Behind everything: the selected title's art, moving colour blobs, or plain. */
export function Background({ settings, art }: { settings: Settings; art: string | null }) {
  // Two layers cross-fade, so art changes without a flash.
  const [layers, setLayers] = useState<[string | null, string | null]>([art, null]);
  const [front, setFront] = useState(0);
  useEffect(() => {
    if (settings.background !== "art" || !art || art === layers[front]) return;
    const timer = setTimeout(() => {
      const back = front === 0 ? 1 : 0;
      setLayers((cur) => {
        const next = [...cur] as [string | null, string | null];
        next[back] = art;
        return next;
      });
      setFront(back);
    }, 150);
    return () => clearTimeout(timer);
  }, [art, settings.background, front, layers]);

  if (settings.background === "plain") return <div className="bg bg-plain" />;
  if (settings.background === "blobs" || !layers.some(Boolean)) {
    return (
      <div className={`bg bg-blobs blobs-${settings.blobs}`} data-testid="blobs">
        <i />
        <i />
        <i />
      </div>
    );
  }
  return (
    <div className="bg bg-art">
      {layers.map((url, i) => (
        <div
          key={i}
          className="bg-art-layer"
          style={{
            backgroundImage: url ? `url("${url}")` : undefined,
            opacity: i === front ? 1 : 0,
          }}
        />
      ))}
    </div>
  );
}
