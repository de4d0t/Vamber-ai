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
    const noteKeys = options.locator(".shortcut-row").first().locator(".shortcut-keys");
    assert.equal(await noteKeys.textContent(), "Alt + Click OR F2");
    assert.deepEqual(await options.locator(".shortcut-desc").allTextContents(),
      ["Task", "Multi task", "Delete task", "Fix task", "Screenshot task"]);
    assert.equal(await options.locator(".header-actions #configure svg").count(), 1);
    await options.evaluate(async () => {
      const { shortcuts } = await chrome.storage.sync.get("shortcuts");
      await chrome.storage.sync.set({shortcuts:{...shortcuts, quickNote:""}});
    });
    await options.waitForFunction(() => !document.querySelector(".shortcuts-list").textContent.includes("F2"));
    assert.equal(await noteKeys.textContent(), "Alt + Click");
    await options.evaluate(async () => {
      const { shortcuts } = await chrome.storage.sync.get("shortcuts");
      await chrome.storage.sync.set({shortcuts:{...shortcuts, quickNote:"F2"}});
    });
    assert.match(await options.locator(".shortcuts-list").textContent(),/Alt/);
    assert.equal(await options.locator(".detail-option").count(), 2);
    assert.equal(await options.locator(".shortcut-keys").filter({hasText:"Click"}).count(), 1);
    assert.equal(await options.locator("#enabled").count(), 0);
    await options.click('#powerButton');
    await page.waitForSelector("vamber-ai-tools", {state:"hidden"});
    await options.reload();
    await options.waitForSelector('#powerButton[aria-pressed="false"]');
    await options.click("#powerButton");
    await options.waitForSelector('#powerButton[aria-pressed="true"]');
    await options.click('[data-detail="detailed"]');
    await page.waitForSelector("vamber-ai-tools", {state:"visible"});
    await options.click('#powerButton');
    await page.waitForSelector("vamber-ai-tools", {state:"hidden"});
    await options.click("#powerButton");
    await options.waitForSelector('[data-detail="detailed"][aria-pressed="true"]');
    await options.click('[data-detail="compact"]');
    await page.waitForSelector("vamber-ai-tools", {state:"visible"});
    await page.bringToFront();
    await page.keyboard.press("Control+c");
    await page.waitForSelector("vamber-ai-indicator", {state:"detached",timeout:4000});
    await page.keyboard.press("F2");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("vamber-ai-indicator").count(), 0);
    await page.keyboard.press("F2");
    await page.reload();
    assert.equal(await page.locator("vamber-ai-indicator").count(), 0);
    assert.equal(await page.locator("vamber-ai-tools").count(), 0);
    await page.bringToFront();
    await page.locator("button").hover();
    await page.waitForFunction(() => document.readyState === "complete");
    await page.keyboard.press("Alt+a");
    await page.waitForSelector("vamber-ai-indicator", {timeout:4000});
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("vamber-ai-indicator").count(), 0);
    await page.keyboard.press("Alt+c");
    assert.equal(await page.locator("vamber-ai-toast").count(), 0);
    await page.keyboard.press("Alt+Enter");
    await page.waitForSelector("vamber-ai-toast", {state:"attached",timeout:4000});
    assert.equal(await options.locator("#site").count(), 0);
    const height = await options.evaluate(() => document.body.offsetHeight);
    console.log("Popup height", height);
    assert.ok(height <= 600);
    assert.deepEqual(errors, []);
    console.log("Unpacked extension tests passed");
  } finally {
    await context.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
