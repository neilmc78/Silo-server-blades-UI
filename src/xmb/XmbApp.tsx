import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { type ShellApi, ShellContext } from "../shell/context";
import { userLibraries } from "../silo/catalog";
import { useAsync } from "../silo/useAsync";
import { Icon, type IconName, libraryIcon } from "./icons";
import { LibraryMenu } from "./LibraryMenu";
import { DiscoverList, NewList, ProfilesList, SearchList, SettingsList } from "./lists";
import { useXmbSettings } from "./settings";
import { Wave } from "./Wave";

type Category = { id: string; label: string; icon: IconName };

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="xmb-clock">
      <span>{now.toLocaleDateString([], { day: "numeric", month: "numeric" })}</span>
      <b>{now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</b>
    </div>
  );
}

function List({ category, active }: { category: Category; active: boolean }) {
  if (category.id.startsWith("lib:"))
    return <LibraryMenu id={category.id.slice(4)} name={category.label} active={active} />;
  switch (category.id) {
    case "profiles":
      return <ProfilesList active={active} />;
    case "settings":
      return <SettingsList active={active} />;
    case "discover":
      return <DiscoverList active={active} />;
    case "search":
      return <SearchList active={active} />;
    default:
      return <NewList active={active} />;
  }
}

/** The XMB look: categories across, the chosen one's items down. */
export function XmbApp() {
  const [settings] = useXmbSettings();
  const libraries = useAsync(userLibraries, []);
  const categories = useMemo<Category[]>(
    () => [
      { id: "profiles", label: "Profiles", icon: "profiles" },
      { id: "settings", label: "Settings", icon: "settings" },
      { id: "new", label: "What's New", icon: "new" },
      ...(libraries.data ?? []).map((lib) => ({
        id: `lib:${lib.id}`,
        label: lib.name,
        icon: libraryIcon(lib.type),
      })),
      { id: "discover", label: "Discover", icon: "discover" },
      { id: "search", label: "Search", icon: "search" },
    ],
    [libraries.data],
  );
  const [selected, setSelected] = useState("new");
  const [visited, setVisited] = useState<Set<string>>(() => new Set(["new"]));
  const index = Math.max(
    0,
    categories.findIndex((c) => c.id === selected),
  );

  const select = useCallback((id: string) => {
    setSelected(id);
    setVisited((cur) => (cur.has(id) ? cur : new Set(cur).add(id)));
  }, []);
  const edge = useCallback(
    (dir: "prev" | "next") => {
      const next = Math.min(categories.length - 1, Math.max(0, index + (dir === "next" ? 1 : -1)));
      select(categories[next].id);
    },
    [categories, index, select],
  );
  // Lists move focus with useGridFocus; running off either side changes category.
  const shell = useMemo<ShellApi>(() => ({ active: "new", edge, setArt: () => {} }), [edge]);

  // A sideways swipe across the bar moves one category per swipe.
  const swipe = useRef<number | null>(null);
  // A swipe ends in a click on the tab it ended on; that click must not undo the swipe.
  const swiped = useRef(false);

  return (
    <ShellContext.Provider value={shell}>
      <div className="xmb" style={{ "--at": index } as CSSProperties}>
        <Wave settings={settings} />
        <Clock />
        <nav
          className="xmb-bar"
          role="tablist"
          aria-label="Categories"
          onPointerDown={(e) => {
            swipe.current = e.clientX;
          }}
          onPointerUp={(e) => {
            if (swipe.current === null) return;
            const dx = e.clientX - swipe.current;
            swipe.current = null;
            swiped.current = Math.abs(dx) > 40;
            if (swiped.current) edge(dx < 0 ? "next" : "prev");
          }}
        >
          <div className="xmb-track">
            {categories.map((category, i) => (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-label={category.label}
                aria-selected={i === index}
                className={`xmb-cat${i === index ? " xmb-cat-on" : ""}`}
                onClick={() => {
                  if (swiped.current) swiped.current = false;
                  else select(category.id);
                }}
              >
                <Icon name={category.icon} />
                <span className="xmb-cat-label">{category.label}</span>
              </button>
            ))}
          </div>
        </nav>
        <main className="xmb-body">
          {categories
            .filter((category) => visited.has(category.id))
            .map((category) => (
              <section
                key={category.id}
                className="xmb-panel"
                hidden={category.id !== selected}
                aria-label={category.label}
              >
                <List category={category} active={category.id === selected} />
              </section>
            ))}
        </main>
      </div>
    </ShellContext.Provider>
  );
}
