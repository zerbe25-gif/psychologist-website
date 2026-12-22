const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");
const { PNG } = require("pngjs");

const baselineBase = process.env.BASELINE_URL;
const candidateBase = process.env.CANDIDATE_URL;
const chromePath = process.env.CHROME_PATH;
const outputDir = path.resolve("visual-comparison");
const maxDiffRatio = 0.001;

if (!baselineBase || !candidateBase || !chromePath) {
  throw new Error("BASELINE_URL, CANDIDATE_URL and CHROME_PATH are required.");
}

fs.mkdirSync(outputDir, { recursive: true });

const scenarios = [
  { name: "home-default", path: "/", action: null },
  { name: "home-drawer", path: "/", action: async (page, browserErrors) => {
    await page.locator('[data-drawer-open="method"]').click();
    try {
      await page.waitForFunction(() => document.querySelector("#sideDrawer")?.classList.contains("is-open"), undefined, { timeout: 10000 });
    } catch (error) {
      const state = await page.evaluate(() => ({
        url: location.href,
        drawerExists: Boolean(document.querySelector("#sideDrawer")),
        drawerClass: document.querySelector("#sideDrawer")?.className,
        drawerAriaHidden: document.querySelector("#sideDrawer")?.getAttribute("aria-hidden"),
        blockSections: document.querySelectorAll("#sideDrawer .block-section").length,
        drawerButtons: document.querySelectorAll("[data-drawer-open]").length,
        scriptUrls: [...document.scripts].map(script => script.src).filter(Boolean)
      }));
      throw new Error("Drawer failed to open: " + JSON.stringify({ state, browserErrors }));
    }
  }},
  { name: "home-cost-modal", path: "/", action: async page => {
    await page.locator("[data-cost-open]").first().click();
    await page.waitForFunction(() => document.querySelector("#costModal")?.classList.contains("is-open"), undefined, { timeout: 5000 });
  }},
  { name: "home-contacts-modal", path: "/", action: async page => {
    await page.locator("[data-contacts-open]").first().click();
    await page.waitForFunction(() => document.querySelector("#contactsModal")?.classList.contains("is-open"), undefined, { timeout: 5000 });
  }},
  { name: "home-appointment-modal", path: "/", action: async page => {
    await page.locator(".site-header [data-appointment-open]").first().click();
    await page.waitForFunction(() => document.querySelector("#appointmentModal")?.classList.contains("is-open"), undefined, { timeout: 5000 });
  }},
  { name: "articles-default", path: "/articles.html", action: null },
  { name: "articles-modal", path: "/articles.html", action: async page => {
    await page.locator("[data-open-article]").first().click();
    await page.waitForFunction(() => document.querySelector("#articleModal")?.classList.contains("content-visible"), undefined, { timeout: 5000 });
  }}
];

const viewports = [
  { name: "desktop-wide", width: 1440, height: 1000 },
  { name: "desktop-compact", width: 1024, height: 768 },
  { name: "tablet-compact", width: 768, height: 1024 },
  { name: "mobile-wide", width: 600, height: 900 },
  { name: "mobile-narrow", width: 390, height: 844 }
];

const selectedViewports = process.env.VISUAL_VIEWPORT_SCOPE === "desktop"
  ? viewports.filter(viewport => viewport.name.startsWith("desktop-"))
  : viewports;

async function capture(browser, baseUrl, scenario, viewport, label) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  const browserErrors = [];
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => { if (message.type() === "error") browserErrors.push(message.text()); });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(new URL(scenario.path.replace(/^\/+/, ""), baseUrl).href, { waitUntil: "networkidle", timeout: 60000 });
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
    window.scrollTo(0, 0);
  });
  await page.addStyleTag({ content: `
    *, *::before, *::after {
      animation: none !important;
      transition: none !important;
      scroll-behavior: auto !important;
      caret-color: transparent !important;
    }
  ` });
  if (scenario.action) await scenario.action(page, browserErrors);
  await page.waitForTimeout(500);
  if (pageErrors.length) throw new Error(`JavaScript errors in ${scenario.name} @ ${viewport.name}: ${pageErrors.join("; ")}`);
  const file = path.join(outputDir, `${scenario.name}-${viewport.name}-${label}.png`);
  await page.screenshot({ path: file, fullPage: true, animations: "disabled" });
  await page.close();
  return file;
}

function compareImages(beforePath, afterPath, diffPath) {
  const before = PNG.sync.read(fs.readFileSync(beforePath));
  const after = PNG.sync.read(fs.readFileSync(afterPath));
  if (before.width !== after.width || before.height !== after.height) {
    return { ratio: 1, changed: -1, total: before.width * before.height, dimensionsMatch: false };
  }
  const diff = new PNG({ width: before.width, height: before.height });
  let changed = 0;
  for (let i = 0; i < before.data.length; i += 4) {
    const delta = Math.max(
      Math.abs(before.data[i] - after.data[i]),
      Math.abs(before.data[i + 1] - after.data[i + 1]),
      Math.abs(before.data[i + 2] - after.data[i + 2]),
      Math.abs(before.data[i + 3] - after.data[i + 3])
    );
    if (delta > 12) {
      changed++;
      diff.data[i] = 255;
      diff.data[i + 1] = 0;
      diff.data[i + 2] = 0;
      diff.data[i + 3] = 255;
    } else {
      diff.data[i] = after.data[i];
      diff.data[i + 1] = after.data[i + 1];
      diff.data[i + 2] = after.data[i + 2];
      diff.data[i + 3] = 90;
    }
  }
  fs.writeFileSync(diffPath, PNG.sync.write(diff));
  const total = before.width * before.height;
  return { ratio: changed / total, changed, total, dimensionsMatch: true };
}

(async () => {
  const browser = await chromium.launch({
    executablePath: chromePath,
    args: ["--no-sandbox", "--disable-dev-shm-usage"]
  });
  const results = [];
  try {
    for (const viewport of selectedViewports) {
      for (const scenario of scenarios) {
        const before = await capture(browser, baselineBase, scenario, viewport, "before");
        const after = await capture(browser, candidateBase, scenario, viewport, "after");
        const diff = compareImages(
          before,
          after,
          path.join(outputDir, `${scenario.name}-${viewport.name}-diff.png`)
        );
        const allowedDiffRatio = scenario.name === "home-drawer" ? 0.0025 : maxDiffRatio;
        results.push({
          scenario: scenario.name,
          viewport: viewport.name,
          changedPixels: diff.changed,
          totalPixels: diff.total,
          diffPercent: Number((diff.ratio * 100).toFixed(4)),
          allowedDiffPercent: allowedDiffRatio * 100,
          dimensionsMatch: diff.dimensionsMatch,
          pass: diff.dimensionsMatch && diff.ratio <= allowedDiffRatio
        });
      }
    }
  } finally {
    await browser.close();
  }

  fs.writeFileSync(path.join(outputDir, "summary.json"), JSON.stringify({
    viewportScope: process.env.VISUAL_VIEWPORT_SCOPE || "all",
    defaultMaxAllowedDiffPercent: maxDiffRatio * 100,
    homeDrawerMaxAllowedDiffPercent: 0.25,
    results
  }, null, 2));
  for (const result of results) {
    console.log(`${result.pass ? "PASS" : "FAIL"} ${result.scenario} @ ${result.viewport}: ${result.diffPercent}% pixels differ`);
  }
  if (results.some(result => !result.pass)) process.exitCode = 1;
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
