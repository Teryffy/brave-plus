<div align="center">

<img src="src/assets/brand.svg" alt="Brave+ Logo" width="84" height="84" />

# Brave+

**Everyday Chromium superpowers crafted in a macOS Tahoe (Liquid Glass) aesthetic**

[![Русская версия](https://img.shields.io/badge/🇷🇺_Русская_версия-README.ru.md-007aff?style=for-the-badge)](README.ru.md)

![Version](https://img.shields.io/badge/Version-2.5.0-34c759?style=flat-square)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-007aff?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0_Strict-3178c6?style=flat-square)
![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logoColor=000)
![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square)
![Browsers](https://img.shields.io/badge/Chromium-Brave%20%7C%20Chrome%20%7C%20Edge%20%7C%20Opera%20%7C%20Vivaldi-22c55e?style=flat-square)
![Languages](https://img.shields.io/badge/UI-English_%2B_Русский-8b5cf6?style=flat-square)

</div>

---

**Brave+** brings together image tools, hover QR scanning, offline OCR & AI Vision, inline translation & AI popovers, Auto Picture-in-Picture, silent per-site video speed memory, T9 right-click spell check, Smart Tab Return, and layout-aware smart search in one fast, ad-free Manifest V3 extension.

Every floating overlay runs in an isolated Shadow DOM and supports **9 visual style presets** (_Liquid Glass_, _iOS 18_, _Modern_, _Retro OS_, _Neon Cyber_, _Material You_, _Nordic Frost_, _Warm Paper_, _OLED Noir_) with automatic Light / Dark mode and an **English (default) / Russian** language switcher in Settings.

## Table of Contents

- [Features](#features)
- [9 Design Presets & Customization](#9-design-presets--customization)
- [Quick Install](#quick-install)
- [Keyboard Shortcuts & Triggers](#keyboard-shortcuts--triggers)
- [Architecture](#architecture)
- [Development Scripts](#development-scripts)
- [Manifest V3 & Browser Notes](#manifest-v3--browser-notes)

---

## Features

| Module                            | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| :-------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Image Tools + Hover Zoom + QR** | Floating frosted-glass toolbar on hover over `<img>`, `<picture>`, `<svg><image>`, and CSS `background-image`. Includes **Google Lens search**, **one-click download with optional WebP/AVIF → PNG/JPG conversion**, **copy PNG to clipboard**, **Shift Hover Zoom** to preview originals full-size, a **1-second Hover QR Scanner** (silently reveals a _Scan QR_ button only on images containing a QR code; works offline on macOS & Windows), and **offline multi-pass OCR (Tesseract.js)** + **✨ Sharper (AI)** Vision mode. |
| **Region Snip (`Alt+Shift+S`)**   | Drag to capture any region of the viewport (paused video frames, PDFs, canvas) with instant actions: **OCR**, **AI OCR**, **Ask AI**, **Copy PNG**, **Google Lens**, or **Download**.                                                                                                                                                                                                                                                                                                                                              |
| **Text Tools + “…” Popover**      | Floating toolbar on text selection across websites (including SPAs like SoundCloud and embedded iframes): **Copy**, **Google Search**, customizable show/hide delays (`0–1500 ms`), and a **“…”** menu with **instant inline translation directly inside the Popover** (no new tabs, live target language switching, and collapse/close).                                                                                                                                                                                          |
| **Built-in AI Assistant**         | **Ask AI** answers **directly inside the Popover** above the page with one-click quick prompts (_Explain_, _Summarize_, _Simpler_, _Draft reply_) and a custom follow-up input. Works out of the box with no key (Chrome Built-in AI / free cloud endpoint), or connects to **Google Gemini API**, **OpenAI / Groq / OpenRouter / DeepSeek**, local **Ollama**, or opens a web chat (**ChatGPT, Gemini, Claude, DeepSeek, Perplexity, Grok, Le Chat**).                                                                            |
| **Auto-PiP & Per-Site Speed**     | Automatic Picture-in-Picture when switching tabs on **YouTube, Twitch, Kick, and Vimeo** (auto-closes on return) + `Alt + Shift + P` hotkey on any website. **Silent Per-Site Video Speed Memory** remembers whatever playback speed you pick in a site's native video player and restores it automatically on future visits — with zero intrusive overlays over videos.                                                                                                                                                           |
| **Smart Spell Check (T9)**        | Right-click typo suggestions powered by **LanguageTool** across `<input>`, `<textarea>`, and `contenteditable` fields. Suggests up to 3 replacements plus personal dictionary support. Never auto-corrects without your click; `Shift + Right-click` opens the native browser menu.                                                                                                                                                                                                                                                |
| **Smart Tab Return**              | Closing a tab returns you to your **last active tab** (recommended default) or the **opener tab**, rather than jumping to an unrelated neighbor. Handles multi-tab closing chains and supports 3 modes.                                                                                                                                                                                                                                                                                                                            |
| **Smart Search & Layout Fix**     | Works in 3 places: **1)** automatic address bar redirect when mistyping keyboard layouts (`пщщпду` + Enter → `google.com`, ranked by your personal browsing history); **2)** Omnibox mode (`b` + `Space`) with live site suggestions and inline translation; **3)** compact helper bar on Google, Brave Search, Yandex, Bing, and DuckDuckGo.                                                                                                                                                                                      |
| **Backup & Transfer (.json)**     | Export all settings (and optionally your T9 dictionary or AI API key) to a `.json` file or clipboard, and restore instantly via Drag & Drop.                                                                                                                                                                                                                                                                                                                                                                                       |

---

## 9 Design Presets & Customization

Switching a preset updates Settings and every floating toolbar across open tabs in real time:

1. **Liquid Glass** — macOS Tahoe 26 frosted glass, specular highlights, and spring motion
2. **iOS 18** — Apple Control Center soft pill geometry
3. **Modern** — crisp Linear / Raycast minimalism
4. **Retro OS** — classic 90s 3D bevels and sharp edges
5. **Neon Cyber** — deep obsidian with neon accents
6. **Material You** — soft tonal pastel surfaces
7. **Nordic Frost** — cool Scandinavian minimalism (Nord)
8. **Warm Paper** — warm editorial paper & terracotta palette
9. **OLED Noir** — pure high-contrast monochrome

Also customizable: **EN | RU interface language** (top-right of Settings), accent color, glass blur intensity (`0–40 px`), corner roundness, font scale (`90–115%`), theme mode (_System / Light / Dark_), spring animations, and toast notifications. All settings sync automatically via `chrome.storage.sync`.

---

## Quick Install

### Requirements

- **Node.js >= 20.19** and **npm**
- Any Chromium **123+** browser: Brave, Google Chrome, Microsoft Edge, Opera, or Vivaldi

### 1. Build from source

```bash
git clone https://github.com/Teryffy/brave-plus.git
cd brave-plus
npm install
npm run build
```

The production extension is built into `dist/`.

### 2. Load unpacked into your browser

1. Open `brave://extensions` (or `chrome://extensions`).
2. Enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select the `dist/` folder.
4. The **Brave+ Settings** page opens automatically.

> **Why `Load unpacked` instead of a local `.crx`?** Chromium and Brave automatically disable self-signed `.crx` files installed outside the Chrome Web Store. Loading `dist/` directly works reliably and stays enabled across restarts.

---

## Keyboard Shortcuts & Triggers

| Action                                     | Shortcut / Trigger                                                 |
| :----------------------------------------- | :----------------------------------------------------------------- |
| Toggle Picture-in-Picture on any site      | `Alt + Shift + P` (customizable at `brave://extensions/shortcuts`) |
| Screen Region Snip (OCR / AI / Screenshot) | `Alt + Shift + S` (customizable at `brave://extensions/shortcuts`) |
| Hover Zoom (preview full-size image)       | Hold `Shift` while hovering over an image                          |
| Hover QR Code Scanner                      | Hover over an image containing a QR code for `1 second`            |
| Smart Search with live suggestions         | Address bar: `b` + `Space` → type query                            |
| Instant layout-fixed site jump             | Regular address bar: `пщщпду` / `нщгегиу` / `мл` + `Enter`         |
| Native context menu on a misspelled word   | `Shift + Right-click`                                              |
| Dismiss Popover / OCR modal / T9 menu      | `Esc`                                                              |

---

## Architecture

```mermaid
flowchart LR
  CS["Content Script (Shadow DOM)\nImage Tools · Hover QR · Text Tools · Auto-PiP · Speed Memory · T9 · Search Helper"]
  OPT["React Options Page\nEN/RU Switcher · 9 Presets · Live Preview · JSON Backup"]
  SW["MV3 Service Worker\nMessage Router · Smart Tab Return · Omnibox · Address Bar Fix · AI/Translate/LT"]
  OFF["Offscreen Document\nTesseract.js OCR Worker · Offline QR Scanner · Clipboard Fallback"]
  LENS["Lens Uploader Page\nMultipart blob/data upload"]

  CS <-->|"Typed Messages"| SW
  OPT <-->|"chrome.storage.sync + Messages"| SW
  SW <-->|"Offscreen Messages"| OFF
  SW -->|"Session Image"| LENS
```

```text
public/
  manifest.json              # Manifest V3 configuration
  icons/                     # PNG icons (16, 32, 48, 128 px)
scripts/
  generate-icons.mjs         # SDF PNG icon generator
  watch.mjs                  # Watch build for all 3 bundles
  zip.mjs                    # Packages dist/ into release/brave-plus-<ver>.zip
  pack-crx.mjs               # CRX3 signer (internal testing)
src/
  assets/                    # brand.svg and 9-preset design tokens (tahoe.css)
  background/                # MV3 Service Worker
    ai/promptInjector.ts     # Auto-fill prompt helper for Gemini / DeepSeek
    handlers/                # Image, text, AI, QR, and search message handlers
    pip/pipCommand.ts        # Global Alt+Shift+P shortcut
    search/                  # Omnibox (`b `) and address bar layout auto-redirect
    tabs/                    # Smart Tab Return + tab history in storage.local
  components/                # Reusable React UI primitives (CSS Modules)
  content/                   # Content Script (isolated Shadow DOM)
    imageTools/              # Detector, hover toolbar, PNG copy, Hover Zoom, OCR & QR modals
    textTools/               # Selection toolbar, inline Translate & AI Popover
    pip/                     # Auto Picture-in-Picture (YouTube, Twitch, Kick, Vimeo)
    video/                   # Silent per-site video speed memory
    search/                  # Floating Smart Search bar on search engine pages
    snip/                    # Viewport region snipping overlay (Alt+Shift+S)
    spell/                   # Right-click T9 spell suggestions
    ui/                      # TahoeHost, Shadow CSS (9 presets), Lucide SVG icons
  hooks/                     # useSettings, useDictionary
  lens/                      # Multipart uploader for blob/data images to Google Lens
  offscreen/                 # Tesseract.js OCR worker, QR scanner (BarcodeDetector + jsQR), clipboard
  options/                   # React Settings app (EN/RU switcher + 9 sections)
  services/                  # inlineAi, visionOcr, providers, fetchImage, siteIndex, smartSearch, languageTool, translator
  shared/messages.ts         # Strictly typed message protocol
  storage/                   # Schema, 9 presets, sync/local storage, per-site speeds, JSON backup
  utils/                     # i18n, dataUrl, filename, keyboardLayout, language, object, timing
```

---

## Development Scripts

```bash
npm run build         # Type-check + build pages, background, and content bundles into dist/
npm run watch         # Auto-rebuild on file changes
npm run typecheck     # TypeScript strict check (src + node scripts)
npm run lint          # ESLint 10 (strictTypeChecked + react-hooks)
npm run format        # Prettier formatting
npm run format:check  # Check formatting
npm run zip           # Build release/brave-plus-<version>.zip
npm run icons         # Regenerate PNG icons in public/icons/
```

---

## Manifest V3 & Browser Notes

- **Browser internal pages:** Chromium blocks content scripts on `chrome://`, `brave://`, `edge://`, `chrome-extension://`, Chrome Web Store, and the built-in PDF viewer.
- **Auto Picture-in-Picture:** Chromium requires the site permission _"Automatic picture-in-picture"_ (`MediaSession` `enterpictureinpicture`) for click-free auto-PiP. You can also press `Alt + Shift + P` on any site to toggle PiP reliably.
- **Copying images on HTTP:** `navigator.clipboard.write(ClipboardItem)` is restricted to secure contexts (`https://`, `localhost`). Text copying includes an offscreen fallback.
- **Offline OCR (Tesseract.js) & QR Scanner:** The worker, WASM cores, and **English (`eng`) + Russian (`rus`)** models are bundled locally inside `dist/vendor/tesseract/` so OCR works offline without hanging (including WebP/AVIF images). Additional languages download on demand and cache in IndexedDB. QR scanning uses native `BarcodeDetector` when available (macOS) with an automatic offline `jsQR` fallback (Windows/Linux).
- **Free AI / LanguageTool limits:** The built-in key-less cloud AI is rate-limited to ~1 request every 45s. For instant unlimited answers, add a free **Google Gemini API** or **Groq** key — or point to local **Ollama** — in **Settings → AI**. You can also point **Spell Check (T9)** to a self-hosted LanguageTool server.
