# Vamber AI — UI Context

Pick an element on a live webpage and copy focused, AI-ready UI context to your clipboard. Use it to tell a coding assistant exactly which part of the interface you want to change—without relying on a screenshot alone.

![Vamber AI icon](icons/icon128.png)

## Demo

![Vamber AI Demo](demo.gif)

## Install and update

Download the ZIP from [GitHub Releases](https://github.com/de4d0t/Vamber-ai/releases/latest), extract it and use **Developer mode → Load unpacked** at `chrome://extensions`. Pin Vamber AI. No build is needed.

The cyan **NEW** badge compares the installed manifest with GitHub every hour. Click the download icon to get the complete ZIP, replace the files in your unpacked folder, reload the extension in Chrome, then refresh existing tabs. The extension no longer downloads executable scripts or needs userScripts access.

## Shortcuts and sites

Use the power icon beside the update button to pause Vamber across all sites on this device. Green means enabled and red means paused. Click it again to restore the previous detail mode, or select **Compact** or **Detailed** to resume. The **Shortcuts & sound** wrench beside the update button lets you replace Shift and change or disable action keys. Valid changes apply immediately and sync with Chrome. Keys follow physical positions even with Arabic layouts. Some browser or OS shortcuts may take priority.

| Default | Action |
| --- | --- |
| Shift + Click or F2 | Task |
| Shift + A | Multi task |
| Shift + D | Delete task |
| Shift + F | Fix task |
| Shift + S | Screenshot task (type the task, then Ctrl + C) |
| Shift + R | Redesign task (copy a ready-made redesign request and element context) |
| Hold Shift + arrows | Move to parent, first child or siblings |
| Shift + Enter | Copy highlighted element |

Hold Shift to see just the green outline. Source details stay in the copied text. Point at an element and press the shortcut directly. For multiple selections, hold Shift and tap A once per element. Tap A again over a selected element to deselect it. Only Shift + A opens the bottom-center bar. Its two-row task field accepts new lines with Enter. **Ctrl + C** copies and closes the group, **Esc** cancels it, and **Ctrl + Z** undoes the last selection change. The × above the upper-right corner cancels the group.

### Request several edits

Hover an element and press **F2** to start typing. Move to another element and press F2 again, even while editing the previous task. You can turn F2 off in **Shortcuts & sound**. The text stays editable until you copy or dismiss the task. Numbering appears only in the copied request. Press **Enter** to close the current editor and focus the next one. Closed tasks stay in the request. Enter in the last visible individual editor copies the entire request and closes it on success. Use **Shift + Enter** for a new line. A soft tone signals opening a task and successful group copy using the offscreen permission for extension audio independent of the website. No microphone access is used. Open the wrench → Task sounds to preview both tones, set volume (default 50%), or mute without losing the saved level. Settings save automatically. Click × to remove that task. Individual tasks do not open the bottom bar. Use **Ctrl + C** to copy all tasks or **Esc** to discard them. Selected text and page editors keep their normal copy behavior.

Tasks and selections live only in the current document. Reload to start fresh. Reloading does not clear the system clipboard or your shortcut preferences. Switching Vamber off hides tasks until you turn it on again or reload. Embedded frames have separate selections.

Shift + S opens a screenshot task. Write your instructions, keep the target visible and press Ctrl + C. Vamber copies one PNG of the latest screenshot target and the full text request including available source paths and all tasks. The receiving app may accept only one clipboard format. Chrome needs the all-sites permission to capture the active tab without opening the popup. On insecure HTTP pages a temporary extension tab opens to write the PNG and closes automatically. Use the main page at normal pinch zoom. Overlapping content may appear in the crop. No screenshot history is stored.

## Context and privacy

Choose Compact for everyday use or Detailed for layout, available DOM event properties and filtered HTML. Review text before sharing. Vamber does not keep a copy history. Updating from 1.10.0 removes previously stored history.

## Testing

With Chrome and Node installed, run `npm ci` and `node tests/browser.cjs`. The browser test uses a local fixture with simulated extension storage and clipboard APIs.

For the unpacked extension test, run `node node_modules/playwright-core/cli.js install chromium --no-shell` then `node tests/extension.cjs`. This uses a temporary Chrome for Testing profile and replaces the clipboard with sample text and test images.

### What the agent receives

```
## Element: button "Save changes"
Task: [ __________ ]
- Page: `/settings` | Viewport: 1280px (xl) | Theme: dark
- Source: `src/app/settings/settings-form.tsx:88` (SettingsPage > SettingsForm > Button)
- Defined in: `src/components/ui/button.tsx:45`
- Props (Button): variant="outline" size="sm"
- Selector: `button[data-slot="button"]`
- Classes: `inline-flex items-center px-4 md:px-6`
- Style: 143×34px | font 14px/500 | color #fafafa | bg #18181b | p 8px 16px | radius 6px
```

- **Source** points to where the element is *used*; when it lives in a shared UI kit (`components/ui`, `primitives`…), **Defined in** shows the primitive's file. Otherwise **Used in** shows where the owning component is rendered.
- Line numbers prefixed with `~` come from React 19 debug stacks and may be slightly off.
- Text is copied as written in the source (CSS `text-transform` is ignored), so it can be searched directly in the codebase.

The copied context may include the element's text, classes, accessibility labels, link address, data attributes, and—when Detailed mode is selected—a shortened HTML snippet. Review it before sharing, especially when selecting elements near private or account data.

## Author & Contact

Designed and developed by **Ahmed Al-jaberi**.

<p align="left">
  <a href="https://iq-cyborg.vercel.app/">
    <img src="https://img.shields.io/badge/Website-CYBORG-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Website" />
  </a>
  <a href="https://t.me/YYxYY">
    <img src="https://img.shields.io/badge/Telegram-@YYxYY-24A1DE?style=for-the-badge&logo=telegram&logoColor=white" alt="Telegram" />
  </a>
  <a href="https://instagram.com/3BF">
    <img src="https://img.shields.io/badge/Instagram-@3BF-E4405F?style=for-the-badge&logo=instagram&logoColor=white" alt="Instagram" />
  </a>
</p>

## License

This project is open-source under the MIT License.
