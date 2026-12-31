// Added to Silo's pages by nginx: the look switcher, a small button that opens a menu of
// NeilFlix, Blades and XMB. Blades and XMB have the same button inside the app.
(() => {
  if (document.getElementById("neilflix-look")) return;
  const looks = [
    ["neilflix", "NeilFlix"],
    ["blades", "Blades"],
    ["xmb", "XMB"],
  ];
  const root = document.createElement("div");
  root.id = "neilflix-look";
  Object.assign(root.style, {
    position: "fixed", left: "16px", bottom: "16px", zIndex: "2147483000",
    display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "6px",
    font: "600 12px system-ui, sans-serif", letterSpacing: ".04em",
  });
  const glass = {
    border: "1px solid rgba(255,255,255,.35)", background: "rgba(20,20,24,.7)", color: "#fff",
    backdropFilter: "blur(12px)", cursor: "pointer", font: "inherit",
  };

  const menu = document.createElement("div");
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", "Look");
  Object.assign(menu.style, { ...glass, display: "none", flexDirection: "column", borderRadius: "10px", padding: "4px", cursor: "default" });
  for (const [look, name] of looks) {
    const item = document.createElement("button");
    item.type = "button";
    item.setAttribute("role", "menuitemradio");
    item.setAttribute("aria-checked", String(look === "neilflix"));
    item.textContent = name;
    Object.assign(item.style, { ...glass, border: "0", background: look === "neilflix" ? "rgba(255,255,255,.15)" : "transparent", padding: "8px 16px", borderRadius: "6px", textAlign: "left" });
    item.addEventListener("click", () => {
      if (look === "neilflix") return (menu.style.display = "none");
      document.cookie = `neilflix_ui=${look}; path=/; max-age=31536000; SameSite=Lax`;
      location.assign("/blades/");
    });
    menu.appendChild(item);
  }

  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "NeilFlix";
  button.setAttribute("aria-label", "Look: NeilFlix");
  button.setAttribute("aria-haspopup", "menu");
  Object.assign(button.style, { ...glass, padding: "6px 14px", borderRadius: "999px", opacity: ".8" });
  button.addEventListener("click", () => {
    menu.style.display = menu.style.display === "none" ? "flex" : "none";
  });
  document.addEventListener("pointerdown", (e) => {
    if (!root.contains(e.target)) menu.style.display = "none";
  });

  root.append(menu, button);
  // Out of the way while something plays or before anyone signs in.
  const fit = () => {
    root.style.display = /^\/(watch|login|setup|profiles)/.test(location.pathname) ? "none" : "flex";
  };
  setInterval(fit, 1000);
  fit();
  document.body.appendChild(root);
})();
