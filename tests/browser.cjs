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
      window.setPower = value => listeners.forEach(fn => fn({"enabled":{newValue:value}}, "local"));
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
    await page.locator("#one").hover();
    await page.waitForSelector("vamber-ai-indicator");
    assert.equal(await page.locator("vamber-ai-tools").count(), 0);
    await page.evaluate(() => {
      document.querySelector("#one").__svelte_meta = {loc:{file:"src/Test.svelte", line:12}};
    });
    await keys.press("d");
    assert.match(await copied(), /src\/Test\.svelte:12/);
    assert.match(await copied(), /Task: Remove this element/);
    await keys.press("f");
    assert.match(await copied(), /Task: Debug and fix/);
    await page.evaluate(() => {
      window.tones = [];
      window.chrome.runtime = {sendMessage: async message => {
        if (message.type === "TASK_CHIME") return window.tones.push(message.frequency);
        window.captureRequest = message;
        return {png: "AAAA"};
      }};
      navigator.clipboard.write = async ([item]) => { window.formats = item.types; };
    });
    await keys.press("r");
    assert.match(await copied(), /Task: Redesign the selected element/);
    await keys.press("s");
    await keys.up("Shift");
    await keys.insertText("Test screenshot");
    await keys.press("Control+c");
    await keys.down("Shift");
    await page.waitForFunction(() => window.formats);
    assert.equal(await page.evaluate(() => captureRequest.type), "CAPTURE_ELEMENT");
    assert.deepEqual(await page.evaluate(() => formats), ["image/png","text/plain"]);
    assert.deepEqual(await page.evaluate(() => tones), [620, 880]);
    const initial = await copied();
    await keys.press("a");
    const bar = page.locator("#bar");
    const groupInput = bar.locator("textarea");
    assert.ok(await groupInput.isVisible());
    const position = await bar.boundingBox();
    assert.ok(Math.abs(position.x + position.width / 2 - 640) < 1);
    assert.ok(position.y > 600);
    await page.locator("#two").hover();
    await keys.press("a");
    await keys.up("Shift");
    assert.equal(await copied(), initial);
    assert.equal(await groupInput.getAttribute("rows"), "2");
    assert.equal(await bar.locator("strong").count(), 0);
    assert.equal(await bar.locator("button:visible svg").count(), 1);
    assert.ok(position.width <= 280 && position.height <= 54);
    await groupInput.fill("عدّل الاثنين");
    await groupInput.press("Enter");
    await keys.insertText("سطر ثاني");
    assert.equal(await groupInput.inputValue(), "عدّل الاثنين\nسطر ثاني");
    assert.equal(await copied(), initial);
    async function checkTabs(panel) {
      const bounds = await panel.boundingBox();
      assert.equal(await panel.locator("button").count(), 1);
      const right = await panel.locator(".handle button").boundingBox();
      assert.ok(right.y >= 0 && right.y + right.height <= bounds.y + 1);
      assert.equal(right.x + right.width, bounds.x + bounds.width);
      assert.ok((await panel.locator("textarea").boundingBox()).width >= bounds.width - 10);
    }
    await checkTabs(bar);
    assert.ok(await groupInput.isVisible());
    assert.equal(await groupInput.inputValue(), "عدّل الاثنين\nسطر ثاني");
    await groupInput.press("Control+z");
    assert.equal(await page.locator("vamber-ai-indicator").count(), 1);
    assert.equal(await groupInput.inputValue(), "عدّل الاثنين\nسطر ثاني");
    await page.setViewportSize({width:360,height:640});
    for (const part of [bar, bar.locator(".handle"), groupInput]) {
      const rect = await part.boundingBox();
      assert.ok(rect.x >= 0 && rect.x + rect.width <= 360);
    }
    await page.setViewportSize({width:1280,height:720});
    await groupInput.blur();
    await page.locator("#two").hover();
    await keys.press("Shift+a");
    await page.evaluate(() => window.rejectCopy = true);
    await groupInput.press("Control+c");
    assert.equal(await groupInput.inputValue(), "عدّل الاثنين\nسطر ثاني");
    await page.evaluate(() => window.rejectCopy = false);
    await groupInput.press("Control+c");
    assert.match(await copied(), /Task for all elements: عدّل الاثنين[\s\S]*Element 1:.*First[\s\S]*Element 2:.*Second/);
    assert.ok(await bar.isHidden());
    await page.locator("#one").hover();
    await keys.press("Shift+a");
    await bar.locator('[aria-label="Cancel multi task"]').click();
    assert.ok(await bar.isHidden());
    await page.locator("#two").hover();
    await keys.press("Shift+a");
    await page.locator("#one").hover();
    const beforeShiftC = await copied();
    await keys.press("Shift+c");
    assert.equal(await copied(), beforeShiftC);
    await keys.press("Escape");
    await page.locator("#one").click({modifiers:["Shift"]});
    assert.ok(await bar.isHidden());
    await keys.insertText("عدّل الزر");
    const notes = page.locator("vamber-ai-tools .note");
    assert.equal(await notes.locator("strong").count(), 0);
    const compact = await notes.first().boundingBox();
    assert.ok(compact.width <= 190 && compact.height <= 48);
    await checkTabs(notes.first());
    assert.ok(await notes.first().locator("textarea").isVisible());
    await page.locator("#two").click({modifiers:["Shift"]});
    const beforeEnter = await copied();
    await keys.insertText("غيّر اللون");
    await keys.press("Shift+Enter");
    await keys.insertText("وكبّر الخط");
    assert.ok(await notes.last().locator("textarea").isVisible());
    assert.equal(await notes.last().locator("textarea").inputValue(), "غيّر اللون\nوكبّر الخط");
    assert.equal(await copied(), beforeEnter);
    assert.equal(await notes.count(), 2);
    await keys.press("Shift+r");
    assert.equal(await notes.count(), 2);
    await keys.press("Enter");
    assert.equal(await notes.count(), 1);
    assert.equal(await copied(), beforeEnter);
    await keys.insertText(" focus");
    await keys.press("Enter");
    await notes.first().waitFor({state:"detached",timeout:3000});
    assert.ok((await copied()).includes(" focus"));
    assert.ok((await copied()).includes("غيّر اللون\nوكبّر الخط"));
    await page.locator("#one").click({modifiers:["Shift"]});
    await keys.insertText("Solo task");
    await keys.press("Enter");
    await notes.first().waitFor({state:"detached",timeout:3000});
    assert.ok((await copied()).includes("Solo task"));
    await page.locator("#one").click({modifiers:["Shift"]});
    await page.locator("#two").click({modifiers:["Shift"]});
    await notes.first().locator("textarea").fill("New task");
    await notes.first().locator('[aria-label="Remove task"]').click();
    assert.equal(await notes.count(), 1);
    assert.ok(await bar.isHidden());
    await keys.press("Escape");
    assert.equal(await notes.count(), 0);
    assert.ok(await page.locator("#bar").isHidden());
    await page.evaluate(() => {
      for (let n = 0; n < 4; n++) {
        const button = document.createElement("button");
        button.textContent = "Target " + n;
        button.style.cssText = "position:absolute;left:" + (40 + n * 300) + "px;top:220px";
        document.body.append(button);
      }
    });
    for (let n = 0; n < 4; n++) {
      await page.mouse.move(60 + n * 300, 230);
      await keys.press("F2");
      await keys.insertText("Edit " + n);
    }
    assert.equal(await notes.count(), 4);
    await checkTabs(notes.first());
    assert.ok(await bar.isHidden());
    const box = await notes.first().locator(".handle").boundingBox();
    assert.ok(Math.abs(box.x - 60) < 20 && Math.abs(box.y - 230) < 20);
    await keys.press("F2");
    assert.equal(await notes.count(), 4);
    await keys.press("Control+a");
    await keys.press("Control+c");
    assert.equal(await notes.count(), 4);
    await keys.press("End");
    await page.evaluate(() => window.rejectCopy = true);
    await keys.press("Control+c");
    assert.equal(await notes.count(), 4);
    await page.evaluate(() => window.rejectCopy = false);
    await keys.press("Control+c");
    assert.equal(await notes.count(), 0);
    assert.equal(await page.locator("vamber-ai-indicator").count(), 0);
    assert.ok(await page.locator("#bar").isHidden());
    const group = await copied();
    for (let n = 0; n < 4; n++) assert.ok(group.includes('Target ' + n + '"\nTask: Edit ' + n));
    for (let n = 0; n < 4; n++) {
      await page.mouse.move(60 + n * 300, 230);
      await keys.press("F2");
    }
    assert.ok(await bar.isHidden());
    await keys.press("Escape");
    assert.equal(await notes.count(), 0);
    assert.equal(await copied(), group);
    assert.ok(await page.locator("#bar").isHidden());
    await page.evaluate(() => chrome.storage.sync.set({shortcuts:{...VamberKeys.defaults,quickNote:""}}));
    await page.mouse.move(60,230);
    await keys.press("F2");
    assert.equal(await notes.count(), 0);
    await page.evaluate(() => chrome.storage.sync.set({detail:"detailed",shortcuts:{...VamberKeys.defaults, modifier:"Alt", copy:"K"}}));
    await click("#one");
    assert.equal(await page.evaluate(() => nativeClicks), 1);
    await page.locator("a").hover({position:{x:4,y:5}});
    await keys.press("Alt+k");
    assert.equal(await copied(), group);
    await keys.press("Alt+Enter");
    assert.match(await copied(), /HTML:/);
    assert.doesNotMatch(await copied(), /SECRET/);
    await page.evaluate(() => setPower(false));
    await keys.down("Alt");
    await click("#one");
    await keys.up("Alt");
    assert.equal(await page.evaluate(() => nativeClicks), 2);
    await page.setContent(fs.readFileSync("options.html","utf8").replace(/<script.*<\/script>/g,""));
    await script("options.js");
    await page.locator("#modifier").selectOption("Alt");
    const first = page.locator("#actions select").first();
    await first.selectOption("D");
    assert.equal(await page.locator('[aria-invalid=true]').count(), 2);
    await first.selectOption("K");
    assert.equal(await page.evaluate(() => window.saved.shortcuts.append), "K");
    assert.deepEqual(errors, []);
    console.log("Chrome smoke tests passed");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
