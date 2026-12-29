# Design system

Applies to version 5.8.0 of every page. Every token lives at the top of `index.css`.

**Idea:** verify, don't trust. A claim on the page links to the certificate, job or project behind it.

## Colour

| Token | Dark (default) | Light | Used for |
|---|---|---|---|
| `--bg` | `#06110e` | `#f6faf8` | Page background, firewall demo |
| `--surface` | `#0c1c17` | `#fff` | Project panel, dialog, badge |
| `--band` | `#0a1814` | `#e9f3ee` | Full-width band behind Projects |
| `--surface-2` | `#142a23` | `#e7f1ec` | Dialog viewer, rule being checked |
| `--text` | `#f1f8f4` | `#0b211a` | Headings, lead text |
| `--text-2` | `#b6cac1` | `#3b534a` | Body copy |
| `--text-3` | `#8fa89e` | `#526960` | Captions, dates |
| `--accent` | `#3fd89a` | `#00704a` | Links, primary button, "Allow" |
| `--deny` | `#ff5257` | `#c8102e` | Red words and lines: "Deny", the ring where a packet is stopped, "Critical" in the audit result |
| `--deny-fill` | `#dc1f31` | `#c8102e` | Red areas with white text: a stopped packet, the "Blocked" tag |
| `--line` | `#1f3a32` | `#cbdad3` | Dividers |
| `--control-line` | `#587469` | `#748c83` | Button and field outlines |

Glass has its own tokens, in both themes: `--glass` (the tint), `--glass-bar` and `--glass-sheet` (a stronger tint under words that stand over the page), `--glass-rim` (the light on the edge), `--glass-shade` (its shadow), `--drop` (the lens behind the chosen link), `--drop-row` (the same behind the chosen row of the search, darker, because small grey words stand on it), `--shine` (the light under the mouse). `--sky` is the soft light behind every page (`body::before`), in the colours `--sky-1` to `--sky-3`: it stands still, so the glass changes its colour while the page moves. On touch screens it moves with the page: Safari 26 cuts everything fixed or sticky at the top of its address bar and shows the plain page colour below. For the same reason the dark layer behind the phone menu is `body::after` and not a part of the bar. Do not make a full-screen layer `fixed` on phones. It is a gradient, not a blur. The words in the bar were measured while the whole page passed behind it: 5.8 or more.

The contact form is a sheet of clear glass. `.ask` brings its own values for it: `--sheet` (the tint, a little violet so that it reads as neutral grey over the green black), `--rim` (the light on the edge) and `--field`. Text on it was measured at every turn of the ring behind it: 4.9 or more.

The light theme says `color-scheme: only light`, in `index.css` and in a meta tag set by `theme.js` and `index.js`. Without `only`, Safari 27.3 and later (Adaptive Dark Mode) and Chrome on Android may darken it into a grey page with unreadable text.

Contrast ratios, dark / light (WCAG AA needs 4.5 for text):

| Text | on `--bg` | on `--surface` | on `--surface-2` |
|---|---|---|---|
| `--text` | 17.80 / 16.00 | 16.31 / 16.84 | 14.06 / 14.59 |
| `--text-2` | 11.16 / 7.91 | 10.22 / 8.33 | 8.81 / 7.21 |
| `--text-3` | 7.55 / 5.62 | 6.92 / 5.92 | 5.96 / 5.13 |
| `--accent` | 10.51 / 5.84 | 9.63 / 6.15 | 8.30 / 5.32 |
| `--deny` | 6.03 / 5.59 | 5.52 / 5.88 | 4.76 / 5.10 |

White on `--deny-fill`: 4.90 / 5.88.

## Type

- **Qurtam Sans** (one variable file, weight 400–800, width 100–125%) for everything people read or press. It is Mona Sans with fewer weights and widths; the licence keeps the name "Mona" for the original file. Headlines, big figures and results use the wide cut (`--wide`), everything else the normal one.
- **Martian Mono** (400–600) only for addresses, packet names, searches and tool output.
- **Alexandria** (400–800) on the Arabic page: its wide letters match the wide cut. Letter-spacing is 0 there because tracking breaks joined letters.
- The licences are in `fonts/licences/`.
- Both fonts of an Arabic page are fetched early (`preload`), because its titles have English words too. A font that comes late breaks their lines again and moves the page.
- Arabic text: a technical term stays in English when its Arabic translation is not clear to a reader in the field (Port Scan, Switching, Implicit Deny, Security Profiles). Words with a clear Arabic meaning are in Arabic (الجدار الناري، الخوادم، السجلات).
- Smallest text is 12px. Paragraphs stop at about 66 characters. Labels are in sentence case.

## Layout

- The root size is 16px up to a 1500px window, then grows (about 20px at 2560px). Use `rem`, not `px`, for anything that should grow with it.
- Breakpoints are in `em`, so a larger text size in the browser moves to the narrower layout in time: 67.5em (firewall demo and skills), 80em (the shortcut in the search button), 71em and 65em (a tighter bar), 60em (menu button; the same number is in `setupMenu`), 56.25em (single-column features), 45em (phone hero, the portrait above the name; the bar of the project pages without its two links), 30em (on the home page the search moves into the menu), 22.45em, 19.95em, 14.9em (a very narrow screen with large text: one column, and big words take their size from the screen), and landscape under 500px tall. At a normal text size, 1em is 16px.
- A part that can stand in a narrow or a wide place (`.lab__figure`, `.figure`) asks for its own width with `@container`, not for the width of the screen.

## Components

| Component | Class | Notes |
|---|---|---|
| Buttons | `.btn--primary`, `.btn--ghost` | 48px tall. One filled button per group. |
| Bar | `.nav__inner` | A capsule of glass. The glass is its `::before`, so that the phone menu inside it can have a glass of its own. In Chromium with a mouse `setupBarGlass` bends the page at its edge. |
| Drop | `.drop`, `.drop--plate` | One lens for a group of choices, added by `setupDrops` (`GROUPS`). It lies behind the chosen one and flows to the next: the edge in front moves faster than the edge behind (`--tail`), so it stretches. `--tail` must not overshoot, or the drop closes on the way. `.drop--plate` is the quiet one under a row of a list, for the mouse only. |
| Touch and mouse | `setupFeel` | One listener for the page. It gives `--x`, `--y` (the light) and `--mx`, `--my` (how far a button leans). A new kind of button goes into `LEAN` or `LIT` there and into the lists in "Liquid glass" and "Hover" of `index.css`. Do not register these names with `@property` and `inherits: false`: in Safari a `::after` then keeps the first value. |
| Lens | `setupLens` | The SVG filter that bends what is behind an edge, for the bar and the contact form. Only Chromium can use it on a `backdrop-filter`. |
| Search button | `.nav__search`, `.nav__find` | In the bar, and a row at the top of the phone menu. Any element with `data-search` opens the window. `data-module` and `data-list` on `#navSearch` say what to load; the build keeps them up to date. |
| Search window | `.find` | Made by `palette.js`, which `setupSearch` loads when somebody reaches for it. The focus stays in the field; `aria-selected` marks the row that Enter opens. `scripts/search-index.js` writes the list from the pages themselves (`assets/search.json`, `assets/search-ar.json`), so a new note, job or credential is found after `npm run build`. `ALSO` there holds extra words. The window hangs near the top and is as tall as `--room` allows, the height a phone leaves above its keyboard. |
| Short message | `.toast` | `say(text)` in `index.js`, for something that went wrong away from the place where the visitor looks. |
| Portrait | `.guard` | The photo in a green disc, inside a ring of ports. `.guard` holds the shapes, `setupPerimeter` draws the ring and the packets on `#heroCanvas` behind them. The ring lets some packets through and stops the others: a stopped packet turns red, with a red arc where it hit. The colours of the canvas are in `PAINT` (`index.js`), not read from the CSS, because a browser can run the script before the stylesheet is ready and everything would be drawn in black. `npm test` compares them with the tokens. A click in the hero sends one from that place, "Send a test packet" does it from the keyboard. The figure is cut by the disc below and free above it, so the head stands out. |
| Portrait files | `images/portrait-*-v5` | 720 x 860 and 480 x 573, cut out, belt left out. Nothing inside the figure is see-through, or the green disc colours the beard. The beard comes from the first photo without compression (`git show d7f49e3:images/portrait-transparent.png`, 90px and 20px further in); change its light and colour, do not paint over it. The edge of the hair comes from `images/picblack.jpeg` and `images/picwhite.jpeg` in commit ccbdf11: the same photo on black and on white gives the real transparency of each hair. Never cut the hair with a drawn line. The two dark clouds in `.guard__disc` are the shadow of the head and the shoulders. The head starts 37px under the top edge; `.guard__figure` depends on these proportions. |
| Firewall demo | `.sim` | Connections are in `CASES` (`index.js`), texts in `VERDICT`, rules in the HTML. `rule` is the rule that decides; 0 means DoS protection. |
| Lab | `.lab` | Two projects side by side, each with a picture made from its own data: the log chart and the audit result. |
| Log chart | `.chart` | Drawn by `scripts/build-pages.js` from `labs/fortigate-splunk-detections/samples/fortigate.log`. Never edit it in the HTML. `setupCharts` adds the line that reads a bar out and the buttons D1 to D6. The names of the attacks come from the table on the project page. |
| Audit summary | `.audit-sum`, `.audit-bar` | One block for each finding in `samples/branch-fw.conf`. Red for the critical one, then `--text`, `--text-3` and `--control-line`. If the sample or the checks change, change the blocks and the numbers in `index.html` and `ar.html`. |
| Audit tool | `.bench` | `audit-page.js`, bundled with `labs/fortigate-policy-audit/fgt_audit.mjs` into `assets/audit.js`. `setupBench` loads it shortly before it comes into view. `--from` and `--size` on the field mark the lines of the chosen finding. On one column the configuration stays under the bar while the findings pass. Without JavaScript, on paper and when it cannot load, the `.figure` after it stands there instead. |
| Copy a search | `.code-box`, `.code__copy` | The build adds the box and its button to every `<pre class="code">` of a page. |
| Topology | `.topo` | Boxes and lines in CSS, so it mirrors in Arabic and never needs scaling down. |
| Page part | `.part` | A heading beside its text on project pages, the notes and the CV. The heading stays in view while a long part scrolls. The build turns the heading of a part with an `id` into a link to itself; `#` shows under the mouse. |
| Progress | `.nav__progress`, `.to-top`, `.timeline::after` | The line under the bar and the ring of the "Back to top" button show how much of the page is read. The lines beside the jobs grow down to 60% of the height of the screen. All three are set by `setupProgress`. Do not use CSS scroll timelines for them: Safari on the iPhone left the line under the bar near its start. |
| Opened at a section | `setupArrival` | A page opened at `/#skills` or `/notes#dmz` stands there in its first picture, also in Safari. Links inside a page glide only after `is-ready` (`theme.js`), or the browser would glide through the whole page on arrival. |
| Pressed during a change | `setupPresses` | While the other theme spreads or a new page comes in (view transitions), browsers give every press to `<html>`. The press ends the change and is passed on to what stands under it. It must stay the first listener for presses on the document. |
| Comes into view | `watch`, `whenSeen` | Use these two for "start when it is on the screen", not an observer of your own: a busy browser may report two changes at once, and only the last one counts. |
| Next project | `.next` | The last thing on a project page. Added by `scripts/build-pages.js`, in the order of `PAGES`. |
| Footer links | `.footer__links` | The same places on every page. On a phone this is the way from one project page to the others. |
| Contact form | `.ask` | A square sheet of glass beside the headline; the message field takes the height that is left. In one column (56.25em) it is as tall as its content. Hidden until JS runs. It opens the visitor's own email app or WhatsApp and does not keep the message. Fields with only spaces count as empty. After "Open in email" a line gives the address, in case no app opened. |
| Glass | `.stage`, `.stage__ring`, `.ask__lens` | Glass needs something behind it: the ring of ports from the hero, half outside the sheet. It turns while the page scrolls, except on phones with the lens, where that would slow the scrolling. In Chromium `setupGlass` puts a copy of the ring inside the sheet and bends it at the edge with an SVG filter; other browsers get a `backdrop-filter` blur. Do not put the SVG filter into `backdrop-filter`: Chrome draws it wrong when a part of the sheet is outside the screen. Keep the thick arc in `--line`; a brighter one makes the text over it hard to read. |
| At a glance | `.glance__list` | Four blocks, each a link to its proof. Only the first one is filled. |
| Job of today | `.experience > .timeline > :first-child` | Its dot is a status light that goes on and off (`lamp`). With reduced motion it stays on. |
| Lists | `.skill`, `.repo-card`, `.cert` | Rows with a line between them, not boxes. |
| Proof link | `a[data-find]` | Opens the certificate list searched for that word. The number is checked by `npm test`. |
| Moving strips | `[data-marquee]` | They move all the time, on every device (`setupStrips`). Every item has its own small animation and comes back at the end when it has left at the start. Do not animate the whole row instead: it is too large for the graphics memory of a phone, and badges go blank. A mouse over the strip, a finger on it or the keyboard focus holds it, and a finger can push it. `.moves` on `<html>` means motion is allowed; without it the items stand in a grid. |
| Title on one line | `.certifications .section__title` | "Certifications & Training" never breaks into two lines. Its size follows the width of the screen on phones. |
| Credential | `.cert` | A plain link; JS opens it in the dialog. `data-category`, `data-featured`, `data-links`. The `id` is its address, the same in both languages: `/#cert-nse-4` shows it in the short list too, with a tint. Do not change an `id` later. |
| Dialog | `.dlg` | Native `<dialog>`. Drive files are framed; issuer sites get an "open in new tab" card. |
| Contact knobs | `.knob` | The notch turns on hover. |

## Project pages, notes and CV

The source is `content/pages/<name>.<en|ar>.html`: a comment with the title and description, then the page body. `npm run build` puts the head, bar and footer around it and writes `projects/`, `ar/projects/`, `notes.html`, `ar/notes.html` and `cv.html`. Vercel serves those files as they are, so commit them. `npm test` fails if they differ from the source, or if the English and Arabic pages have a different number of sections, points or links.

`picture:` at the top of a file names the picture that other sites show when the page is shared. `scripts/share-pictures.js` makes it from the title and the figure of the page itself. After changing one of them give it a new number and run the script (it needs Playwright).

A sentence that is only true with JavaScript stands in a `.with-js`.

The date of a note is `data-date` on its section. The build writes `feed.xml` and `ar/feed.xml` from it, with the whole text of each note.

## Rules

1. Buttons and stand-alone links are at least 44px tall.
2. All content and links work without JavaScript.
3. `prefers-reduced-motion` removes every animation; the ring and strips stay still, and a test packet is answered at once.
4. Red means "denied" or "critical" and nothing else.
5. Use logical properties (`inline-start`, not `left`) so the Arabic page mirrors by itself.
6. No inline `style` attributes: the CSP blocks them.
7. After changing a style, a script, a home page, `fgt_audit.mjs` or `content/pages/`, run `npm run build`. It writes the small copies in `assets/` that the pages load, the lists of the search and the feeds, and puts a new mark of their content behind `?v=` on every page. Commit all of it.
8. Browsers keep `assets/`, `fonts/` and images with `-v<number>` in the name for a year. A new picture gets a new number in its name.
9. Run `npm test` before pushing.
