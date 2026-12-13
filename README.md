# Vamber AI — UI Context

Pick an element on a live webpage and copy focused, AI-ready UI context to your clipboard. Use it to tell a coding assistant exactly which part of the interface you want to change—without relying on a screenshot alone.

![Vamber AI icon](icons/icon128.png)

## Demo

![Vamber AI Demo](demo.gif)

## Install and update

Download the ZIP from [GitHub Releases](https://github.com/de4d0t/Vamber-ai/releases/latest), extract it and use **Developer mode → Load unpacked** at `chrome://extensions`. Pin Vamber AI. No build is needed.

The cyan **NEW** badge compares the installed manifest with GitHub every hour. Click the download icon to get the complete ZIP, replace the files in your unpacked folder, reload the extension in Chrome, then refresh existing tabs. The extension no longer downloads executable scripts or needs userScripts access.

## Shortcuts and sites

Use the power icon beside the update button to pause Vamber across all sites on this device. Green means enabled and red means paused. Click it again to restore the previous detail mode, or select **Compact** or **Detailed** to resume. The **Customize shortcuts** wrench beside the update button lets you replace Shift and change or disable action keys. Valid changes apply immediately and sync with Chrome. Keys follow physical positions even with Arabic layouts. Some browser or OS shortcuts may take priority.

| Default | Action |
| --- | --- |
| F2 | Open a quick note at the pointer without clicking or holding Shift |
| Shift + C | Copy the element under the pointer without clicking |
| Shift + Click | Add or reopen a note beside the element |
| Shift + A | Toggle an element in the current selection |
| Shift + D / Shift + F | Copy a delete or fix task |
| Shift + S | Copy visible element image and text together |
| Hold Shift + arrows | Move to parent, first child or siblings |
| Shift + Enter | Copy highlighted element |

Hold Shift to see just the green outline. Source details stay in the copied text. Point at an element and press the shortcut directly. For multiple selections, hold Shift and tap A once per element. Tap A again over a selected element to deselect it. Only Shift + A opens the bottom-center bar. Its two-row task field accepts new lines with Enter. **Ctrl + C** copies and closes the group, **Esc** cancels it, and **Ctrl + Z** undoes the last selection change. The disk icon above the upper-left corner collapses the task to a single line for this page. Click the text to edit again. The × above the upper-right corner cancels the group.

### Request several edits

Hover an element and press **F2** to start typing. Move to another element and press F2 again, even while editing the previous note. You can turn F2 off in **Customize shortcuts**. Individual notes use the same separate tabs above the editor, with save on the left and close on the right. Numbering appears only in the copied request. Click the disk icon or press Enter to collapse a note to one line. Use Shift + Enter inside a note for a new line. Click the summary to edit or × to remove that note. Individual notes do not open the bottom bar. Use **Ctrl + C** to copy all notes or **Esc** to discard them. Selected text and page editors keep their normal copy behavior. Shift + Enter adds a line. Copying one element with Shift + C leaves the group intact.

Notes and selections live only in the current document. Reload to start fresh. Reloading does not clear the system clipboard or your shortcut preferences. Switching Vamber off hides notes until you turn it on again or reload. Embedded frames have separate selections.

For screenshots, open the popup once on the current tab to grant activeTab access. Use the main HTTPS page at normal pinch zoom. Only the visible rectangle is captured, including anything overlapping it. Pasting apps choose which clipboard format they accept. Screenshots may contain private information.

## Context and privacy

Choose Compact for everyday use or Detailed for layout, available DOM event properties and filtered HTML. Review text before sharing. Vamber does not keep a copy history. Updating from 1.10.0 removes previously stored history.

## Testing

With Chrome and Node installed, run `npm ci` and `node tests/browser.cjs`. The browser test uses a local fixture with simulated extension storage and clipboard APIs.

For the unpacked extension test, run `node node_modules/playwright-core/cli.js install chromium --no-shell` then `node tests/extension.cjs`. This uses a temporary Chrome for Testing profile and writes sample text to the clipboard.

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
