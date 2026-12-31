import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useInput } from "../shell/input";
import { itemUrl } from "../silo/catalog";
import { createRequest, type RequestResult, requestStatus, tmdbImage } from "../silo/requests";

/** One title from Discover: what it is, whether you have it, and a button to ask for it. */
export function TitleSheet({
  result,
  requested,
  onRequested,
  onClose,
}: {
  result: RequestResult;
  requested: boolean;
  onRequested: () => void;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const status = requestStatus(result, requested);
  const action = useRef<HTMLButtonElement>(null);
  useEffect(() => action.current?.focus(), []);
  useInput((a) => a === "back" && onClose());

  const ask = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await createRequest(result);
      onRequested();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const inLibrary = result.availability === "available" && result.library_content_id;
  const poster = tmdbImage(result.poster_path, "w342");

  // On document.body: the animated panel would otherwise be what "fixed" means.
  return createPortal(
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-label={result.title}
        onClick={(e) => e.stopPropagation()}
      >
        {poster ? <img className="sheet-poster" src={poster} alt="" /> : <div />}
        <div className="sheet-text">
          <h2>
            {result.title}
            {result.year ? <span className="sheet-year"> {result.year}</span> : null}
          </h2>
          <p className="sheet-kind">{result.media_type === "movie" ? "Film" : "Series"}</p>
          {status.label && <p className="sheet-status">{status.label}</p>}
          {result.overview && <p className="sheet-overview">{result.overview}</p>}
          {failed && <p className="sheet-error">That request didn't go through. Try again.</p>}
          <div className="sheet-actions">
            {inLibrary ? (
              <button
                ref={action}
                type="button"
                className="primary-button"
                onClick={() =>
                  location.assign(
                    itemUrl({ content_id: result.library_content_id!, title: result.title }),
                  )
                }
              >
                Open
              </button>
            ) : status.canRequest ? (
              <button
                ref={action}
                type="button"
                className="primary-button"
                disabled={busy}
                onClick={() => void ask()}
              >
                {busy ? "Requesting…" : "Request"}
              </button>
            ) : null}
            <button type="button" className="text-button" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
