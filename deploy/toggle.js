// Added to Silo's pages by nginx: a small pill that switches this device to Blades.
(() => {
  if (document.getElementById("neilflix-blades-toggle")) return;
  const pill = document.createElement("button");
  pill.id = "neilflix-blades-toggle";
  pill.type = "button";
  pill.textContent = "Blades";
  pill.title = "Switch this device to the Blades look";
  Object.assign(pill.style, {
    position: "fixed", left: "16px", bottom: "16px", zIndex: "2147483000",
    padding: "6px 14px", borderRadius: "999px", border: "1px solid rgba(255,255,255,.35)",
    background: "rgba(20,20,24,.55)", color: "#fff", font: "600 12px system-ui, sans-serif",
    letterSpacing: ".04em", backdropFilter: "blur(12px)", cursor: "pointer", opacity: ".75",
  });
  pill.addEventListener("mouseenter", () => (pill.style.opacity = "1"));
  pill.addEventListener("mouseleave", () => (pill.style.opacity = ".75"));
  pill.addEventListener("click", () => {
    document.cookie = "neilflix_ui=blades; path=/; max-age=31536000; SameSite=Lax";
    location.assign("/blades/");
  });
  // Out of the way while something plays or before anyone signs in.
  const fit = () => {
    const path = location.pathname;
    pill.style.display = /^\/(watch|login|setup|profiles)/.test(path) ? "none" : "block";
  };
  setInterval(fit, 1000);
  fit();
  document.body.appendChild(pill);
})();
