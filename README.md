# Vamber AI — UI Context

Pick an element on a live webpage and copy focused, AI-ready UI context to your clipboard. Use it to tell a coding assistant exactly which part of the interface you want to change—without relying on a screenshot alone.

![Vamber AI icon](icons/icon128.png)

## Demo

![Vamber AI Demo](demo.gif)

## Install and update

Download the ZIP from [GitHub Releases](https://github.com/de4d0t/Vamber-ai/releases/latest), extract it and use **Developer mode → Load unpacked** at `chrome://extensions`. Pin Vamber AI. No build is needed.

The cyan **NEW** badge compares the installed manifest with GitHub every hour. Click the download icon to get the complete ZIP, replace the files in your unpacked folder, reload the extension in Chrome, then refresh existing tabs. The extension no longer downloads executable scripts or needs userScripts access.

## Shortcuts and sites

Open **Shortcuts & history** in the popup to replace Shift with Alt, Ctrl, Meta or a combination. Set individual letters to Off to disable them. Save to apply immediately. Keys use physical positions on the keyboard. Some browser or OS shortcuts take precedence. Use **Pause on** in the popup to leave all shortcuts to the current hostname, including embedded frames. Pauses are local. Shortcuts and detail mode sync with Chrome.

| Default | Action |
| --- | --- |
| Shift + Click | Copy context |
| Shift + E + Click | Write a task, Enter to copy, Shift + Enter for a new line |
| Shift + A + Click | Toggle an element in the selection. Keep holding both keys for multiple clicks |
| Shift + R | Clear selection without changing clipboard contents |
| Shift + D / F + Click | Delete or fix task |
| Shift + M / C + Click | Mobile layout or redesign task |
| Shift + S + Click | Copy visible element image and text together |
| Hold Shift + arrows | Move to parent, first child or siblings |
| Shift + Enter | Copy highlighted element |
| Escape | Close task editor or dismiss preview |

Hold the activation key to see dimensions and available component/source information. The selection toolbar shows character count, Undo, Edit task, Copy and Clear. Removing the final selection leaves the previous clipboard contents intact.

For screenshots, open the popup once on the current tab to grant activeTab access. Use the main HTTPS page at normal pinch zoom. Only the visible rectangle is captured, including anything overlapping it. Pasting apps choose which clipboard format they accept. Screenshots may contain private information.

## Context and privacy

Choose Minimal for source and selector, Compact for general use, Detailed for filtered HTML, Design for visual metrics or Debug for state and available DOM event properties. Framework event handlers may not be visible. Form values, editable text and URL queries/fragments are filtered from common paths. Always review output before sharing.

Local history is off by default. Enable it under **Shortcuts & history** for up to 20 recent distinct text copies, searchable and removable. Retain entries for 1, 7 or 30 days. Expiry runs hourly and when opening history. Images, incognito copies and texts over 100,000 characters are excluded. Disabling clears the history.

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
