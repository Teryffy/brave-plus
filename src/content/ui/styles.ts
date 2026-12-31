/**
 * Isolated macOS Tahoe (macOS 26) Liquid Glass styles injected into our Shadow DOM.
 * Completely insulated from host-page CSS resets and typography rules.
 */
export const TAHOE_SHADOW_CSS = /* css */ `
:host {
  all: initial;
  --bp-font: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', 'Helvetica Neue', system-ui, sans-serif;
  --bp-ease-spring: cubic-bezier(0.22, 1.18, 0.36, 1);
  --bp-ease-exit: cubic-bezier(0.4, 0, 1, 1);
  --bp-blur: 26px;
  --bp-font-scale: 1;
  --bp-r-toolbar: 16px;
  --bp-r-popover: 18px;
  --bp-r-btn: 11px;
  --bp-accent-fg: #ffffff;

  /* Light Liquid Glass (default) */
  --bp-glass: rgba(255, 255, 255, 0.72);
  --bp-glass-strong: rgba(255, 255, 255, 0.86);
  --bp-glass-hover: rgba(255, 255, 255, 0.92);
  --bp-glass-press: rgba(15, 23, 42, 0.08);
  --bp-glass-border: rgba(255, 255, 255, 0.76);
  --bp-glass-rim: rgba(15, 23, 42, 0.1);
  --bp-glass-sheen: linear-gradient(180deg, rgba(255, 255, 255, 0.56) 0%, rgba(255, 255, 255, 0.04) 55%, rgba(255, 255, 255, 0.18) 100%);
  --bp-specular: inset 0 1px 0 rgba(255, 255, 255, 0.9), inset 0 -0.5px 0 rgba(15, 23, 42, 0.06);
  --bp-shadow:
    0 14px 36px rgba(15, 23, 42, 0.14),
    0 4px 12px rgba(15, 23, 42, 0.08),
    0 0 0 0.5px var(--bp-glass-rim);
  --bp-shadow-popover:
    0 24px 56px rgba(15, 23, 42, 0.18),
    0 6px 18px rgba(15, 23, 42, 0.09),
    0 0 0 0.5px var(--bp-glass-rim);

  --bp-text: #0f172a;
  --bp-text-muted: rgba(15, 23, 42, 0.58);
  --bp-sep: rgba(15, 23, 42, 0.09);
  --bp-btn-hover: rgba(15, 23, 42, 0.075);
  --bp-btn-active: rgba(15, 23, 42, 0.13);
  --bp-accent: #007aff;
  --bp-accent-soft: rgba(0, 122, 255, 0.14);
  --bp-green: #248a3d;
  --bp-green-bg: rgba(52, 199, 89, 0.16);
  --bp-red: #d70015;
  --bp-red-bg: rgba(255, 59, 48, 0.14);
  --bp-field-bg: rgba(15, 23, 42, 0.05);
}

:host([data-resolved-theme='dark']) {
  --bp-glass: rgba(34, 37, 46, 0.74);
  --bp-glass-strong: rgba(40, 44, 54, 0.88);
  --bp-glass-hover: rgba(58, 63, 76, 0.9);
  --bp-glass-press: rgba(255, 255, 255, 0.14);
  --bp-glass-border: rgba(255, 255, 255, 0.16);
  --bp-glass-rim: rgba(0, 0, 0, 0.55);
  --bp-glass-sheen: linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.02) 55%, rgba(255, 255, 255, 0.06) 100%);
  --bp-specular: inset 0 1px 0 rgba(255, 255, 255, 0.18), inset 0 -0.5px 0 rgba(0, 0, 0, 0.45);
  --bp-shadow:
    0 16px 40px rgba(0, 0, 0, 0.45),
    0 4px 14px rgba(0, 0, 0, 0.28),
    0 0 0 0.5px rgba(255, 255, 255, 0.1);
  --bp-shadow-popover:
    0 28px 64px rgba(0, 0, 0, 0.58),
    0 8px 22px rgba(0, 0, 0, 0.34),
    0 0 0 0.5px rgba(255, 255, 255, 0.12);

  --bp-text: rgba(255, 255, 255, 0.94);
  --bp-text-muted: rgba(255, 255, 255, 0.58);
  --bp-sep: rgba(255, 255, 255, 0.11);
  --bp-btn-hover: rgba(255, 255, 255, 0.12);
  --bp-btn-active: rgba(255, 255, 255, 0.2);
  --bp-accent: #0a84ff;
  --bp-accent-soft: rgba(10, 132, 255, 0.24);
  --bp-green: #32d74b;
  --bp-green-bg: rgba(48, 209, 88, 0.2);
  --bp-red: #ff6961;
  --bp-red-bg: rgba(255, 69, 58, 0.22);
  --bp-field-bg: rgba(255, 255, 255, 0.07);
}

/* 9 Style Presets for floating content-script UI */
:host([data-preset='ios-18']) {
  --bp-r-toolbar: 22px;
  --bp-r-popover: 24px;
  --bp-r-btn: 14px;
  --bp-glass: rgba(248, 250, 252, 0.8);
  --bp-glass-strong: rgba(255, 255, 255, 0.92);
}
:host([data-preset='ios-18'][data-resolved-theme='dark']) {
  --bp-glass: rgba(40, 42, 50, 0.82);
  --bp-glass-strong: rgba(50, 52, 62, 0.92);
}

:host([data-preset='modern']) {
  --bp-r-toolbar: 10px;
  --bp-r-popover: 12px;
  --bp-r-btn: 7px;
  --bp-glass: rgba(255, 255, 255, 0.96);
  --bp-glass-strong: #ffffff;
  --bp-glass-sheen: none;
  --bp-specular: none;
  --bp-glass-border: #e2e8f0;
  --bp-accent: #4f46e5;
  --bp-accent-soft: rgba(79, 70, 229, 0.14);
}
:host([data-preset='modern'][data-resolved-theme='dark']) {
  --bp-glass: rgba(22, 25, 32, 0.96);
  --bp-glass-strong: #1b1f29;
  --bp-glass-border: rgba(255, 255, 255, 0.12);
  --bp-accent: #6366f1;
}

:host([data-preset='retro']) {
  --bp-font: 'Geneva', 'Tahoma', ui-monospace, monospace;
  --bp-r-toolbar: 2px;
  --bp-r-popover: 3px;
  --bp-r-btn: 2px;
  --bp-glass: #d4d0c8;
  --bp-glass-strong: #dedad2;
  --bp-glass-hover: #eae6de;
  --bp-glass-sheen: none;
  --bp-glass-border: #ffffff;
  --bp-specular: inset 1.5px 1.5px 0 #ffffff, inset -1.5px -1.5px 0 #808080, 1px 1px 0 #000000;
  --bp-shadow: 4px 4px 0 rgba(0, 0, 0, 0.35);
  --bp-shadow-popover: 5px 5px 0 rgba(0, 0, 0, 0.42);
  --bp-text: #111111;
  --bp-text-muted: #404040;
  --bp-field-bg: #ffffff;
  --bp-accent: #000080;
  --bp-accent-soft: rgba(0, 0, 128, 0.16);
}
:host([data-preset='retro'][data-resolved-theme='dark']) {
  --bp-glass: #2e3239;
  --bp-glass-strong: #373c44;
  --bp-glass-hover: #424852;
  --bp-glass-border: #5a616e;
  --bp-specular: inset 1.5px 1.5px 0 rgba(255, 255, 255, 0.2), inset -1.5px -1.5px 0 rgba(0, 0, 0, 0.7);
  --bp-text: #f0f2f5;
  --bp-text-muted: #b8bfc9;
  --bp-field-bg: #1e2127;
  --bp-accent: #3b82f6;
}

:host([data-preset='cyberpunk']) {
  --bp-r-toolbar: 6px;
  --bp-r-popover: 8px;
  --bp-r-btn: 5px;
  --bp-glass: rgba(14, 12, 32, 0.9);
  --bp-glass-strong: rgba(18, 16, 42, 0.95);
  --bp-glass-hover: rgba(28, 25, 62, 0.96);
  --bp-glass-border: rgba(0, 240, 255, 0.5);
  --bp-specular: inset 0 1px 0 rgba(0, 240, 255, 0.4), 0 0 18px rgba(0, 240, 255, 0.18);
  --bp-shadow: 0 14px 36px rgba(0, 0, 0, 0.65), 0 0 18px rgba(0, 240, 255, 0.2);
  --bp-shadow-popover: 0 22px 54px rgba(0, 0, 0, 0.75), 0 0 26px rgba(255, 42, 133, 0.22);
  --bp-text: #eefcff;
  --bp-text-muted: rgba(196, 244, 255, 0.68);
  --bp-sep: rgba(0, 240, 255, 0.2);
  --bp-btn-hover: rgba(0, 240, 255, 0.16);
  --bp-field-bg: rgba(0, 240, 255, 0.08);
  --bp-accent: #00d8e8;
  --bp-accent-soft: rgba(0, 216, 232, 0.24);
  --bp-accent-fg: #051018;
}

:host([data-preset='material-you']) {
  --bp-r-toolbar: 22px;
  --bp-r-popover: 24px;
  --bp-r-btn: 14px;
  --bp-glass: rgba(246, 240, 252, 0.94);
  --bp-glass-strong: #faf6ff;
  --bp-glass-sheen: none;
  --bp-specular: none;
  --bp-glass-border: rgba(103, 80, 164, 0.2);
  --bp-text: #1d1b20;
  --bp-text-muted: #49454f;
  --bp-field-bg: rgba(103, 80, 164, 0.08);
  --bp-accent: #6750a4;
  --bp-accent-soft: rgba(103, 80, 164, 0.16);
}
:host([data-preset='material-you'][data-resolved-theme='dark']) {
  --bp-glass: rgba(34, 31, 41, 0.94);
  --bp-glass-strong: #2b2834;
  --bp-glass-border: rgba(208, 188, 255, 0.2);
  --bp-text: #e6e0e9;
  --bp-text-muted: #cac4d0;
  --bp-field-bg: rgba(208, 188, 255, 0.09);
  --bp-accent: #b69df8;
  --bp-accent-fg: #21005d;
}

:host([data-preset='nordic']) {
  --bp-r-toolbar: 12px;
  --bp-r-popover: 15px;
  --bp-r-btn: 9px;
  --bp-glass: rgba(236, 239, 244, 0.9);
  --bp-glass-strong: rgba(245, 247, 250, 0.96);
  --bp-glass-border: rgba(76, 86, 106, 0.2);
  --bp-text: #2e3440;
  --bp-text-muted: #4c566a;
  --bp-field-bg: rgba(76, 86, 106, 0.08);
  --bp-accent: #5e81ac;
  --bp-accent-soft: rgba(94, 129, 172, 0.18);
}
:host([data-preset='nordic'][data-resolved-theme='dark']) {
  --bp-glass: rgba(46, 52, 64, 0.92);
  --bp-glass-strong: rgba(59, 66, 82, 0.96);
  --bp-glass-border: rgba(216, 222, 233, 0.16);
  --bp-text: #eceff4;
  --bp-text-muted: #d8dee9;
  --bp-field-bg: rgba(216, 222, 233, 0.08);
  --bp-accent: #88c0d0;
  --bp-accent-fg: #1b222c;
}

:host([data-preset='warm-paper']) {
  --bp-r-toolbar: 13px;
  --bp-r-popover: 16px;
  --bp-r-btn: 9px;
  --bp-glass: rgba(252, 248, 240, 0.94);
  --bp-glass-strong: #fffdf8;
  --bp-glass-border: rgba(110, 84, 58, 0.22);
  --bp-text: #271f18;
  --bp-text-muted: #685848;
  --bp-field-bg: rgba(110, 84, 58, 0.08);
  --bp-accent: #c2592b;
  --bp-accent-soft: rgba(194, 89, 43, 0.15);
}
:host([data-preset='warm-paper'][data-resolved-theme='dark']) {
  --bp-glass: rgba(34, 29, 25, 0.94);
  --bp-glass-strong: #2c251f;
  --bp-glass-border: rgba(242, 224, 200, 0.16);
  --bp-text: #f5ede2;
  --bp-text-muted: #b9a896;
  --bp-field-bg: rgba(242, 224, 200, 0.08);
  --bp-accent: #e07a4d;
  --bp-accent-fg: #1d120c;
}

:host([data-preset='oled-noir']) {
  --bp-r-toolbar: 11px;
  --bp-r-popover: 14px;
  --bp-r-btn: 8px;
  --bp-glass: #ffffff;
  --bp-glass-strong: #ffffff;
  --bp-glass-sheen: none;
  --bp-specular: none;
  --bp-glass-border: rgba(0, 0, 0, 0.2);
  --bp-text: #09090b;
  --bp-text-muted: #52525b;
  --bp-field-bg: #f4f4f5;
  --bp-accent: #18181b;
  --bp-accent-fg: #ffffff;
}
:host([data-preset='oled-noir'][data-resolved-theme='dark']) {
  --bp-glass: #070709;
  --bp-glass-strong: #0e0e11;
  --bp-glass-hover: #1a1a1f;
  --bp-glass-border: rgba(255, 255, 255, 0.26);
  --bp-text: #ffffff;
  --bp-text-muted: #a1a1aa;
  --bp-field-bg: #16161a;
  --bp-accent: #ffffff;
  --bp-accent-fg: #000000;
}

/* Accent color overrides */
:host([data-accent='blue']) { --bp-accent: #007aff; --bp-accent-soft: rgba(0, 122, 255, 0.18); --bp-accent-fg: #ffffff; }
:host([data-accent='purple']) { --bp-accent: #af52de; --bp-accent-soft: rgba(175, 82, 222, 0.2); --bp-accent-fg: #ffffff; }
:host([data-accent='pink']) { --bp-accent: #ff2d55; --bp-accent-soft: rgba(255, 45, 85, 0.18); --bp-accent-fg: #ffffff; }
:host([data-accent='green']) { --bp-accent: #28a745; --bp-accent-soft: rgba(40, 167, 69, 0.2); --bp-accent-fg: #ffffff; }
:host([data-accent='orange']) { --bp-accent: #ff9500; --bp-accent-soft: rgba(255, 149, 0, 0.2); --bp-accent-fg: #ffffff; }
:host([data-accent='mono']) { --bp-accent: #27272a; --bp-accent-soft: rgba(113, 113, 122, 0.2); --bp-accent-fg: #ffffff; }
:host([data-accent='mono'][data-resolved-theme='dark']) { --bp-accent: #f4f4f5; --bp-accent-fg: #09090b; }

:host([data-radius='compact']) {
  --bp-r-toolbar: 8px;
  --bp-r-popover: 10px;
  --bp-r-btn: 6px;
}
:host([data-radius='round']) {
  --bp-r-toolbar: 24px;
  --bp-r-popover: 26px;
  --bp-r-btn: 16px;
}

*, *::before, *::after {
  box-sizing: border-box;
  font-family: var(--bp-font);
  -webkit-font-smoothing: antialiased;
}

.bp-layer {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 2147483646;
}

/* Liquid Glass surface base */
.bp-glass {
  position: fixed;
  pointer-events: auto;
  color: var(--bp-text);
  background: var(--bp-glass);
  background-image: var(--bp-glass-sheen);
  backdrop-filter: blur(var(--bp-blur, 26px)) saturate(190%);
  -webkit-backdrop-filter: blur(var(--bp-blur, 26px)) saturate(190%);
  border: 1px solid var(--bp-glass-border);
  box-shadow: var(--bp-shadow), var(--bp-specular);
  user-select: none;
  will-change: transform, opacity, filter;
}

.bp-glass-popover {
  background: var(--bp-glass-strong);
  box-shadow: var(--bp-shadow-popover), var(--bp-specular);
  border-radius: var(--bp-r-popover);
}

/* Spring animations (150-240ms) */
.bp-animated {
  opacity: 0;
  transform: scale(0.92) translateY(4px);
  filter: blur(6px);
  transition:
    opacity 200ms var(--bp-ease-spring),
    transform 220ms var(--bp-ease-spring),
    filter 190ms var(--bp-ease-spring);
}

.bp-animated[data-open='true'] {
  opacity: var(--bp-panel-opacity, 1);
  transform: scale(1) translateY(0);
  filter: blur(0);
}

.bp-animated[data-open='false'] {
  opacity: 0;
  transform: scale(0.94) translateY(2px);
  filter: blur(0);
  pointer-events: none;
  transition:
    opacity 150ms var(--bp-ease-exit),
    transform 150ms var(--bp-ease-exit);
}

:host([data-animations='false']) .bp-animated,
:host([data-animations='false']) .bp-animated[data-open='true'],
:host([data-animations='false']) .bp-animated[data-open='false'] {
  transition: none !important;
  filter: none !important;
  transform: none !important;
}

/* Floating toolbars (Image Tools & Text Tools) */
.bp-toolbar {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 5px;
  border-radius: var(--bp-r-toolbar);
  transition:
    opacity 200ms var(--bp-ease-spring),
    transform 220ms var(--bp-ease-spring),
    filter 190ms var(--bp-ease-spring),
    background-color 180ms ease;
}

.bp-toolbar:hover {
  background: var(--bp-glass-hover);
}

.bp-toolbar[data-size='small'] {
  padding: 4px;
  border-radius: 14px;
  gap: 2px;
}

.bp-toolbar[data-size='large'] {
  padding: 6px;
  border-radius: 18px;
  gap: 4px;
}

/* macOS Liquid Glass icon buttons (no ripple) */
.bp-icon-btn {
  appearance: none;
  border: none;
  margin: 0;
  padding: 0;
  width: 34px;
  height: 34px;
  border-radius: var(--bp-r-btn);
  background: transparent;
  color: var(--bp-text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  transition:
    background-color 160ms ease,
    transform 180ms var(--bp-ease-spring),
    filter 160ms ease,
    color 160ms ease;
}

.bp-toolbar[data-size='small'] .bp-icon-btn {
  width: 30px;
  height: 30px;
  border-radius: 10px;
}

.bp-toolbar[data-size='large'] .bp-icon-btn {
  width: 38px;
  height: 38px;
  border-radius: 12px;
}

.bp-icon-btn:hover {
  background: var(--bp-btn-hover);
  transform: scale(1.06);
  filter: brightness(1.06);
}

.bp-icon-btn:active {
  background: var(--bp-btn-active);
  transform: scale(0.95);
}

.bp-icon-btn[data-active='true'] {
  background: var(--bp-accent-soft);
  color: var(--bp-accent);
}

.bp-icon-btn[data-success='true'] {
  background: var(--bp-green-bg);
  color: var(--bp-green);
}

.bp-icon-btn:disabled {
  opacity: 0.5;
  cursor: default;
  transform: none;
}

.bp-divider {
  width: 1px;
  height: 18px;
  background: var(--bp-sep);
  margin: 0 2px;
  flex-shrink: 0;
}

/* Text-toolbar compact pill buttons */
.bp-pill-btn {
  appearance: none;
  border: none;
  margin: 0;
  height: 32px;
  padding: 0 10px;
  border-radius: 11px;
  background: transparent;
  color: var(--bp-text);
  font-size: 12.5px;
  font-weight: 500;
  letter-spacing: -0.01em;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background-color 160ms ease,
    transform 180ms var(--bp-ease-spring),
    filter 160ms ease,
    color 160ms ease;
}

.bp-pill-btn:hover {
  background: var(--bp-btn-hover);
  transform: scale(1.03);
}

.bp-pill-btn:active {
  background: var(--bp-btn-active);
  transform: scale(0.96);
}

.bp-pill-btn[data-active='true'] {
  background: var(--bp-accent-soft);
  color: var(--bp-accent);
}

.bp-pill-btn[data-success='true'] {
  background: var(--bp-green-bg);
  color: var(--bp-green);
}

/* macOS Popover ("…" menu & inline translation) */
.bp-popover {
  min-width: 210px;
  max-width: 380px;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.bp-popover-item {
  appearance: none;
  border: none;
  margin: 0;
  width: 100%;
  padding: 8px 11px;
  border-radius: 11px;
  background: transparent;
  color: var(--bp-text);
  font-size: 13.5px;
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  text-align: left;
  cursor: pointer;
  transition:
    background-color 150ms ease,
    transform 160ms var(--bp-ease-spring);
}

.bp-popover-item:hover {
  background: var(--bp-btn-hover);
}

.bp-popover-item:active {
  background: var(--bp-btn-active);
  transform: scale(0.985);
}

.bp-popover-item-left {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.bp-popover-meta {
  font-size: 11.5px;
  color: var(--bp-text-muted);
  font-weight: 500;
  flex-shrink: 0;
}

.bp-popover-sep {
  height: 1px;
  background: var(--bp-sep);
  margin: 4px 6px;
}

.bp-popover-heading {
  padding: 6px 11px 4px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--bp-text-muted);
}

/* Inline translation panel inside Popover */
.bp-translate-panel {
  width: 340px;
  max-width: calc(100vw - 24px);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  user-select: text;
}

.bp-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  user-select: none;
}

.bp-panel-title {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.bp-header-actions {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.bp-mini-btn {
  appearance: none;
  border: none;
  margin: 0;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: transparent;
  color: var(--bp-text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease, transform 150ms var(--bp-ease-spring);
}

.bp-mini-btn:hover {
  background: var(--bp-btn-hover);
  color: var(--bp-text);
  transform: scale(1.06);
}

.bp-mini-btn:active {
  transform: scale(0.94);
}

.bp-lang-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--bp-text-muted);
  user-select: none;
}

.bp-lang-badge {
  padding: 3px 8px;
  border-radius: 8px;
  background: var(--bp-field-bg);
  color: var(--bp-text);
  font-size: 12px;
  font-weight: 500;
}

.bp-select {
  appearance: none;
  border: 1px solid var(--bp-sep);
  border-radius: 8px;
  background: var(--bp-field-bg);
  color: var(--bp-text);
  font-size: 12px;
  font-weight: 500;
  padding: 3px 10px;
  cursor: pointer;
  outline: none;
}

.bp-select:focus {
  border-color: var(--bp-accent);
}

.bp-translate-body {
  background: var(--bp-field-bg);
  border-radius: 12px;
  padding: 10px 12px;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--bp-text);
  max-height: 220px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-word;
}

.bp-translate-body[data-collapsed='true'] {
  display: none;
}

.bp-panel-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  user-select: none;
}

.bp-btn-primary {
  appearance: none;
  border: none;
  margin: 0;
  height: 30px;
  padding: 0 12px;
  border-radius: 10px;
  background: var(--bp-accent);
  color: var(--bp-accent-fg, #ffffff);
  font-size: 12.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: filter 150ms ease, transform 160ms var(--bp-ease-spring);
}

.bp-btn-primary:hover {
  filter: brightness(1.08);
  transform: scale(1.02);
}

.bp-btn-primary:active {
  transform: scale(0.97);
}

.bp-btn-ghost {
  appearance: none;
  border: none;
  margin: 0;
  height: 30px;
  padding: 0 10px;
  border-radius: 10px;
  background: var(--bp-field-bg);
  color: var(--bp-text);
  font-size: 12.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: background-color 150ms ease, transform 160ms var(--bp-ease-spring);
}

.bp-btn-ghost:hover {
  background: var(--bp-btn-hover);
}

.bp-btn-ghost:active {
  transform: scale(0.97);
}

/* Floating OCR HUD modal */
.bp-ocr-modal {
  width: 420px;
  max-width: calc(100vw - 24px);
  border-radius: 20px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  user-select: text;
}

.bp-ocr-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  cursor: grab;
  user-select: none;
}

.bp-ocr-header:active {
  cursor: grabbing;
}

.bp-ocr-textarea {
  width: 100%;
  min-height: 150px;
  max-height: 320px;
  resize: vertical;
  border: 1px solid var(--bp-sep);
  border-radius: 12px;
  padding: 10px 12px;
  background: var(--bp-field-bg);
  color: var(--bp-text);
  font-size: 13.5px;
  line-height: 1.5;
  outline: none;
}

.bp-ocr-textarea:focus {
  border-color: var(--bp-accent);
}

.bp-progress-box {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 12px;
  border-radius: 12px;
  background: var(--bp-field-bg);
}

.bp-progress-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12.5px;
  color: var(--bp-text-muted);
}

.bp-progress-track {
  height: 5px;
  border-radius: 999px;
  background: var(--bp-sep);
  overflow: hidden;
}

.bp-progress-bar {
  height: 100%;
  border-radius: 999px;
  background: var(--bp-accent);
  width: 12%;
  transition: width 180ms ease;
}

/* Spell check T9 context menu */
.bp-spell-menu {
  min-width: 224px;
  max-width: 300px;
  padding: 6px;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.bp-spell-option {
  appearance: none;
  border: none;
  margin: 0;
  width: 100%;
  padding: 7px 10px;
  border-radius: 10px;
  background: transparent;
  color: var(--bp-text);
  font-size: 13.5px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 9px;
  text-align: left;
  cursor: pointer;
  transition: background-color 140ms ease, transform 150ms var(--bp-ease-spring);
}

.bp-spell-option:hover {
  background: var(--bp-accent);
  color: #ffffff;
}

.bp-spell-option:hover .bp-spell-check {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.22);
}

.bp-spell-option:active {
  transform: scale(0.98);
}

.bp-spell-check {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  background: var(--bp-green-bg);
  color: var(--bp-green);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.bp-spell-hint {
  padding: 4px 10px 2px;
  font-size: 11px;
  color: var(--bp-text-muted);
}

.bp-error {
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--bp-red-bg);
  color: var(--bp-red);
  font-size: 12.5px;
  line-height: 1.45;
}

.bp-loading {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--bp-text-muted);
  padding: 6px 2px;
}

/* Liquid Glass Toast */
.bp-toast-stack {
  position: fixed;
  bottom: 22px;
  right: 22px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  pointer-events: none;
  z-index: 2147483647;
}

.bp-toast {
  position: relative;
  padding: 9px 14px;
  border-radius: 14px;
  font-size: 13px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  pointer-events: auto;
}

.bp-toast[data-tone='success'] .bp-toast-icon {
  color: var(--bp-green);
}

.bp-toast[data-tone='error'] .bp-toast-icon {
  color: var(--bp-red);
}

.bp-icon {
  display: block;
  flex-shrink: 0;
}

@keyframes bp-spin {
  to {
    transform: rotate(360deg);
  }
}

.bp-spin {
  animation: bp-spin 850ms linear infinite;
}

/* Inline AI Popover */
.bp-ai-panel {
  width: 388px;
  max-width: calc(100vw - 24px);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  user-select: text;
}

.bp-ai-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  user-select: none;
}

.bp-ai-chip {
  appearance: none;
  border: 1px solid var(--bp-sep);
  margin: 0;
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--bp-field-bg);
  color: var(--bp-text);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease, transform 150ms var(--bp-ease-spring);
}

.bp-ai-chip:hover {
  background: var(--bp-btn-hover);
}

.bp-ai-chip[data-active='true'] {
  background: var(--bp-accent-soft);
  border-color: var(--bp-accent);
  color: var(--bp-accent);
}

.bp-ai-answer {
  background: var(--bp-field-bg);
  border-radius: 12px;
  padding: 10px 12px;
  font-size: calc(13.5px * var(--bp-font-scale, 1));
  line-height: 1.55;
  color: var(--bp-text);
  max-height: 260px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-word;
}

.bp-ai-input-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.bp-ai-input {
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0 10px;
  border-radius: 10px;
  border: 1px solid var(--bp-sep);
  background: var(--bp-field-bg);
  color: var(--bp-text);
  font-family: inherit;
  font-size: 12.5px;
  outline: none;
}

.bp-ai-input:focus {
  border-color: var(--bp-accent);
}

.bp-ai-footer-btns {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

/* Floating Smart Search Helper on Google/Brave/Yandex/Bing/DDG */
.bp-search-helper {
  width: min(560px, calc(100vw - 24px));
  padding: 9px 12px;
  border-radius: var(--bp-r-popover);
  display: flex;
  flex-direction: column;
  gap: 7px;
  z-index: 2147483645;
}

.bp-search-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.bp-search-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--bp-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-right: 2px;
}

.bp-search-pill {
  appearance: none;
  border: 1px solid var(--bp-sep);
  margin: 0;
  height: 27px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--bp-field-bg);
  color: var(--bp-text);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 500;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: background-color 140ms ease, transform 150ms var(--bp-ease-spring), border-color 140ms ease;
}

.bp-search-pill:hover {
  background: var(--bp-accent-soft);
  border-color: var(--bp-accent);
  transform: scale(1.02);
}

.bp-search-pill-primary {
  background: var(--bp-accent);
  border-color: transparent;
  color: var(--bp-accent-fg, #ffffff);
}

.bp-search-pill-primary:hover {
  background: var(--bp-accent);
  filter: brightness(1.08);
  color: var(--bp-accent-fg, #ffffff);
}

.bp-search-close {
  margin-left: auto;
}

/* Screen Snip Overlay (Alt+Shift+S) */
.bp-snip-backdrop {
  position: fixed;
  inset: 0;
  pointer-events: auto;
  cursor: crosshair;
  background: rgba(10, 14, 24, 0.34);
  z-index: 2147483647;
  user-select: none;
}

.bp-snip-hint {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  padding: 8px 15px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}

.bp-snip-box {
  position: fixed;
  border: 2px solid var(--bp-accent);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.06);
  box-shadow: 0 0 0 9999px rgba(10, 14, 24, 0.44), 0 8px 28px rgba(0, 0, 0, 0.35);
  pointer-events: none;
  display: none;
}

.bp-snip-size {
  position: absolute;
  top: -28px;
  left: 0;
  padding: 2px 8px;
  border-radius: 7px;
  background: rgba(15, 23, 42, 0.85);
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.bp-snip-actions {
  z-index: 2147483647;
  gap: 4px;
  padding: 5px 6px;
}

/* Hover Zoom Preview (hold Shift on image) */
.bp-zoom-card {
  position: fixed;
  z-index: 2147483646;
  padding: 6px;
  border-radius: 18px;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-width: min(86vw, 1100px);
  max-height: min(86vh, 840px);
}

.bp-zoom-img {
  display: block;
  max-width: min(84vw, 1080px);
  max-height: min(80vh, 790px);
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.08);
}

.bp-zoom-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 6px 2px;
  font-size: 11px;
  font-weight: 500;
  color: var(--bp-text-muted);
}

/* Video Enhancer floating pill */
.bp-video-bar {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 4px 6px;
  border-radius: 14px;
  z-index: 2147483645;
}

.bp-video-val {
  appearance: none;
  border: none;
  margin: 0;
  height: 28px;
  padding: 0 7px;
  border-radius: 9px;
  background: transparent;
  color: var(--bp-text);
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}

.bp-video-val:hover {
  background: var(--bp-btn-hover);
}

.bp-video-val[data-active='true'] {
  background: var(--bp-accent-soft);
  color: var(--bp-accent);
}

.bp-video-step {
  appearance: none;
  border: none;
  margin: 0;
  width: 24px;
  height: 28px;
  border-radius: 8px;
  background: transparent;
  color: var(--bp-text-muted);
  font-size: 14px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}

.bp-video-step:hover {
  background: var(--bp-btn-hover);
  color: var(--bp-text);
}

/* Hover QR Scanner button & result modal */
.bp-qr-pill {
  appearance: none;
  border: none;
  margin: 0;
  height: 30px;
  padding: 0 10px;
  border-radius: 10px;
  background: var(--bp-accent);
  color: #ffffff;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
  cursor: pointer;
  animation: bpQrPop 200ms var(--bp-ease-spring);
  transition: filter 140ms ease, transform 150ms var(--bp-ease-spring);
}

.bp-qr-pill:hover {
  filter: brightness(1.08);
  transform: scale(1.03);
}

.bp-qr-pill:active {
  transform: scale(0.96);
}

@keyframes bpQrPop {
  from {
    opacity: 0;
    transform: scale(0.86);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.bp-qr-modal {
  width: 356px;
  max-width: calc(100vw - 24px);
  border-radius: 18px;
  padding: 13px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  user-select: text;
  z-index: 2147483647;
}

.bp-qr-body {
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--bp-sep);
  background: var(--bp-field-bg);
  color: var(--bp-text);
  font-size: 13px;
  line-height: 1.45;
  word-break: break-word;
  max-height: 180px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.bp-qr-kv {
  font-weight: 500;
}

.bp-qr-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  flex-wrap: wrap;
}
`;
