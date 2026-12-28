# Design system

Applies to version 3.1.0 of `index.html`, `ar.html` and `404.html`. Every token lives at the top of `index.css`.

## Colour

| Token | Dark (default) | Light | Used for |
|---|---|---|---|
| `--bg` | `#0e1012` | `#f7f9fc` | Page background |
| `--surface` | `#161a1d` | `#ffffff` | Cards, dialog, badge |
| `--band` | `#13181b` | `#eaf0f5` | Full-width band behind Projects and Contact |
| `--surface-2` | `#1d2327` | `#edf2f6` | Tags, diagram panel |
| `--text` | `#f0ede8` | `#1c2b3d` | Headings, lead text |
| `--text-2` | `#b9c1ca` | `#46566a` | Body copy |
| `--text-3` | `#98a3ae` | `#586779` | Captions, dates |
| `--accent` | `#4dbb8a` | `#0a7049` | Links, primary button, active states |
| `--on-accent` | `#06170f` | `#ffffff` | Text on accent |
| `--line` | `#2a3138` | `#d6dee7` | Card and divider borders |
| `--control-line` | `#56616c` | `#7e8c9b` | Button outlines |

Contrast ratios, dark / light (WCAG AA needs 4.5 for text):

| Text | on `--bg` | on `--surface` | on `--surface-2` |
|---|---|---|---|
| `--text` | 16.33 / 13.62 | 14.99 / 14.36 | 13.60 / 12.74 |
| `--text-2` | 10.48 / 7.11 | 9.62 / 7.50 | 8.73 / 6.66 |
| `--text-3` | 7.43 / 5.48 | 6.82 / 5.78 | 6.19 / 5.13 |
| `--accent` | 7.98 / 5.81 | 7.33 / 6.13 | 6.65 / 5.44 |

## Type

- **Space Grotesk** (one variable file, 300–700) for everything people read or press.
- **IBM Plex Mono** only for dates, languages, the network diagram and short card labels.
- **IBM Plex Sans Arabic** (400, 600) replaces both on the Arabic page; letter-spacing is 0 there because tracking breaks joined letters.
- Smallest text is 12px. Paragraphs stop at about 66 characters.

## Layout

- The root size is 16px up to a 1500px window, then grows (about 20px at 2560px). Use `rem`, not `px`, for anything that should grow with it.
- Breakpoints: 1080px (menu button), 900px (single-column features), 720px (phone hero), 480px, and landscape under 500px tall.

## Components

| Component | Class | Notes |
|---|---|---|
| Buttons | `.btn--primary`, `.btn--ghost` | 48px tall. One filled button per group. |
| ID badge | `.badge` | Swings on load and on click, tilts with a mouse. |
| Moving strips | `[data-marquee]` | The copy is made by JS, hidden from screen readers. The pause button stops all looping motion. |
| Credential | `.cert` | A plain link; JS opens it in the dialog. `data-category`, `data-featured`, `data-links`. |
| Dialog | `.dlg` | Native `<dialog>`. Drive files are framed; issuer sites get an "open in new tab" card. |
| Contact knobs | `.knob` | The notch turns on hover. |

## Rules

1. Buttons and stand-alone links are at least 44px tall.
2. All content and links work without JavaScript.
3. `prefers-reduced-motion` removes every animation; the canvas and strips stay still.
4. Use logical properties (`inline-start`, not `left`) so the Arabic page mirrors by itself.
5. No inline `style` attributes: the CSP blocks them.
6. After changing CSS or JS, raise the `?v=` number in the three HTML files.
7. Run `npm test` before pushing.
