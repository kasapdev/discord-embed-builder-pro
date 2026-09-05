# Discord Embed Builder Pro

[![CI](https://github.com/kasapdev/discord-embed-builder-pro/actions/workflows/ci.yml/badge.svg)](https://github.com/kasapdev/discord-embed-builder-pro/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE) ![Vanilla JS](https://img.shields.io/badge/Vanilla-JS-F7DF1E?logo=javascript&logoColor=black)

Design rich Discord embeds visually with live preview and JSON in/out.

> A zero-dependency, offline visual editor for Discord embeds. Build authors, titles, fields, images, and footers with a pixel-faithful live preview, real-time markdown rendering, character-limit validation, and one-click JSON import/export — ready to paste straight into a webhook.

## Overview

Discord Embed Builder Pro is part of the **Web Utility Suite**. It turns the tedious task of hand-writing Discord embed JSON into a smooth visual workflow. Every change is mirrored instantly into a preview that mimics a real Discord embed — colored accent bar, dark embed surface, thumbnails, inline fields, and all — while the corresponding webhook payload is generated live alongside it. Your work autosaves to the browser, so closing the tab never loses progress.

It runs entirely in your browser with no build step, no frameworks, and no network calls. Just open `index.html`.

## Features

- **Faithful live preview** — dark Discord embed surface, colored accent bar, avatar, bot tag, and Discord-accurate typography and spacing.
- **Full field set** — author (name / URL / icon), title + title URL, multiline description, color, dynamic fields, thumbnail, image, footer, and a timestamp toggle.
- **Dynamic fields** — add/remove rows with an inline toggle; inline fields render side-by-side, up to three per row, exactly like Discord.
- **Markdown rendering** — `**bold**`, `*italic*`, `__underline__`, `~~strike~~`, `` `inline code` ``, ```` ```code blocks``` ````, and `[links](url)`. HTML is escaped before formatting; links open in a new tab.
- **Limit validation** — inline counters and warning badges for title (256), description (4096), field name (256), field value (1024), footer (2048), author (256), max 25 fields, and the ~6000 total.
- **Color picker + hex** — native color picker synced to a hex input, plus quick preset swatches.
- **JSON export** — toggle between a ready-to-use `{ "embeds": [ … ] }` webhook payload and the bare embed object. Copy or download as `.json`.
- **JSON import** — paste a payload or upload a `.json` file; malformed JSON is caught with a friendly error.
- **Autosave & reset** — state persists in `localStorage`; one-click reset with confirmation.
- **Polished UX** — glass panels, gradient brand accent, dark/light themes, keyboard shortcuts, and a shortcuts help modal. Fully responsive down to 360px.

## Installation

No dependencies, no build step.

```bash
git clone https://github.com/your-org/web-utility-suite.git
cd web-utility-suite/discord-embed-builder
```

Then open `index.html` directly in any modern browser (works from `file://`), or serve the suite root with any static server.

## Usage

1. Fill in the editor on the left — author, title, description, color, and any fields you need.
2. Watch the **live preview** update on the right (or below on mobile) as you type.
3. Add fields with **Add field**; tick **Inline** to place them side-by-side.
4. Use markdown in the title, description, and field values — it renders in the preview.
5. Pick a color with the swatch picker, hex input, or a preset swatch.
6. In the **JSON** panel, choose **Webhook payload** (ready to POST) or **Bare embed**, then **Copy** or **Download**.
7. Already have JSON? Click **Import JSON**, paste a payload or upload a file, and the whole form populates.
8. Your embed autosaves automatically. Use **Reset** (header) to start over.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl` / `⌘` + `E` | Copy embed JSON |
| `Ctrl` / `⌘` + `Enter` | Refresh & scroll to preview |
| `Ctrl` / `⌘` + `I` | Open JSON import |
| `?` | Show keyboard shortcuts |
| `Esc` | Close any open dialog |

## Screenshots

> _Screenshots coming soon._

![Editor and live preview](docs/screenshot-1.png)
![JSON import dialog](docs/screenshot-2.png)

## Roadmap

- [ ] Multiple embeds per message (carousel + tabs)
- [ ] Send-test directly to a webhook URL
- [ ] Embed templates and a shareable preset gallery
- [ ] Inline image upload with hosting helpers
- [ ] Per-embed undo/redo history

## License

MIT Licensed. Part of the [Web Utility Suite](../index.html).

---

## Part of the kasapdev Tools Suite

One of 45+ zero-dependency vanilla JS tools, all free and open source — [see the full list](https://github.com/kasapdev/kasapdev).
