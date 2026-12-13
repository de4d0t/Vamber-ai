const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");

(async () => {
  const extension = path.resolve(process.argv[2] || ".");
  const context = await chromium.launchPersistentContext("", {
    channel: "chromium", headless: true,
    args: ["--disable-extensions-except=" + extension, "--load-extension=" + extension]
  });
  try {
    const worker = context.serviceWorkers()[0] || await context.waitForEvent("serviceworker", {timeout:10000});
    const base = new URL("/",worker.url()).href;
    const page = await context.newPage();
    const options = await context.newPage();
    const errors = [];
    context.on("weberror", error => errors.push(error.error().message));
    await page.route("https://example.test/**", route => route.fulfill({
      contentType:"text/html", body:'<button onclick="this.textContent=123">Test</button>'
    }));
    await page.goto("https://example.test/");
    await options.goto(base + "options.html");
    await options.selectOption("#modifier","Alt");
    await options.waitForSelector('[role=status]:has-text("Applied")');
    await page.bringToFront();
    await page.locator("button").click({modifiers:["Shift"]});
    assert.equal(await page.locator("button").textContent(),"123");
    await page.locator("button").hover();
    await page.keyboard.press("F2");
    await page.keyboard.insertText("Example note");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("vamber-ai-indicator").count(), 1);
    await options.goto(base + "popup.html");
    await options.waitForSelector(".shortcut-row");
    assert.match(await options.locator(".shortcut-row").first().textContent(),/F2/);
    assert.match(await options.locator(".shortcuts-list").textContent(),/Alt/);
    assert.equal(await options.locator(".detail-option").count(), 2);
    assert.equal(await options.locator(".shortcut-keys").filter({hasText:"Click"}).count(), 1);
    await options.uncheck("#enabled");
    await page.waitForSelector("vamber-ai-tools", {state:"hidden"});
    await options.check("#enabled");
    await page.waitForSelector("vamber-ai-tools", {state:"visible"});
    await page.reload();
    assert.equal(await page.locator("vamber-ai-indicator").count(), 0);
    assert.equal(await page.locator("vamber-ai-tools").count(), 0);
    await page.bringToFront();
    await page.locator("button").hover();
    await page.waitForFunction(() => document.readyState === "complete");
    await page.keyboard.press("Alt+c");
    await page.waitForSelector("vamber-ai-toast", {state:"attached",timeout:4000});
    const height = await options.evaluate(() => {
      document.querySelector("#site").hidden = false;
      return document.body.offsetHeight;
    });
    console.log("Popup height including site switch", height);
    assert.ok(height <= 600);
    assert.deepEqual(errors, []);
    console.log("Unpacked extension tests passed");
  } finally {
    await context.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
