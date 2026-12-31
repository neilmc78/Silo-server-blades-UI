// Added to Silo's pages by nginx: the look switcher. It lives inside the Build card at the
// foot of Silo's admin sidebar, so only admins find it. The choice is a cookie, so it
// changes this browser alone. Blades, XMB and Channels have their own switcher inside the app.
(() => {
  if (window.__neilflixLook) return;
  window.__neilflixLook = true;
  const looks = [
    ["neilflix", "NeilFlix"],
    ["blades", "Blades"],
    ["xmb", "XMB"],
    ["channels", "Channels"],
  ];

  function row() {
    const wrap = document.createElement("div");
    wrap.className = "neilflix-look";
    wrap.setAttribute("role", "group");
    wrap.setAttribute("aria-label", "Look");
    Object.assign(wrap.style, { display: "flex", gap: "4px", marginTop: "8px", flexWrap: "wrap" });
    for (const [look, name] of looks) {
      const on = look === "neilflix";
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = name;
      b.setAttribute("aria-pressed", String(on));
      Object.assign(b.style, {
        font: "600 11px system-ui, sans-serif",
        padding: "3px 9px",
        borderRadius: "999px",
        border: "1px solid currentColor",
        background: on ? "rgba(255,255,255,.14)" : "transparent",
        color: "inherit",
        opacity: on ? "1" : ".7",
        cursor: "pointer",
      });
      b.addEventListener("click", () => {
        if (on) return;
        document.cookie = `neilflix_ui=${look}; path=/; max-age=31536000; SameSite=Lax`;
        location.assign("/blades/");
      });
      wrap.appendChild(b);
    }
    return wrap;
  }

  // Silo's AdminSidebar: <aside data-layout> > nav, then a footer whose first child is the
  // Build card. The sidebar and its phone drawer mount and unmount, so watch for them.
  function place() {
    if (!/^\/admin(\/|$)/.test(location.pathname)) return;
    for (const aside of document.querySelectorAll("aside[data-layout]")) {
      const card = aside.querySelector(":scope > nav + div > div:first-child");
      if (card && !card.querySelector(".neilflix-look")) card.appendChild(row());
    }
  }
  new MutationObserver(place).observe(document.documentElement, { childList: true, subtree: true });
  place();
})();
