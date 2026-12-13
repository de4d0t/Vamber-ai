const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("https://example.test/**", route => route.fulfill({
      contentType: "text/html",
      body: '<button id="one">First</button><button id="two">Second</button><a href="/login?token=SECRET">Login<input value="SECRET"><textarea>SECRET</textarea></a>'
    }));
    await page.goto("https://example.test/");
    await page.evaluate(() => {
      const listeners = [];
      const storage = () => ({
        get: async defaults => typeof defaults === "object" ? defaults : {},
        set: async data => {
          window.saved = data;
          for (const fn of listeners) fn(Object.fromEntries(Object.entries(data).map(([k, newValue]) => [k, {newValue}])), "sync");
        }
      });
      window.chrome.storage = { sync: storage(), local: storage(), onChanged: {addListener: f => listeners.push(f)} };
      window.pauseSite = value => listeners.forEach(fn => fn({"paused:example.test":{newValue:value}}, "local"));
      Object.defineProperty(navigator, "clipboard", {value:{writeText: async text => {
        if (window.rejectCopy) throw Error("blocked");
        window.copied = text;
      }}});
      document.execCommand = () => false;
      window.nativeClicks = 0;
      document.querySelector("#one").onclick = () => window.nativeClicks++;
    });
    const script = name => page.addScriptTag({path:path.resolve(name)});
    await script("probe.js");
    for (const file of require("../manifest.json").content_scripts[0].js) await script(file);
    const keys = page.keyboard;
    const click = selector => page.locator(selector).click();
    const copied = () => page.evaluate(() => window.copied);
    await keys.down("Shift");
    await keys.down("a");
    await click("#one");
    await page.evaluate(() => window.rejectCopy = true);
    await click("#two");
    await page.evaluate(() => window.rejectCopy = false);
    await click("#two");
    assert.match(await copied(), /Element 2:.*Second/);
    assert.doesNotMatch(await copied(), /Element 3/);
    await click("#one");
    assert.doesNotMatch(await copied(), /Element 2:/);
    await keys.up("a");
    await keys.press("r");
    await keys.up("Shift");
    await page.evaluate(() => chrome.storage.sync.set({detail:"detailed",shortcuts:{...VamberKeys.defaults, modifier:"Alt", edit:"K"}}));
    await keys.down("Shift");
    await click("#one");
    await keys.up("Shift");
    assert.equal(await page.evaluate(() => nativeClicks), 1);
    await keys.down("Alt");
    await click("a");
    assert.match(await copied(), /HTML:/);
    assert.doesNotMatch(await copied(), /SECRET/);
    await keys.down("k");
    await click("#one");
    await keys.up("k");
    await keys.up("Alt");
    await keys.insertText("عدّل الزر");
    await keys.press("Enter");
    assert.match(await copied(), /Task: عدّل الزر/);
    await page.evaluate(() => pauseSite(true));
    await keys.down("Alt");
    await click("#one");
    await keys.up("Alt");
    assert.equal(await page.evaluate(() => nativeClicks), 2);
    await page.setContent(fs.readFileSync("options.html","utf8").replace(/<script.*<\/script>/g,""));
    await script("options.js");
    await page.locator("#modifier").selectOption("Alt");
    const first = page.locator("#actions select").first();
    await first.selectOption("A");
    await click("[type=submit]");
    assert.equal(await page.locator('[aria-invalid=true]').count(), 2);
    await first.selectOption("K");
    await click("[type=submit]");
    assert.equal(await page.evaluate(() => window.saved.shortcuts.edit), "K");
    await click("#reset");
    assert.equal(await page.locator("#modifier").inputValue(),"Shift");
    assert.deepEqual(errors, []);
    console.log("Chrome smoke tests passed");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
