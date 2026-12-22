/* =========================================================
   DRAWER MOTION SYSTEM
   GSAP + ScrollTrigger scoped exclusively to #drawerViewport.
   The homepage keeps its native behavior and existing animations.
========================================================= */
(function initDrawerMotionSystem() {
  "use strict";

  const drawer = document.getElementById("sideDrawer");
  const viewport = document.getElementById("drawerViewport");
  if (!drawer || !viewport) return;

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger) {
    console.warn("[DrawerMotion] GSAP or ScrollTrigger did not load. Existing drawer behavior is preserved.");
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  const sections = Array.from(viewport.querySelectorAll(":scope > .block-section"));
  const methodPanel = viewport.querySelector('[data-drawer-panel="method"]');
  const requestsPanel = viewport.querySelector('[data-drawer-panel="requests"]');
  const formatPanel = viewport.querySelector('[data-drawer-panel="format"]');
  const educationPanel = viewport.querySelector('[data-drawer-panel="education"]');
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let refreshFrame = 0;
  let destroyed = false;
  let coreContext = null;
  let formatContext = null;
  const revealedElements = new WeakSet();

  function isCompactMotionViewport() {
    const usesLegacyMobilePresentation =
      document.documentElement.classList.contains("legacy-shared-mobile");
    return usesLegacyMobilePresentation &&
      (window.matchMedia("(max-width: 760px)").matches || viewport.clientHeight <= 520);
  }

  let compactMotionMode = isCompactMotionViewport();

  /*
   * All ScrollTrigger instances created for the information drawer use this
   * scroller. No document/window scroll hijacking or scrollerProxy is used.
   */
  const config = Object.freeze({
    scroller: viewport,
    start: "top 86%",
    end: "bottom 14%",
    scrub: false,
    invalidateOnRefresh: true
  });

  function refresh() {
    if (destroyed || reducedMotionQuery.matches) return;
    ScrollTrigger.refresh();
  }

  function scheduleRefresh() {
    if (destroyed || refreshFrame) return;
    refreshFrame = window.requestAnimationFrame(() => {
      refreshFrame = 0;
      refresh();
    });
  }

  function reveal(targets, trigger, options = {}) {
    const elements = gsap.utils.toArray(targets).filter(Boolean);
    if (!elements.length || !trigger) return;

    const compactMotion = isCompactMotionViewport();
    const requestedY = options.fromY ?? 28;
    const fromY = compactMotion ? Math.min(requestedY, 16) : requestedY;
    const duration = compactMotion
      ? Math.min(options.duration ?? 1.08, 0.9)
      : (options.duration ?? 1.08);
    const stagger = compactMotion
      ? Math.min(options.stagger ?? 0.12, 0.085)
      : (options.stagger ?? 0.12);

    /*
     * Critical anti-flash rule:
     * Never create a from-state for content that is already visible. The old
     * paused fromTo() left such nodes visible until ScrollTrigger entered,
     * then snapped them back to opacity:0/y and played them a second time.
     *
     * Each not-yet-seen element is measured independently. Only elements
     * fully below the drawer viewport are prepared in a hidden state before
     * they can enter the screen. Visible or already-passed elements are left
     * untouched and are never animated again.
     */
    const viewportRect = viewport.getBoundingClientRect();

    elements.forEach((element, index) => {
      if (revealedElements.has(element)) return;

      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const isAlreadyVisibleOrPassed = rect.top < viewportRect.bottom - 1;
      if (isAlreadyVisibleOrPassed) {
        revealedElements.add(element);
        return;
      }

      gsap.set(element, {
        autoAlpha: 0,
        y: fromY
      });

      let played = false;
      ScrollTrigger.create({
        trigger: element,
        scroller: viewport,
        start: () => viewport.clientHeight <= 520
          ? "top bottom-=8px"
          : (options.start ?? config.start),
        once: true,
        invalidateOnRefresh: true,
        onEnter: () => {
          if (played || revealedElements.has(element)) return;
          played = true;
          revealedElements.add(element);
          const currentDelay = viewport.clientHeight <= 520
            ? Math.min(index * stagger, 0.12)
            : index * stagger;
          gsap.to(element, {
            autoAlpha: 1,
            y: 0,
            duration,
            delay: currentDelay,
            ease: options.ease ?? "power3.out",
            overwrite: "auto",
            clearProps: "opacity,visibility,transform"
          });
        }
      });
    });
  }

  function buildCoreScenes() {
    coreContext?.revert();
    coreContext = null;
    if (reducedMotionQuery.matches) return;

    coreContext = gsap.context(() => {
      /* 01 — METHOD: restrained editorial entrance and a slow depth layer. */
      if (methodPanel) {
        const heading = methodPanel.querySelector(".method-amber-heading");
        reveal(
          heading ? heading.querySelectorAll(".method-amber-kicker-row, h1") : [],
          heading,
          { fromY: 20, duration: 1.08, stagger: 0.18, start: "top 88%" }
        );
        const intro = methodPanel.querySelector(".method-amber-intro");
        reveal(intro, intro, { fromY: 20, duration: 1.02, start: "top 87%" });
        const quote = methodPanel.querySelector(".method-amber-quote");
        reveal(quote, quote, { fromY: 18, duration: 1.12, start: "top 86%" });

        const stage = methodPanel.querySelector(".method-dimensions-stage");
        if (stage) {
          const stageInner = stage.querySelector(".method-dimensions-stage-inner");
          reveal(stageInner, stage, { fromY: 26, duration: 1.16, start: "top 88%" });
          const nodes = stage.querySelectorAll(".method-dimensions-node");
          reveal(nodes, stage, {
            fromY: 18,
            duration: 0.98,
            stagger: 0.2,
            start: "top 78%"
          });

          /* The monogram layer moves independently of the floating headings. */
          const monograms = stage.querySelector(".method-dimensions-monograms");
          if (monograms) {
            gsap.fromTo(monograms, { y: 22 }, {
              y: -22,
              ease: "none",
              scrollTrigger: {
                trigger: stage,
                scroller: viewport,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.8,
                invalidateOnRefresh: true
              }
            });
          }
        }
      }

      /* 02 — REQUESTS: the list unfolds in a calm, deliberate sequence. */
      if (requestsPanel) {
        const heading = requestsPanel.querySelector(".requests-monolith-heading");
        reveal(
          heading ? heading.querySelectorAll(".requests-monolith-kicker, h1, p") : [],
          heading,
          { fromY: 20, duration: 1.02, stagger: 0.13, start: "top 88%" }
        );
        const list = requestsPanel.querySelector(".requests-monolith-list");
        reveal(
          list ? list.querySelectorAll(".requests-monolith-item") : [],
          list,
          { fromY: 20, duration: 0.96, stagger: 0.095, start: "top 84%" }
        );
      }

      /* 03 — FORMAT: the section title belongs to the stable scene;
         dynamic accordion entries are managed in their own context below. */
      if (formatPanel) {
        const heading = formatPanel.querySelector(".fw-main-heading");
        reveal(heading, heading, {
          fromY: 22,
          duration: 1.08,
          start: "top 88%"
        });
        const rhythmHeading = formatPanel.querySelector(".fw-rhythm-kicker-wrap");
        reveal(rhythmHeading, rhythmHeading, {
          fromY: 16,
          duration: 0.96,
          start: "top 86%"
        });
      }

      /* 04 — EDUCATION: a measured vertical sequence, row by row. */
      if (educationPanel) {
        const heading = educationPanel.querySelector(".education-editorial-heading");
        reveal(
          heading ? heading.querySelectorAll("h1, .education-editorial-note") : [],
          heading,
          { fromY: 22, duration: 1.08, stagger: 0.17, start: "top 88%" }
        );
        const list = educationPanel.querySelector(".education-monolith-list");
        reveal(
          list ? list.querySelectorAll(".education-monolith-row") : [],
          list,
          { fromY: 24, duration: 1.0, stagger: 0.16, start: "top 84%" }
        );
      }
    }, drawer);
  }

  /*
   * Format entries are rendered again when their accordion state changes.
   * Keep their scene in a separate GSAP context so replaced nodes and their
   * ScrollTriggers are properly reverted before the new DOM is animated.
   */
  function buildFormatScenes() {
    formatContext?.revert();
    formatContext = null;
    if (reducedMotionQuery.matches || !formatPanel) return;

    const container = formatPanel.querySelector("#fw-formats-container");
    if (!container) return;

    formatContext = gsap.context(() => {
      const entries = container.querySelectorAll(".fw-format-entry");
      reveal(entries, container, {
        fromY: 25,
        duration: 1.04,
        stagger: 0.12,
        start: "top 86%"
      });
    }, container);
  }

  function buildScenes() {
    buildCoreScenes();
    buildFormatScenes();
    scheduleRefresh();
  }

  /*
   * The drawer's open/close class changes its geometry. Refresh after that
   * transition; the viewport remains the only scroll source.
   */
  const drawerObserver = new MutationObserver(scheduleRefresh);
  drawerObserver.observe(drawer, {
    attributes: true,
    attributeFilter: ["class"]
  });

  /*
   * Watch structural changes only. The existing reading-position handler
   * toggles section classes on every scroll frame; observing attributes here
   * would cause expensive, unnecessary ScrollTrigger refreshes.
   */
  const mutationObserver = new MutationObserver(records => {
    let formatChanged = false;
    let structureChanged = false;

    records.forEach(record => {
      if (record.type !== "childList") return;
      structureChanged = true;
      if (
        record.target === formatPanel?.querySelector("#fw-formats-container") ||
        formatPanel?.querySelector("#fw-formats-container")?.contains(record.target)
      ) {
        formatChanged = true;
      }
    });

    if (formatChanged) buildFormatScenes();
    if (structureChanged) scheduleRefresh();
  });

  mutationObserver.observe(viewport, {
    subtree: true,
    childList: true
  });

  let resizeObserver = null;
  if ("ResizeObserver" in window) {
    resizeObserver = new ResizeObserver(handleViewportResize);
    resizeObserver.observe(viewport);
    sections.forEach(section => resizeObserver.observe(section));
  }

  function handleViewportResize() {
    const nextMode = isCompactMotionViewport();
    if (nextMode !== compactMotionMode) {
      compactMotionMode = nextMode;
      buildScenes();
      return;
    }
    scheduleRefresh();
  }

  window.addEventListener("resize", handleViewportResize, { passive: true });
  window.addEventListener("load", scheduleRefresh, { once: true });
  document.addEventListener("visibilitychange", scheduleRefresh);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleRefresh).catch(() => {});
  }

  function handleMotionPreference() {
    if (reducedMotionQuery.matches) {
      coreContext?.revert();
      formatContext?.revert();
      coreContext = null;
      formatContext = null;
      ScrollTrigger.getAll().forEach(trigger => {
        if (trigger.scroller === viewport) trigger.kill();
      });
    } else {
      buildScenes();
    }
  }

  if (reducedMotionQuery.addEventListener) {
    reducedMotionQuery.addEventListener("change", handleMotionPreference);
  } else if (reducedMotionQuery.addListener) {
    reducedMotionQuery.addListener(handleMotionPreference);
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    if (refreshFrame) window.cancelAnimationFrame(refreshFrame);
    coreContext?.revert();
    formatContext?.revert();
    resizeObserver?.disconnect();
    mutationObserver.disconnect();
    drawerObserver.disconnect();
    window.removeEventListener("resize", handleViewportResize);
    window.removeEventListener("load", scheduleRefresh);
    document.removeEventListener("visibilitychange", scheduleRefresh);
    if (reducedMotionQuery.removeEventListener) {
      reducedMotionQuery.removeEventListener("change", handleMotionPreference);
    } else if (reducedMotionQuery.removeListener) {
      reducedMotionQuery.removeListener(handleMotionPreference);
    }
    ScrollTrigger.getAll().forEach(trigger => {
      if (trigger.scroller === viewport) trigger.kill();
    });
  }

  window.drawerMotion = Object.freeze({
    gsap,
    ScrollTrigger,
    scroller: viewport,
    sections,
    config,
    refresh,
    scheduleRefresh,
    rebuild: buildScenes,
    destroy
  });

  buildScenes();
  console.info("[DrawerMotion] Editorial motion scenes initialized inside the information drawer.");
})();
