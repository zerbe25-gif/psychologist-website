/* FIRST VISIT — soft reveal for the home page.
   The reveal is independent of page assets and image loading. */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains("initial-load-pending")) return;

  let started = false;
  const startReveal = () => {
    if (started) return;
    started = true;
    window.requestAnimationFrame(() => {
      root.classList.add("initial-load-reveal");
      root.classList.remove("initial-load-pending");
      window.setTimeout(() => {
        root.classList.remove("initial-load-reveal");
      }, 1250);
    });
  };

  startReveal();
})();
