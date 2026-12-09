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
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let refreshFrame = 0;
  let destroyed = false;

  /*
   * All ScrollTrigger instances created for the information drawer must use
   * this scroller. No document/window scroll hijacking or scrollerProxy.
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

  /*
   * The drawer contains dynamically rendered format entries and expandable
   * content. Observe geometry changes so future scroll-linked scenes retain
   * correct start/end positions after those elements are rendered or opened.
   */
  let resizeObserver = null;
  if ("ResizeObserver" in window) {
    resizeObserver = new ResizeObserver(scheduleRefresh);
    resizeObserver.observe(viewport);
    sections.forEach(section => resizeObserver.observe(section));
  }

  const mutationObserver = new MutationObserver(records => {
    const relevant = records.some(record => {
      if (record.type === "childList") return true;
      return record.type === "attributes" &&
        (record.attributeName === "class" || record.attributeName === "hidden");
    });
    if (relevant) scheduleRefresh();
  });

  mutationObserver.observe(viewport, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["class", "hidden"]
  });

  window.addEventListener("resize", scheduleRefresh, { passive: true });
  window.addEventListener("load", scheduleRefresh, { once: true });
  document.addEventListener("visibilitychange", scheduleRefresh);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleRefresh).catch(() => {});
  }

  /*
   * Reduced-motion users retain the complete content and native scrolling.
   * The animation scenes are added in the next implementation stage.
   */
  function handleMotionPreference() {
    if (reducedMotionQuery.matches) {
      ScrollTrigger.getAll().forEach(trigger => {
        if (viewport.contains(trigger.trigger) || trigger.scroller === viewport) {
          trigger.kill();
        }
      });
    } else {
      scheduleRefresh();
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
    resizeObserver?.disconnect();
    mutationObserver.disconnect();
    window.removeEventListener("resize", scheduleRefresh);
    window.removeEventListener("load", scheduleRefresh);
    document.removeEventListener("visibilitychange", scheduleRefresh);
    if (reducedMotionQuery.removeEventListener) {
      reducedMotionQuery.removeEventListener("change", handleMotionPreference);
    } else if (reducedMotionQuery.removeListener) {
      reducedMotionQuery.removeListener(handleMotionPreference);
    }
    ScrollTrigger.getAll().forEach(trigger => {
      if (viewport.contains(trigger.trigger) || trigger.scroller === viewport) {
        trigger.kill();
      }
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
    destroy
  });

  scheduleRefresh();
  console.info("[DrawerMotion] Scoped scroll system ready for the information drawer.");
})();
