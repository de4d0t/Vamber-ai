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
      const attach = Element.prototype.attachShadow;
      Element.prototype.attachShadow = function(options) {
        return attach.call(this, this.localName === "vamber-ai-tools" ? {mode:"open"} : options);
      };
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
    await keys.up("Shift");
    await page.locator("#one").hover();
    await keys.press("Shift+c");
    assert.match(await copied(), /First/);
    assert.doesNotMatch(await copied(), /Second/);
    await page.locator("#one").click({modifiers:["Shift"]});
    await keys.insertText("عدّل الزر");
    const notes = page.locator("vamber-ai-tools .note");
    await notes.first().locator(".pin").click();
    assert.ok(await notes.first().locator(".summary").isVisible());
    assert.ok((await notes.first().boundingBox()).height < 42);
    await page.locator("#two").click({modifiers:["Shift"]});
    await keys.insertText("غيّر اللون");
    await keys.press("Enter");
    assert.equal(await notes.count(), 2);
    await keys.press("Shift+r");
    assert.equal(await notes.count(), 2);
    await click("vamber-ai-tools #bar button");
    assert.match(await copied(), /Element 1:.*Second.*\nTask: غيّر اللون[\s\S]*Element 2:.*First.*\nTask: عدّل الزر/);
    await notes.first().locator(".summary").click();
    await notes.first().locator("textarea").fill("New task");
    await click("vamber-ai-tools #bar button");
    assert.match(await copied(), /Task: New task/);
    await notes.first().locator('[aria-label="Remove note"]').click();
    assert.equal(await notes.count(), 1);
    await page.evaluate(() => chrome.storage.sync.set({detail:"detailed",shortcuts:{...VamberKeys.defaults, modifier:"Alt", copy:"K"}}));
    await click("#one");
    assert.equal(await page.evaluate(() => nativeClicks), 1);
    await page.locator("a").hover({position:{x:4,y:5}});
    await keys.press("Alt+k");
    assert.match(await copied(), /HTML:/);
    assert.doesNotMatch(await copied(), /SECRET/);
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
    assert.equal(await page.locator('[aria-invalid=true]').count(), 2);
    await first.selectOption("K");
    assert.equal(await page.evaluate(() => window.saved.shortcuts.copy), "K");
    assert.deepEqual(errors, []);
    console.log("Chrome smoke tests passed");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
