/* Independent homepage palette controls.
   Deliberately separate from script.js so a legacy script error cannot disable themes. */
(() => {
  const root = document.documentElement;
  const content = document.getElementById("developer-panel-content");
  const themePanel = document.getElementById("theme-control-panel");
  const themeTab = document.querySelector('[data-panel-section="theme"]');
  const paletteButtons = Array.from(document.querySelectorAll("[data-theme-choice]"));
  if (!content || !themePanel || !themeTab || !paletteButtons.length) return;

  const palettes = {
    ivory: { bg: "#F8F3EC", left: "#F8F3EC", deep: "#F1E8DD", right: "#EADCC8", transition: "#F0EBE3", surface: "#F1E8DD", text: "#393531", muted: "#77766D", accent: "#7F4628", accentText: "#FFFFFF", line: "#C9BFB2" },
    taupe: { bg: "#E9E1D7", left: "#E9E1D7", deep: "#DCD0C2", right: "#EADCC8", transition: "#DED5C9", surface: "#DCD0C2", text: "#393632", muted: "#777168", accent: "#7F4628", accentText: "#FFFFFF", line: "#BDB2A5" },
    sage:  { bg: "#E7E8DF", left: "#E7E8DF", deep: "#D7DCCF", right: "#F3EAE1", transition: "#E3E5DA", surface: "#D7DCCF", text: "#363A34", muted: "#72786D", accent: "#7F4628", accentText: "#FFFFFF", line: "#B9BEB1" },
    olive: { bg: "#D8D8CD", left: "#D8D8CD", deep: "#C4C8B9", right: "#EADCC8", transition: "#D9DCCF", surface: "#C4C8B9", text: "#30342F", muted: "#656C60", accent: "#7F4628", accentText: "#FFFFFF", line: "#AEB2A5" }
  };

  function applyPalette(name) {
    const palette = palettes[name] || palettes.ivory;
    root.dataset.theme = name in palettes ? name : "ivory";
    Object.entries(palette).forEach(([key, value]) => root.style.setProperty(key === "transition" ? "--hero-transition-color" : "--theme-" + ({left:"left",deep:"left-deep",right:"right",accentText:"accent-text"}[key] || key), value));
    if (document.body) {
      document.body.style.removeProperty("background");
      document.body.style.setProperty("color", palette.text, "important");
    }
    paletteButtons.forEach(button => {
      const active = button.dataset.themeChoice === root.dataset.theme;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", palette.bg);
    try { localStorage.setItem("psychologistHomepageTheme", root.dataset.theme); } catch (error) {}
  }

  function toggleThemePanel() {
    const wasOpen = !content.hidden && !themePanel.hidden;
    document.querySelectorAll("#developer-panel-content > [id$='-control-panel']").forEach(panel => {
      panel.hidden = true;
      panel.style.display = "";
    });
    document.querySelectorAll("#developer-panel .developer-panel-tab").forEach(tab => {
      tab.classList.remove("active");
      tab.setAttribute("aria-expanded", "false");
    });
    if (wasOpen) {
      content.hidden = true;
      content.style.display = "none";
      return;
    }
    content.hidden = false;
    content.style.display = "block";
    themePanel.hidden = false;
    themePanel.style.display = "block";
    themeTab.classList.add("active");
    themeTab.setAttribute("aria-expanded", "true");
  }

  themeTab.addEventListener("click", toggleThemePanel);
  paletteButtons.forEach(button => {
    button.addEventListener("click", () => applyPalette(button.dataset.themeChoice));
  });

  let initial = "ivory";
  try {
    const saved = localStorage.getItem("psychologistHomepageTheme");
    if (saved && Object.prototype.hasOwnProperty.call(palettes, saved)) initial = saved;
  } catch (error) {}
  applyPalette(initial);
})();