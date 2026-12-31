import { useEffect } from "react";

import { useShell } from "../shell/context";
import { useGridFocus } from "../shell/useGridFocus";
import { type CatalogItem, homeSections, itemUrl, playUrl } from "../silo/catalog";
import { useAsync } from "../silo/useAsync";
import { PosterTile } from "../ui/PosterTile";
import { DragRow } from "../ui/useDragScroll";
import { Status } from "../ui/Status";

/** The profile's Silo Home sections, one row each. */
export function WhatsNew() {
  const state = useAsync(homeSections, []);
  const sections = (state.data ?? []).filter((s) => (s.items?.length ?? 0) > 0);
  const rows = sections.map((s) => s.items!.length);
  const at = (row: number, col: number): CatalogItem | undefined => sections[row]?.items?.[col];
  const { at: focus, isFocused } = useGridFocus(rows, {
    onSelect: ({ row, col }) => location.assign(itemUrl(at(row, col)!)),
    onPlay: ({ row, col }) => location.assign(playUrl(at(row, col)!)),
  });
  const { setArt } = useShell();
  const focusedItem = at(focus.row, focus.col);
  const focusedArt = focusedItem?.backdrop_url ?? null;
  useEffect(() => setArt(focusedArt), [focusedArt, setArt]);

  const status = <Status state={state} empty="Nothing here yet" isEmpty={sections.length === 0} />;
  if (state.error || sections.length === 0) return status;
  return (
    <div className="scroll">
      {sections.map((section, row) => (
        <div key={section.id}>
          <h2 className="row-title">{section.title}</h2>
          <DragRow className="row">
            {section.items!.map((item, col) => (
              <PosterTile
                key={item.content_id}
                item={item}
                focused={isFocused(row, col)}
                onClick={() => location.assign(itemUrl(item))}
              />
            ))}
          </DragRow>
        </div>
      ))}
    </div>
  );
}
