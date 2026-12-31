const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");
const baseURL = process.env.SITE_URL;
const chromePath = process.env.CHROME_PATH;
const outputDir = path.resolve("browser-interaction-results");
if (!baseURL || !chromePath) throw new Error("SITE_URL and CHROME_PATH are required.");
fs.mkdirSync(outputDir, { recursive: true });
const results = [];
const failures = [];
let browser;

async function test(name, fn) {
  const started = Date.now();
  try { await fn(); results.push({ name, status: "passed", durationMs: Date.now() - started }); console.log("PASS " + name); }
  catch (error) { failures.push({ name, message: error.message, stack: error.stack }); results.push({ name, status: "failed", message: error.message }); console.error("FAIL " + name + ": " + error.message); }
}
async function pageFor(reducedMotion = "no-preference", viewport = { width: 1440, height: 1000 }, userAgent) {
  const context = await browser.newContext({ viewport, reducedMotion, ...(userAgent ? { userAgent } : {}) });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on("pageerror", error => failures.push({ name: "uncaught page error", message: error.message }));
  await page.goto(baseURL, { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  return { context, page };
}
async function touchSwipe(page, start, end, steps = 8) {
  const session = await page.context().newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: start.x, y: start.y, id: 1, radiusX: 2, radiusY: 2, force: 1 }]
  });
  for (let index = 1; index <= steps; index++) {
    const progress = index / steps;
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{
        x: start.x + (end.x - start.x) * progress,
        y: start.y + (end.y - start.y) * progress,
        id: 1, radiusX: 2, radiusY: 2, force: 1
      }]
    });
    await page.waitForTimeout(18);
  }
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await session.detach();
}
async function opened(page, selector) {
  await page.waitForFunction(sel => document.querySelector(sel)?.getAttribute("aria-hidden") === "false", selector);
}
async function closed(page, selector) {
  await page.waitForFunction(sel => document.querySelector(sel)?.getAttribute("aria-hidden") === "true", selector);
}
async function focused(locator) { return locator.evaluate(el => el === document.activeElement); }
async function focusables(page, selector) {
  return page.locator(selector).evaluate(root => Array.from(root.querySelectorAll(
    'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
  )).filter(el => !el.hidden && el.getAttribute("aria-hidden") !== "true" && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden").length);
}
async function waitVisible(page, selector) {
  await page.waitForFunction(sel => {
    const el = document.querySelector(sel);
    return el && getComputedStyle(el).visibility === "visible" && el.getBoundingClientRect().width > 0;
  }, selector);
}
async function clickBackdropOutside(page, backdropSelector, modalSelector) {
  const point = await page.locator(modalSelector).evaluate(modal => {
    const rect = modal.getBoundingClientRect();
    const x = rect.right + 12 < window.innerWidth ? Math.ceil(rect.right + 12) : 8;
    const y = Math.max(8, Math.min(window.innerHeight - 8, Math.round(window.innerHeight / 2)));
    return { x, y };
  });
  const target = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id || null, point);
  assert.equal(target, backdropSelector.replace("#", ""), "chosen click point should hit the backdrop, not the dialog");
  await page.mouse.click(point.x, point.y);
}

(async () => {
  browser = await chromium.launch({ headless: true, executablePath: chromePath, args: ["--no-sandbox"] });

  await test("Drawer keyboard trap, Escape and focus restoration", async () => {
    const { context, page } = await pageFor();
    const opener = page.locator('[data-drawer-open="method"]').first();
    await opener.click(); await opened(page, "#sideDrawer");
    const close = page.locator("#drawerClose");
    assert.equal(await focused(close), true, "drawer should focus close button");
    const items = await focusables(page, "#sideDrawer");
    assert.ok(items >= 3, "drawer should have keyboard controls");
    await page.locator("#sideDrawer").evaluate(root => {
      const nodes = Array.from(root.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'))
        .filter(el => !el.hidden && el.getAttribute("aria-hidden") !== "true" && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
      nodes[nodes.length - 1].focus();
    });
    await page.keyboard.press("Tab");
    assert.equal(await focused(close), true, "Tab should wrap to first drawer control");
    await page.keyboard.press("Shift+Tab");
    const wrappedBack = await page.locator("#sideDrawer").evaluate(root => {
      const nodes = Array.from(root.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'))
        .filter(el => !el.hidden && el.getAttribute("aria-hidden") !== "true" && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
      return nodes[nodes.length - 1] === document.activeElement;
    });
    assert.equal(wrappedBack, true, "Shift+Tab should wrap to last drawer control");
    await page.keyboard.press("Escape"); await closed(page, "#sideDrawer");
    assert.equal(await focused(opener), true, "Escape should return focus to drawer opener");
    await context.close();
  });

  await test("Mobile navigation fills its shell and remains open when its surface is tapped", async () => {
    const { context, page } = await pageFor("no-preference", { width: 390, height: 844 }, "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1");
    const opener = page.locator(".menu-toggle").first();
    await opener.click();
    await page.waitForFunction(() => document.querySelector("#drawerMenu")?.classList.contains("is-open"));
    const geometry = await page.locator("#drawerMenu .drawer").evaluate(drawer => {
      const rect = drawer.getBoundingClientRect();
      const shell = document.querySelector("#phoneShell").getBoundingClientRect();
      return { drawerWidth: rect.width, shellWidth: shell.width, x: Math.round(rect.left + 8), y: Math.round(rect.top + rect.height / 2) };
    });
    assert.ok(Math.abs(geometry.drawerWidth - geometry.shellWidth) < 1, "mobile navigation should fill the phone shell");
    await page.mouse.click(geometry.x, geometry.y);
    assert.equal(await page.locator("#drawerMenu").evaluate(el => el.classList.contains("is-open")), true, "tapping the drawer surface should not close mobile navigation");
    await page.locator("#drawerMenu .close-button").click();
    assert.equal(await page.locator("#drawerMenu").evaluate(el => el.classList.contains("is-open")), false, "close control should dismiss mobile navigation");
    await context.close();
  });

  await test("Drawer survives viewport and orientation changes", async () => {
    const { context, page } = await pageFor();
    await page.locator('[data-drawer-open="format"]').first().click(); await opened(page, "#sideDrawer");
    for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 768, height: 1024 }, { width: 1280, height: 720 }]) {
      await page.setViewportSize(size);
      await page.evaluate(() => window.dispatchEvent(new Event("orientationchange")));
      await page.waitForTimeout(120);
      assert.equal(await page.locator("#sideDrawer").getAttribute("aria-hidden"), "false", "drawer should stay open after viewport change");
      const box = await page.locator("#drawerViewport").boundingBox();
      assert.ok(box && box.width > 0 && box.height > 0, "drawer viewport should remain measurable");
      assert.equal(await page.locator("#sideDrawer [data-drawer-tab]").count(), 4, "all drawer tabs should remain present");
    }
    await page.keyboard.press("Escape"); await context.close();
  });

  await test("Each homepage capsule traps keyboard focus and restores it on Escape", async () => {
    const { context, page } = await pageFor();
    const cases = [
      { id: "#costModal", opener: "[data-cost-open]" },
      { id: "#contactsModal", opener: "[data-contacts-open]" },
      { id: "#appointmentModal", opener: "[data-appointment-open]" }
    ];
    for (const item of cases) {
      const opener = page.locator(item.opener).first();
      await opener.click({ force: true }); await opened(page, item.id); await waitVisible(page, item.id);
      const nodes = await focusables(page, item.id);
      assert.ok(nodes >= 2, item.id + " should expose keyboard controls");
      await page.locator(item.id).evaluate(root => {
        const nodes = Array.from(root.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'))
          .filter(el => !el.hidden && el.getAttribute("aria-hidden") !== "true" && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
        nodes[nodes.length - 1].focus();
      });
      await page.keyboard.press("Tab");
      const wrapped = await page.locator(item.id).evaluate(root => {
        const nodes = Array.from(root.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'))
          .filter(el => !el.hidden && el.getAttribute("aria-hidden") !== "true" && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
        return nodes[0] === document.activeElement;
      });
      assert.equal(wrapped, true, item.id + " should wrap Tab from last to first");
      await page.keyboard.press("Escape"); await closed(page, item.id);
      assert.equal(await focused(opener), true, item.id + " should restore focus to opener");
    }
    await context.close();
  });

  await test("Each homepage capsule closes by backdrop and restores focus", async () => {
    const { context, page } = await pageFor();
    for (const item of [
      { id: "#costModal", opener: "[data-cost-open]" },
      { id: "#contactsModal", opener: "[data-contacts-open]" },
      { id: "#appointmentModal", opener: "[data-appointment-open]" }
    ]) {
      const opener = page.locator(item.opener).first();
      await opener.click({ force: true }); await opened(page, item.id); await waitVisible(page, item.id);
      await clickBackdropOutside(page, "#costBackdrop", item.id);
      await closed(page, item.id);
      assert.equal(await focused(opener), true, item.id + " backdrop close should restore focus");
    }
    await context.close();
  });

  await test("Rapid cost-to-appointment dialog handoff preserves original focus target", async () => {
    const { context, page } = await pageFor();
    const opener = page.locator("[data-cost-open]").first();
    await opener.click({ force: true }); await opened(page, "#costModal"); await waitVisible(page, "#costModal");
    const handoff = page.locator("#costModal [data-cost-method]").first();
    assert.ok(await handoff.count(), "cost modal should contain appointment handoff");
    await handoff.scrollIntoViewIfNeeded();
    await handoff.click();
    await opened(page, "#appointmentModal"); await waitVisible(page, "#appointmentModal"); await closed(page, "#costModal");
    await page.keyboard.press("Escape"); await closed(page, "#appointmentModal");
    assert.equal(await focused(opener), true, "closing after handoff should restore original opener focus");
    await context.close();
  });

  await test("Articles modal Escape close restores focus", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on("pageerror", error => failures.push({ name: "articles page error", message: error.message }));
    await page.goto(new URL("articles.html", baseURL).toString(), { waitUntil: "domcontentloaded" });
    const opener = page.locator("[data-open-article]").first();
    assert.ok(await opener.count(), "article opener should exist");
    await opener.click();
    await page.waitForFunction(() => document.querySelector("#articleModal")?.getAttribute("aria-hidden") === "false");
    await page.waitForFunction(() => document.querySelector("#articleModal")?.classList.contains("content-visible"));
    const closeControl = page.locator("#articleModalClose");
    assert.equal(await focused(closeControl), false, "article modal should open without programmatically focusing the close control");
    await page.keyboard.press("Tab");
    assert.equal(await focused(closeControl), true, "first Tab should move focus to the close control");
    const fontBefore = await page.locator("#modalBody").evaluate(el => getComputedStyle(el).fontSize);
    await page.locator("#articleFontIncrease").click();
    const fontAfter = await page.locator("#modalBody").evaluate(el => getComputedStyle(el).fontSize);
    assert.notEqual(fontAfter, fontBefore, "font-size control should increase article text");
    assert.equal(await page.locator("#articleFontSize").textContent(), "16 px", "font-size indicator should show the selected size");
    const toolsPanel = page.locator(".article-reading-tools");
    await page.locator("#modalScrollArea").evaluate(el => { el.scrollTop = 500; });
    await page.waitForTimeout(100);
    const stickyTopOne = (await toolsPanel.boundingBox()).y;
    await page.locator("#modalScrollArea").evaluate(el => { el.scrollTop = 700; });
    await page.waitForTimeout(100);
    const stickyTopTwo = (await toolsPanel.boundingBox()).y;
    assert.ok(Math.abs(stickyTopOne - stickyTopTwo) < 3, "reading controls should remain sticky while the article scrolls");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.querySelector("#articleModal")?.getAttribute("aria-hidden") === "true");
    assert.equal(await focused(opener), true, "Escape should restore article-card focus");
    await context.close();
  });

  await test("Articles modal backdrop close restores focus", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on("pageerror", error => failures.push({ name: "articles backdrop page error", message: error.message }));
    await page.goto(new URL("articles.html", baseURL).toString(), { waitUntil: "domcontentloaded" });
    const opener = page.locator("[data-open-article]").first();
    await opener.click();
    await page.waitForFunction(() => document.querySelector("#articleModal")?.classList.contains("content-visible"));
    await page.evaluate(() => {
      window.__articleBackdropClicks = 0;
      document.querySelector("#articleBackdrop").addEventListener("click", () => { window.__articleBackdropClicks += 1; });
    });
    await clickBackdropOutside(page, "#articleBackdrop", "#articleModal");
    await page.waitForFunction(() => window.__articleBackdropClicks === 1);
    await page.waitForFunction(() => document.querySelector("#articleModal")?.getAttribute("aria-hidden") === "true");
    assert.equal(await focused(opener), true, "backdrop close should restore article-card focus");
    await context.close();
  });

  await test("Reduced motion disables drawer ScrollTriggers and GSAP motion", async () => {
    const { context, page } = await pageFor("reduce");
    assert.equal(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), true);
    await page.waitForFunction(() => Boolean(window.ScrollTrigger));
    const count = await page.evaluate(() => {
      const viewport = document.querySelector("#drawerViewport");
      return window.ScrollTrigger.getAll().filter(trigger => trigger.scroller === viewport).length;
    });
    assert.equal(count, 0, "reduced motion should prevent drawer ScrollTriggers");
    const transitionDurations = await page.evaluate(() => {
      const seconds = value => Math.max(...value.split(",").map(part => part.trim().endsWith("ms") ? parseFloat(part) / 1000 : parseFloat(part)));
      return {
        drawer: seconds(getComputedStyle(document.querySelector("#sideDrawer")).transitionDuration),
        backdrop: seconds(getComputedStyle(document.querySelector("#drawerBackdrop")).transitionDuration)
      };
    });
    assert.ok(transitionDurations.drawer <= 0.0001, "drawer CSS transitions should be effectively disabled under reduced motion: " + JSON.stringify(transitionDurations));
    assert.ok(transitionDurations.backdrop <= 0.0001, "backdrop CSS transitions should be effectively disabled under reduced motion: " + JSON.stringify(transitionDurations));
    await page.locator('[data-drawer-open="method"]').first().click(); await opened(page, "#sideDrawer");
    await page.waitForTimeout(150);
    const animations = await page.evaluate(() => {
      const drawer = document.querySelector("#sideDrawer");
      return window.gsap.globalTimeline.getChildren(true, true, true).filter(animation =>
        animation.targets && animation.targets().some(target => target instanceof Element && (target === drawer || drawer.contains(target)))).length;
    });
    assert.equal(animations, 0, "drawer should not run GSAP animations under reduced motion");
    await context.close();
  });

  await test("Articles modal remains keyboard-operable under reduced motion", async () => {
    const { context, page } = await pageFor("reduce");
    await page.goto(new URL("articles.html", baseURL).toString(), { waitUntil: "domcontentloaded" });
    const opener = page.locator("[data-open-article]").first();
    await opener.click();
    await page.waitForFunction(() => document.querySelector("#articleModal")?.classList.contains("content-visible"));
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.querySelector("#articleModal")?.getAttribute("aria-hidden") === "true");
    assert.equal(await focused(opener), true, "reduced-motion close should restore focus");
    await context.close();
  });

  await test("Phone-only routing keeps desktop and tablets on the browser site", async () => {
    const phoneContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
    });
    const phonePage = await phoneContext.newPage();
    await phonePage.goto(baseURL, { waitUntil: "domcontentloaded" });
    await phonePage.waitForURL(url => url.pathname.endsWith('/mobile/'));
    assert.ok(phonePage.url().endsWith("/mobile/"), "iPhone should be routed to the isolated mobile page");
    await phoneContext.close();

    const desktopContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const desktopPage = await desktopContext.newPage();
    await desktopPage.goto(baseURL, { waitUntil: "domcontentloaded" });
    assert.ok(!desktopPage.url().endsWith("/mobile/"), "non-phone browser should not be routed based only on viewport width");
    await desktopContext.close();

    const tabletContext = await browser.newContext({
      viewport: { width: 820, height: 1180 },
      userAgent: "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
    });
    const tabletPage = await tabletContext.newPage();
    await tabletPage.goto(baseURL, { waitUntil: "domcontentloaded" });
    assert.ok(!tabletPage.url().endsWith("/mobile/"), "iPad should remain on the browser/tablet site");
    await tabletContext.close();
  });

  await test("Mobile first-screen upward swipe advances once and does not leave touch scrolling locked", async () => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(new URL("mobile/", baseURL).toString(), { waitUntil: "domcontentloaded" });
    const flow = page.locator("#mainFlow");
    await page.waitForFunction(() => document.querySelector("#screen-1") && document.querySelector("#screen-2"));
    const first = await page.locator("#screen-1").boundingBox();
    assert.ok(first && first.height > 300, "first screen should be rendered before the gesture");
    await touchSwipe(page, { x: 190, y: Math.min(360, first.height - 80) }, { x: 190, y: 120 });
    await page.waitForFunction(() => document.querySelector("#mainFlow").scrollTop > 100);
    const afterFirstSwipe = await flow.evaluate(el => el.scrollTop);
    assert.ok(afterFirstSwipe > 100, "one upward swipe from the first screen should advance to the Method screen");

    // Repeatedly return to the top and swipe again to catch stale gesture state.
    for (let cycle = 0; cycle < 4; cycle++) {
      await flow.evaluate(el => { el.style.scrollBehavior = "auto"; el.scrollTop = 0; });
      await page.waitForFunction(() => document.querySelector("#mainFlow").scrollTop <= 1);
      await touchSwipe(page, { x: 190, y: 360 }, { x: 190, y: 120 });
      await page.waitForFunction(() => document.querySelector("#mainFlow").scrollTop > 100);
      assert.ok(await flow.evaluate(el => el.scrollTop > 100), "first-screen transition should remain responsive after return cycle " + (cycle + 1));
    }
    await context.close();
  });

  await test("Mobile vertical scrolling works when a touch starts on the partially visible first screen", async () => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(new URL("mobile/", baseURL).toString(), { waitUntil: "domcontentloaded" });
    const flow = page.locator("#mainFlow");
    await flow.evaluate(el => { el.scrollTop = 90; });
    await page.waitForTimeout(120);
    const start = await page.locator("#screen-1").boundingBox();
    assert.ok(start && start.y < 0 && start.y > -250, "first screen should be partially visible");
    const startY = Math.max(160, Math.min(320, start.y + start.height * 0.55));
    await touchSwipe(page, { x: 190, y: startY }, { x: 190, y: startY - 180 });
    await page.waitForFunction(previous => document.querySelector("#mainFlow").scrollTop > previous + 40, 90);
    assert.ok(await flow.evaluate(el => el.scrollTop > 130), "native vertical scrolling should work when the gesture begins on the visible part of screen one");
    await context.close();
  });

  await test("Mobile native scrolling remains available from later screens after returning to the top", async () => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(new URL("mobile/", baseURL).toString(), { waitUntil: "domcontentloaded" });
    const flow = page.locator("#mainFlow");
    const laterScreen = page.locator("#screen-3");
    await laterScreen.evaluate(el => {
      const flow = document.querySelector("#mainFlow");
      flow.scrollTop = el.offsetTop + 40;
    });
    await page.waitForTimeout(120);
    const before = await flow.evaluate(el => el.scrollTop);
    const box = await laterScreen.boundingBox();
    assert.ok(box && box.height > 200, "a later screen should be in view");
    await touchSwipe(page, { x: 190, y: 620 }, { x: 190, y: 430 });
    await page.waitForFunction(previous => document.querySelector("#mainFlow").scrollTop > previous + 30, before);
    await flow.evaluate(el => { el.scrollTo({ top: 0, behavior: "instant" }); });
    await page.waitForFunction(() => document.querySelector("#mainFlow").scrollTop <= 1);
    await touchSwipe(page, { x: 190, y: 360 }, { x: 190, y: 520 });
    await page.waitForTimeout(120);
    // At the top, a downward gesture has no further range; a subsequent upward gesture must still be accepted.
    await touchSwipe(page, { x: 190, y: 520 }, { x: 190, y: 150 });
    await page.waitForFunction(() => document.querySelector("#mainFlow").scrollTop > 100);
    assert.ok(await flow.evaluate(el => el.scrollTop > 100), "touch input should recover after navigating back to the first screen");
    await context.close();
  });

  await test("Mobile vertical scrolling works without shell-wide horizontal swipe navigation", async () => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(new URL("mobile/", baseURL).toString(), { waitUntil: "domcontentloaded" });
    const flow = page.locator("#mainFlow");
    const dimensions = await flow.evaluate(el => ({ scrollHeight: el.scrollHeight, clientHeight: el.clientHeight }));
    assert.ok(dimensions.scrollHeight > dimensions.clientHeight, "main content should have its own vertical scroll range");
    await flow.evaluate(el => { el.scrollTop = 320; });
    await page.waitForTimeout(100);
    assert.ok(await flow.evaluate(el => el.scrollTop > 0), "main content should scroll vertically");
    await page.evaluate(() => {
      const flow = document.querySelector("#mainFlow");
      const start = new Touch({ identifier: 1, target: flow, clientX: 330, clientY: 260 });
      const end = new Touch({ identifier: 1, target: flow, clientX: 90, clientY: 258 });
      flow.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [start], targetTouches: [start], changedTouches: [start] }));
      flow.dispatchEvent(new TouchEvent("touchend", { bubbles: true, touches: [], targetTouches: [], changedTouches: [end] }));
    });
    assert.ok(page.url().endsWith("/mobile/"), "horizontal swipes must not trigger hidden page navigation");
    assert.equal(await page.locator("#articlesView").count(), 0, "the old shell-wide swipe article overlay should not exist");
    await context.close();
  });

  await test("Mobile overlays lock background scrolling and expose the cost modal", async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto(new URL("mobile/", baseURL).toString(), { waitUntil: "domcontentloaded" });
    const flow = page.locator("#mainFlow");
    await flow.evaluate(el => { el.scrollTop = 250; });
    const before = await flow.evaluate(el => el.scrollTop);
    await page.locator(".menu-toggle").click();
    await page.waitForFunction(() => document.querySelector("#drawerMenu").classList.contains("is-open"));
    assert.equal(await flow.evaluate(el => getComputedStyle(el).overflowY), "hidden", "background flow should be locked while the menu is open");
    await page.locator("#drawerMenu .menu-links li:last-child button").click();
    await page.waitForFunction(() => document.querySelector("#costModal").classList.contains("is-open"));
    assert.ok(await page.locator("#costModal").innerText().then(text => text.includes("40–50 € / 4000–5000 ₽")), "cost modal should show current individual price");
    assert.ok(await page.locator("#costModal").innerText().then(text => text.includes("60–80 € / 6000–8000 ₽")), "cost modal should show current couples price");
    assert.ok(before >= 0, "background scroll position should be readable while overlays are used");
    await page.locator("#costModal .close-button").click();
    await context.close();
  });

  await test("Mobile viewport sizing follows browser viewport resize", async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto(new URL("mobile/", baseURL).toString(), { waitUntil: "domcontentloaded" });
    const initial = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--app-height")));
    await page.setViewportSize({ width: 390, height: 700 });
    await page.waitForFunction(previous => {
      const current = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--app-height"));
      return Number.isFinite(current) && current < previous - 50;
    }, initial);
    const resized = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--app-height")));
    assert.ok(resized <= 705 && resized >= 695, "app height should follow the resized visual viewport: " + resized);
    await context.close();
  });

  await test("Mobile booking modal remains usable when the on-screen keyboard reduces the viewport", async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(new URL("mobile/", baseURL).toString(), { waitUntil: "domcontentloaded" });
    const opener = page.locator("#screen-1 .primary-cta");
    await opener.click();
    await page.waitForFunction(() => document.querySelector("#bookingModal").classList.contains("is-open"));
    const sheet = page.locator("#bookingModal .booking-sheet");
    await page.setViewportSize({ width: 390, height: 420 });
    await page.waitForFunction(() => {
      const height = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--app-height"));
      return Number.isFinite(height) && height <= 425;
    });
    const message = page.locator("#bookingModal textarea");
    await message.focus();
    await page.waitForFunction(() => {
      const field = document.querySelector("#bookingModal textarea");
      const viewportBottom = window.visualViewport?.height || window.innerHeight;
      return field.getBoundingClientRect().bottom <= viewportBottom - 8;
    });
    const dimensions = await sheet.evaluate(el => ({ clientHeight: el.clientHeight, scrollHeight: el.scrollHeight, scrollTop: el.scrollTop }));
    assert.ok(dimensions.scrollHeight > dimensions.clientHeight, "booking sheet should become internally scrollable when the keyboard reduces available height");
    assert.ok(dimensions.scrollTop > 0, "focused message field should be scrolled into the visible area");
    const submit = page.locator("#bookingModal button[type=submit]");
    await submit.scrollIntoViewIfNeeded();
    assert.ok(await submit.isVisible(), "submit control should remain reachable in the resized booking sheet");
    await context.close();
  });

  await test("Mobile safe-area spacing and modal focus handling are present", async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto(new URL("mobile/", baseURL).toString(), { waitUntil: "domcontentloaded" });
    const checks = await page.evaluate(() => {
      const css = document.querySelector("style").textContent;
      const meta = document.querySelector('meta[name="viewport"]')?.content || "";
      const drawer = document.querySelector("#drawerMenu .drawer");
      const sheet = document.querySelector("#bookingModal .booking-sheet");
      return {
        viewportFit: meta.includes("viewport-fit=cover"),
        topInset: css.includes("env(safe-area-inset-top)"),
        bottomInset: css.includes("env(safe-area-inset-bottom)"),
        leftInset: css.includes("env(safe-area-inset-left)"),
        rightInset: css.includes("env(safe-area-inset-right)"),
        drawerTopPadding: parseFloat(getComputedStyle(drawer).paddingTop),
        sheetBottomPadding: parseFloat(getComputedStyle(sheet).paddingBottom)
      };
    });
    assert.equal(checks.viewportFit, true, "viewport should extend into device safe areas");
    assert.equal(checks.topInset && checks.bottomInset && checks.leftInset && checks.rightInset, true, "mobile shell, drawer and sheets should account for all safe-area edges");
    assert.ok(checks.drawerTopPadding >= 24, "drawer content should be offset below the status/notch area");
    assert.ok(checks.sheetBottomPadding >= 22, "booking controls should clear the home-indicator area");
    const opener = page.locator("#screen-1 .primary-cta");
    await opener.click();
    await page.waitForFunction(() => document.querySelector("#bookingModal").classList.contains("is-open"));
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains("close-button")), true, "opening a modal should move focus to its close control");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("#bookingModal").classList.contains("is-open"));
    assert.equal(await opener.evaluate(el => el === document.activeElement), true, "closing the modal should restore focus to the opener");
    await context.close();
  });

  await test("Mobile viewport metrics update after orientation changes", async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto(new URL("mobile/", baseURL).toString(), { waitUntil: "domcontentloaded" });
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForFunction(() => {
      const height = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--app-height"));
      return Number.isFinite(height) && height <= 395;
    });
    const height = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--app-height")));
    assert.ok(height >= 385 && height <= 395, "mobile app height should track landscape viewport dimensions: " + height);
    await context.close();
  });

  const report = { generatedAt: new Date().toISOString(), total: results.length,
    passed: results.filter(item => item.status === "passed").length,
    failed: results.filter(item => item.status === "failed").length, results, failures };
  fs.writeFileSync(path.join(outputDir, "report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  if (failures.length) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; })
  .finally(async () => { if (browser) await browser.close(); });
