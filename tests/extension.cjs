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
    await options.check("#history-enabled");
    await options.click("button[type=submit]");
    await options.waitForSelector('[role=status]:has-text("Saved")');
    await page.bringToFront();
    await page.locator("button").click({modifiers:["Shift"]});
    assert.equal(await page.locator("button").textContent(),"123");
    await page.locator("button").click({modifiers:["Alt"]});
    await options.waitForSelector("#entries button", {timeout:5000});
    assert.match(await options.locator("#entries").textContent(),/123/);
    await options.uncheck("#history-enabled");
    await options.waitForSelector("#entries button", {state:"detached"});
    await options.goto(base + "popup.html");
    await options.waitForSelector(".shortcut-row");
    assert.match(await options.locator(".shortcut-row").first().textContent(),/Alt/);
    assert.equal(await options.locator(".detail-option").count(), 5);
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
