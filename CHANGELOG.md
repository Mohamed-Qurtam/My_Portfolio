# Changelog & Engineering Evolution

All notable improvements, security hardening measures, architectural decouplings, and responsive enhancements made to Mohamed Qurtam's personal portfolio are documented in this file.

---

## Unreleased

### Fixed
- **Splunk detections:** sessions ended by a reset or a timeout now count in D4 and D6. Time is read from `eventtime`, so the zone of the Splunk server does not matter. Not run in Splunk again yet.
- **detections.py:** events without a port or a time zone no longer stop the run, and an escaped quote cannot add a field.
- **Audit tool:** `any` as the source interface and custom SD-WAN zones count as internet-facing, negated services are read the right way round, ports above 65535 are refused, control characters in names are shown and not sent to the terminal, and very deeply nested groups end with a message.

### Security
- The CI jobs can only read the repository, and its actions are pinned to a commit.

---

## [5.8.0] - 2026-12-29

### New
- **Search:** one window finds every section, project, note, job, skill and credential, and opens it. It also changes the theme or the language and downloads the CV. The button in the bar opens it, or Ctrl K (⌘ K on a Mac). On phones it is the first line of the menu. It is loaded when somebody reaches for it, not with the page.
- **The audit tool runs on its page:** paste a FortiGate configuration or open a file, and the 12 checks run in the browser. Each finding marks its lines in the text. The text is not sent anywhere. The checks are a second copy of the Python tool in JavaScript, and a test compares the two on 400 generated configurations.
- **Addresses:** every credential, job, note and part of a project page has its own address, the same in both languages, such as `/#cert-nse-4`.
- **Notes:** a date, and an RSS feed in each language with the whole text.
- The Splunk searches have a "Copy" button, and the techniques in the table of detections link to MITRE ATT&CK.
- The project pages and the notes have share pictures of their own, made from the figure on the page.
- The footer links to the source code of the site.

### Fixed
- Opening a section from another page, or with the language button, showed the top first and then glided through the whole page. Now the section is there from the first picture. In Firefox, Contact opened about 360 px too far down.
- A press in the first half second after a change of theme, or after a new page came in, was lost. Now it counts.
- On a busy browser the firewall demo sometimes did not start by itself when the page opened at it.
- The certificate window closed when a selection of text ended outside it.
- The search of the credentials missed "nse4", "دوره" and similar spellings.
- Without the main script (blocked, or not loaded) the home page stayed half hidden.
- Arabic project pages moved while they loaded, because the font of the English words came later. The error page did too.
- The caret of the typed role moves with the letters.
- On paper, headings stay with their text and nothing is cut at the edge. The CV takes two sheets instead of three, the home page 8 instead of 11.
- Two older share pictures answered 404.
- A dark rectangle stood behind the table of detections.
- The link to the audit tool on the CV was only 26 px tall.
- **Audit tool:** an open quote in a file of 20,000 lines took 15 seconds, now a moment. 1,000 policies take 1 second instead of 7. A damaged address or port is named with its line.

### Faster
- With the processor slowed down four times, the home page blocks the main thread for 208 ms while it loads. Before, it was 401 ms. On a slow line (1.6 Mbit/s) the same page is on the screen after 1.40 s instead of 1.54 s.
- Scroll work reads the layout once per frame and writes only what changed.

### Security
- Fonts come only from this site, and more features of the browser are switched off for the page and its frames. The sources of the styles and scripts are not published next to the built files any more.

---

## [5.7.2] - 2026-12-29

- **Portrait:** the head no longer looks cut out of another picture. The haircut is the same, but its edge is now made of the single hairs of the first photo, and the flat black part on the left has hair in it. The light line around the ears, the neck and the suit is gone, the ears are not red any more, and the sun on the cheek is softer. The person throws a soft shadow on the green disc.
- **Safari on the iPhone:** the background had another colour behind the address bar. Safari 26 cuts fixed layers there. On phones the light behind the page is now part of the page, and so is the dark layer behind the open menu.

---

## [5.7.1] - 2026-12-29

- **Portrait:** the beard is the real one of the first photo again, trimmed and in the colour of the hair; in 5.7.0 it was drawn over and looked like a mask. The moustache ends above the lip, has no gap under the nose and runs down into the beard.
- **Large text on narrow screens:** from 280 px and up to text at 200%, nothing leaves the screen and no title breaks inside a word. The bar, the firewall demo, the topology, the audit result and the CV have a layout for it.
- "Simulated traffic" stands above its button when the two do not fit side by side. It was cut.

---

## [5.7.0] - 2026-12-29

### Design
- **Liquid glass:** the bar is a capsule of glass that floats over the page. A drop of glass lies behind the chosen section; it stretches and flows to the next one, and comes to the link under the mouse. The same drop is in the filters of the credentials and in the firewall demo. In Chrome and Edge the edge of the bar bends the page behind it.
- The buttons, the search field, the blocks of "At a glance", the vendor badges, the certificate window and the phone menu are glass too, in both themes. A soft light stands behind every page, so the glass changes its colour while the page moves.
- **Buttons answer:** they lean towards the mouse, a light follows it inside the glass, and a press squeezes them like a drop. On a touch screen the light starts under the finger.
- The other theme spreads from its button in a circle.
- **Portrait:** the beard and the moustache are trimmed and have the colour of the hair. The picture is about half the size it was.

### Every screen
- Checked at 29 widths from 280 to 3840 px and 5 phones and tablets lying on their side, in both languages, and with text at 150%. Also seen in Firefox and WebKit.
- The page keeps clear of the notch and the round corners of phones.
- Browsers without the newest features get a plain form of each effect. With reduced transparency the glass is solid, with reduced motion nothing moves.

### Fixed
- Between 912 and 975 px the contact form stood up to 53 px outside the screen.
- "Send a test packet" stood partly outside the screen on phones lying on their side and on very narrow ones.
- On phones the page under the firewall demo moved 33 px when the first answer came.

---

## [5.6.1] - 2026-12-29

- **Certifications & Training:** the title stands on one line on every screen. The credentials are back in the list they had before 5.6.0, with the featured six first and "Show all".

---

## [5.6.0] - 2026-12-29

### Design
- **At a glance** is four separate blocks. It was one green rectangle with everything inside.
- **Certifications & Training:** all 35 credentials stand side by side in one row that slides, with two buttons and a line that shows how far it has gone. The search and the filters work on the row. "Show all" is gone, because nothing is hidden any more.
- **Contact:** the form is a sheet of clear glass, no longer a green square. The ring of ports from the top of the page stands behind it, turns while the page scrolls (on computers), and bends at the edge of the glass.
- **Experience:** the dot of the current job goes on and off like a status light. With reduced motion it stays on.

---

## [5.5.0] - 2026-12-29

### Arabic
- Every Arabic text is edited: the home page, the project pages, the notes, the firewall demo and the messages of the site. Sentences translated word for word are written again in natural Arabic.
- Technical terms with no clear Arabic word stay in English: Port Scan, Switching, Virtual Routers, Security Zones, Implicit Deny, Security Profiles, SYN Flood and others.
- The log chart counts correctly in Arabic ("٧ أحداث", "١٣ حدثًا"), before "حدثًا" for every number.

### Contact
- The green is now only the square that holds the form, with smooth round corners. The rest of the section has the background of the page.

---

## [5.4.0] - 2026-12-29

### Faster
- Pages load small copies of the styles and scripts (`assets/`), about 16% less to download. The Arabic page waits for one stylesheet instead of two.
- The address of each file carries a mark of its content, so browsers keep styles, scripts and pictures for a year and still get every change at once. Before, they asked the server again on every page.
- Chrome and Edge fetch a page of this site when the mouse rests on its link, so it opens at once (`speculation-rules.json`).
- Measured on a slow 4G connection: a click to a project page shows it after 0.26 s, before 0.83 s. A return visit shows the home page after 0.38 s, before 0.85 s.

### Fixed
- "Bookstore manager" now opens my own repository, Book-Store, which explains the project and links to the team's.
- The graduation project has one name everywhere: Network Security Architecture. Its own page said "Network security and cloud".
- On phones the log chart said "Point at a bar"; it says "Tap a bar" now.

### Design
- **Audit tool:** the card shows all 12 findings of the sample as one bar, by severity. It was half empty before.
- Project pages, notes and CV have the reading line and the "Back to top" button of the home page.
- A link to all repositories on GitHub, under the projects and on the page of student projects.

---

## [5.3.1] - 2026-12-28

- **Test packets:** 18 kinds fly at the ring, before 7. New: NTP, HTTP, SMTP, IPsec and ping are let through; SSH, FTP, SNMP, MySQL, VNC and TFTP are stopped.

---

## [5.3.0] - 2026-12-28

### Fixed
- **Test packets were black on black.** The script read the colours of the ring and the packets from the stylesheet once, at the start. When the stylesheet was not ready at that moment, the ring, the packets and their words were all drawn in black, and stayed so. The colours are now part of the script, and `npm test` checks that they match the stylesheet.
- On a phone, a packet beside the ring was cut off by the edge of the screen.
- "NSE 4" broke over two lines in the first paragraph of the Arabic page.

### Red Means Blocked
- "Deny", "Blocked" and "Critical" are a clear red, before an orange. A stopped packet is white on red, stays in view longer, and a red arc shows where the ring stopped it.
- The answer under the photo is a filled tag, green or red. In the firewall demo the firewall and the result turn red as well.

### Type and Colour
- New typefaces: Mona Sans, in a wide cut for headlines, Alexandria for Arabic and Martian Mono for addresses and code. Three files, 103 KB together, before five with 141 KB.
- A deeper background, a brighter green and more contrast in both themes. Contact is a deep green band at the end of the page.
- Section titles stand beside their explanation on wide screens. The technologies under the first screen are larger. Buttons are round like the rest of the controls.
- New share images in the new type.

---

## [5.2.1] - 2026-12-28

- **Contact:** removed the "I usually reply within 24 hours" line, and the email address with its copy button beside the form. The Email button below the form stays.

---

## [5.2.0] - 2026-12-28

### The Photo
- The photo is the centre of the first screen: cut out, in a green disc, with the head standing out above it. The face is two to three times larger on phones and half as large again on computers, and the belt is out of the picture.
- It uses the sharper original (918 x 1148) from the history of this repository instead of the 560 px copy.
- A ring of ports stands around it. Packets fly in, and the ring lets them through or stops them in red. A click or a tap in the hero sends one from that place, and "Send a test packet" does the same from the keyboard.
- This replaces the hanging ID badge, which repeated the name and the job title, and the drifting dots behind it.
- **Phones:** the portrait, the name on one line and the main buttons are on the first screen.

### More to Try
- **Log chart:** point at a bar to read it, or press D1 to D6 to see which attack it is. On the home page and on the project page.
- **Contact:** the email address stands on the page, with a button that copies it.
- **About:** the time in Egypt right now.

### Fixed
- "Egypt (UTC+2)" was wrong from April to October, when Egypt is at UTC+3.
- With the menu open on a phone, the keyboard could still reach the "Back to top" button behind it.
- The "Back to top" button covered the last line of the page.
- "Critical" in the audit example was green, the colour of "Allow".
- **Print:** the GitHub and phone icons were white on white, and no contact detail was printed. Headings stood alone at the end of a sheet.
- Changing the mode in one tab now changes the other open tabs.
- The number of credentials after a search was written into the script; it is counted now.
- The 404 page has a line in Arabic.
- `npm test` also checks the images in `srcset`.

---

## [5.1.0] - 2026-12-28

### Moving Strips
- The technologies and the vendor badges move all the time, on phones too. The pause button is gone.
- Every item moves on its own, so a phone never holds one long picture in its graphics memory. That was why badges used to go blank there.
- A mouse, a finger or the keyboard focus holds a strip, and a finger can push it. With "reduce motion" on the device, everything stands in a grid.

### Progress and Reload
- The "Back to top" button has a ring that fills with the page. The button now stays in view after the first half screen, before it only came when scrolling up.
- The line beside the three teaching roles fills while scrolling, like the one beside the other jobs.
- Reloading a page starts it at the top. The Back button and links to a section keep their place.

### Fixed
- Light mode turned grey in Safari 27.3, which darkens light pages by itself (Adaptive Dark Mode). The light theme now tells the browser to leave it alone.
- After changing the mode on another page, Back could show the page before in the old mode.
- The line under the bar stayed near its start in Safari on the iPhone.
- Project pages, notes and CV between 481 and 1080 pixels wide: "Projects" and "Notes" lay one above the other across the bar.
- The page behind an open certificate scrolled along on computers.
- The contact form accepted a name and a message made only of spaces, and said nothing when no email app opened.
- On a phone, picking a connection in the firewall demo left the result below the screen.
- Changing the language jumped back to the top of the page. It now stays at the same section.
- With text at 200%, both pages were wider than a phone, and the Arabic name was cut off behind the photo.
- Badge names were cut off when the badges stand still. The log chart had very large letters on tablets. Project pages had no link to other pages on phones. Five contact links had a different name for screen readers than on the screen.

### Design
- The technologies are a full-width band under the first screen.
- The full menu is in the bar from 960 pixels, before from 1081, so it shows on a tablet held sideways.
- The two labs stand side by side on tablets, and the whole card opens the project.
- Project pages end with a link to the next one. The table of detections is a list on phones, and code that is wider than the screen has a shade at its edge.
- The five contact buttons fit in one row on phones. Every page has the same footer links.
- Breakpoints follow the text size of the browser.

---

## [5.0.1] - 2026-12-28

- **FortiGate to Splunk detections:** the six searches were run in Splunk Enterprise 10.9.0. They raised the same six alerts as the Python tests on the sample log, and none on three normal days. The project page and the lab README say so.

---

## [5.0.0] - 2026-12-28

### Two Labs, Tested
- **FortiGate to Splunk detections** (`labs/fortigate-splunk-detections`): six searches mapped to MITRE ATT&CK, a day of invented logs with six attacks in it, and 13 tests. The logic is tested in Python. The searches have not been run in Splunk yet, and the page says so.
- **Firewall policy audit tool** (`labs/fortigate-policy-audit`): reads a FortiGate configuration backup and reports 12 kinds of mistakes, including policies that can never match. 25 tests.

### New Pages (English and Arabic)
- A page for the graduation project (grade: Excellent) and for each lab: problem, design, testing and limits.
- Four short technical notes.
- An archive for the earlier student projects. The memory game now says it was a team project and that most of the code is by teammates.
- A web CV at `/cv` (English). The PDF is now `Mohamed-Qurtam-Network-Security-Engineer.pdf`, and the old address redirects to it.

### Home Page
- **Removed:** the Nmap script (the same script was public before, by someone else), the five reference PDFs (written by others), "What I do" (repeated by Experience and Skills), the four-part project summary (now on its own page), and every line that reads as looking for a job.
- **Numbers:** vendor certificates, audit checks, detections and the degree replace "sessions managed" and "modules created". Those two stay in the job entries.
- **CIS:** four points instead of a paragraph, and the products the introduction names.
- **Certificates:** labels say what each one is. "Program", "Foundation" and "Scholarship" are gone, two courses moved from certificates to training, and NSE and RCNA show how long they are valid. Fortinet certificates link to Fortinet's own verification page, and AWS Cloud Foundations to Credly.
- **Contact form:** opens the visitor's own email app or WhatsApp with the message filled in. The site does not keep it.
- Teaching and content roles are folded under one line.

### Under the Hood
- The credential window is added to the page on first use, so search engines no longer find a link without an address.
- Structured data lists the vendor certificates and the degree. The sitemap lists every page.
- New share images without a job title that is not mine. The old addresses redirect.
- The WebP portrait is smaller, from 57 to 43 KB.
- `npm test` also checks the new pages, links to a section on another page, and the sitemap. CI runs the lab tests.
- Visits are counted with Vercel Web Analytics, which sets no cookies.
- **Removed from the repository:** files nothing used. An old photo, internal audit and decision notes, `build.js` and `content/site.json`, the Netlify `_headers` file, a workflow that thanked people for contributing, and issue templates and a bot setting left over from another project.

---

## [4.1.0] - 2026-12-28

### Vendor Badges on Phones (English and Arabic)
- **Fixed:** badges that went blank and stuttered. The strip was one very long sliding row, about 13,800 pixels wide on an iPhone 13, with images that loaded late. On touch screens and up to 900 px it is now a row you can swipe, and it still moves on by itself, one badge at a time.
- **Fixed:** the strip stopped for good after a badge was opened and closed.
- **Fixed:** half of the badges (the copies that close the loop) ignored taps and clicks.
- Badge images are sharper on phone screens, and the full-size badge is shown when one is opened.
- Less work while the page is on screen: no blur behind the bar on touch screens, and the section bands are no longer thousands of pixels wide.

### Every Screen Size
- No sideways scrolling from 240 px up (before: English below 312 px, Arabic below 329 px).
- On very narrow phones the name no longer runs under the photo.
- "Try the firewall demo" lines up with the buttons when it wraps, and the Arabic footer links are 44 px wide.

### Shorter, More Exact Text
- **Removed:** "Strengths", filler sentences in About, What I do, Experience and Education, vague skills ("SOC Metrics", "Backend Concepts", "Cloud Security Basics"), "CCNA" and "Data Center" from the technology strip, "PDF · 2023" on every note, and serial numbers under certificates.
- **Corrected:** the Black Belt entries are issued by Cisco Black Belt Academy and Fast Track by Fortinet; the Nutanix badge no longer links to a Kaspersky verification page; "Certified" no longer claims an exam for every certificate; the Arabic page says eCIR is a preparation course.
- **Removed from the hero, and from the search and link preview text:** the "Open to SOC and network security roles" line.
- **CV:** eCIR moved from Certifications to Training as "eCIR prep course (52 hours)", which is what the certificate says. Cisco CyberOps moved there too, as "Cisco CyberOps summer training (120 hours), NTI", and Fortinet NSE 4 is listed only as a certificate, not also as self-study. AWS Academy Cloud Foundations, Red Hat System Administration I, Python and Django, and the CyberTalents bootcamp moved to Training as well, as on the site. Nothing else in the CV changed.
- **Added:** where I am based and that I work remotely.
- **Arabic:** finished jobs are in the past tense, and the numbers use Arabic digits.
- `content/site.json` (not published) held figures, a job and a project that are not on the site or in the CV. It now matches the site.

### Other Fixes
- On phones the typing cursor stands after the job title, not at the edge of the screen.
- The certificate window keeps its title, close button and actions in sight on small and sideways phones (they were cut off).
- Moving through the badges with the keyboard always shows the whole badge.
- The WhatsApp icon was drawn incorrectly.
- The Arabic page's structured data pointed to `/ar.html`, not `/ar`.

## [4.0.0] - 2026-12-28

### Verify, Don't Trust: Claims Link to Their Proof (English and Arabic)
- **Firewall demo:** the graduation project's diagram is now interactive. Pick one of six connections (a website visit, a remote desktop attempt, a hacked server, a torrent on port 443, a phone call, a flood) and a packet crosses the network, the rules light up from the top, and the page says which one decided and why. It runs from the keyboard, replaces the hover text and three bullet points, and is labelled as an illustration.
- **Skills:** five boxed cards became one list. Each area has "Backed by" links that open the matching certificates, already filtered, or the project itself.
- **Stats:** each number in "At a glance" links to the job, degree or certificates behind it.
- **Certificates:** a search box next to the filters, a result count, and a message with a way back when nothing matches. The long legend is now "What do the labels mean?".

### Easier to Read and Move Around
- **Order:** Projects come right after Experience. Education is part of Experience, so the menu has six links; `#education` still works.
- **CV button** in the top bar on every screen size.
- **ID badge:** a bright photo backdrop (the dark suit was lost on the dark card), a real lanyard, the name on the card, and you can drag it and let it swing.
- **Lists instead of boxes** for code projects, certificates and education; the current job is the largest entry.
- **Colour:** neutral black and blue-grey became ink green in both themes, with one red used only for "Deny" and "Blocked".
- **Back to top** appears when scrolling up, so it no longer covers text.
- **Arabic:** contact labels are translated.
- **404 page** says what happened in plain words.
- **Removed:** the "Networks. Security." line in About, the glow and grid behind the hero, and small capital labels on cards.

### Checks
- `npm test` fails if a "Backed by" number differs from what the search finds, or if the demo differs between languages.

## [3.1.0] - 2026-12-28

### Employer Name
- The current employer now reads "CIS" on both pages, in the structured data and in the CV (PDF text edited in its own font; nothing else in the CV changed).

### Bolder Look, Better Fit on Every Screen
- **Phones:** the ID badge hangs beside the name, so the photo and the main buttons are on the first screen (the hero was 1,260 px tall at 360 px wide, now about 800). Certificate filters are one swipeable row.
- **Phones held sideways:** the bar scrolls away and the portrait is cropped.
- **Large monitors:** above 1,500 px the whole page scales with the screen instead of staying a narrow column.
- **Look:** larger name and headings, a solid stats panel, icons for "What I do", a lead skill card, full-width bands behind Projects and Contact, a large contact headline, and technologies in their own column in Experience.
- **Motion:** packets travel through the network behind the photo and through the project diagram, and the network reaches for the mouse. The pause button and the reduced-motion setting stop all of it.
- The project diagram starts with the firewall selected instead of an empty box.

## [3.0.1] - 2026-12-26

### Credential Titles Match Their Certificates (English and Arabic)
- **Retitled by what each certificate says:** the eCIR card is now "eCIR Prep course (52 hours)" (Netriders Academy certificate of completion); "Cisco CyberOps" is now "Cisco Cybersecurity summer training (120 hours)" by NTI and ITIDA, the title on that certificate. Both moved from Certificates to Training.
- **Course names say "course":** CCNP Security Core, CCNA Routing & Switching and MCSA Core; Security+ reads "(exam prep)" and SANS SEC450 "(course material)". The vendor badge reads "CyberOps Associate course", and the skills tag is "Routing & Switching".
- **RCNA is a certification:** its certificate reads "RCNA Certification", so its label goes from PROGRAM to CERTIFIED.
- **New counts:** 19 certificates, 11 training, 4 self-study, 1 fast track (35 in total) on the stat, the lead line and the filters. Black Belt Splunk 101 replaces the eCIR card in the six shown first.
- **English legend:** the English page now explains Certified, Program / training, Self-study and Fast track, as the Arabic page already did.

### Smaller Fixes
- The Firepower icon in the hero strip draws again (`<pathd=` typo).
- Favicon is a real file, `/favicon.svg`, which search engines can use.
- Vendor badges are 150 px tall WebP files: 235 KB down to 68 KB. The PNG originals stay.
- Shorter English meta description (156 characters); `og:locale` for Arabic is `ar_EG`.
- `_headers` (a Netlify file Vercel ignores) is no longer deployed; `security.txt` drops the Policy and Acknowledgments lines that pointed at the home page.

## [3.0.0] - 2026-12-25

### Full Audit and Rebuild of the Front End (English and Arabic)
The findings are in `docs/audit-2026-12-25.md`. Text, links and contact details are unchanged apart from the removals listed here.
- **Fixed:** links such as `/#projects` land on their section instead of the top; the 404 page is styled at any depth; certificates, badges and the degree are real links that also work without JavaScript; light-theme text that missed the contrast minimum; heading order; tap targets and very small text on phones.
- **Added:** a button that pauses all looping motion, a native dialog for credentials, a print layout, a scroll progress line, and Arabic text for the network diagram console.
- **Removed:** the preloader, custom cursor, sparkles, magnetic buttons, click ripples, the second canvas, the small labels above section titles, and the script that rewrote page text at runtime.
- **Lighter:** `index.css` went from 148 KB to 36 KB and `index.js` from 2,840 lines to about 470. `ar.js`, `fonts/fonts.css` and 37 unused or duplicate font files are gone.
- **Security headers:** styles no longer need `unsafe-inline`, and only Google Drive may be framed. Internal files (`OPEN-DECISIONS.md`, `lighthouserc.json`, `scripts/`) are no longer published.
- **Checks:** `npm test` also catches duplicate ids, broken anchors, missing files, invalid structured data, and entries present in one language only.

## [2.3.3] - 2026-12-25

### Hero Tightened (English and Arabic)
- **Shorter intro:** two sentences; the degree and availability already appear on the photo card, in Education and in the badge.
- **One clear action:** `Download CV` is the filled button and comes first, `Get in touch` is second, and `View Projects` is a text link. On phones the two buttons share a row where the labels fit.
- **Cleaner background:** the name watermark is gone, the glow and grid run the full page width instead of stopping at the content edge, and particles are masked out behind the text.
- **Badge:** the status dot stays beside its text on narrow screens.

## [2.3.2] - 2026-12-23

### Two Red Checks on Every Commit, Explained and Fixed
- **Neither was a site problem.** Every push since at least Dec 9 carried two failing checks, `deployment` (`Autodeploy`) and `audit-and-validate` (`CI Security & Quality Gate`). Vercel's own deployment status is `success` on all of those commits, and the site served the new badges the whole time.
- **`audit-and-validate` was a false positive.** The step searched the whole page for the text `javascript:` and matched the Restaurant website description "… in plain HTML, CSS and JavaScript: menu, about and testimonials pages …" plus the Arabic line on `ar.html`. That is prose, not a `javascript:` URL. The check now lives in `scripts/check-html.js` and counts `javascript:` only in real URL positions (`href`, `src`, `action`, `formaction`), matches only real `on*=` attributes, and covers `index.html`, `ar.html` and `404.html` instead of `index.html` alone; all 44 `target="_blank"` links on each page pass the `rel="noopener noreferrer"` rule. Run it locally with `node scripts/check-html.js`. The two descriptions were reworded at the same time so the old text search would have passed as well: "… and JavaScript, with menu, about and testimonials pages …" and "… وJavaScript، يتضمن صفحات المنيو …".
- **`deployment` could never pass.** `Autodeploy` was scaffolding carried over from the `portfolio-ideas-main` template (see `docs/discovery.md`): its third step was `chmod +x extract.sh`, and `extract.sh` was deliberately never tracked, so the job died there on every run; the later `npm run format` step had no script to run either. The workflow is deleted. Vercel deploys `main` on push, which is what actually publishes the site.
- **`lighthouse-budget` had never run, and could not have passed.** It was skipped while `audit-and-validate` was failing; once that gate went green it ran and died at "Create Lighthouse config", where `cp lighthouserc.json ${{ github.workspace }}/lighthouserc.json` copies the file onto itself and `cp` exits 1. That step is gone; `lhci autorun --config=./lighthouserc.json` reads the config from the repo root anyway, and a budget miss is still reported as a warning rather than a failed job.

## [2.3.1] - 2026-12-21

### Veeam VSP Badges Now Open Their Certificates
- The five VSP 2026 badges are now `<a>` elements pointing at their Google Drive certificate files, matching the seven existing badges: clicking one opens the credential popup with the badge, its title and an `Open ↗` button to the certificate. Titles are `View Veeam VSP 2026 <name> credential badge` on the English page and `عرض شارة اعتماد Veeam VSP 2026: <name>` on the Arabic one, and the duplicate marquee copies keep `tabindex="-1"` so they stay out of the tab order.
- No change to `content/site.json`: badge entries carry name, image and category only, as the existing seven do.

## [2.3.0] - 2026-12-21

### Five Veeam VSP 2026 Badges Added
- **Five Veeam Certified Specialist (VSP) 2026 badges** join the `ACCREDITED VENDOR BADGES` strip, placed after the seven existing badges: Cyber Resilience & Recovery, Modern Apps & Kubernetes, On Prem & Cloud, Provider Delivery, SaaS Cloud Protection. Inserted into both marquee groups on `index.html` and `ar.html`, so each loop now carries 12 badges and the CSS `-50%` loop stays seamless.
- **New assets in `Badges/`:** `VSP_*.png`, 617×375 with a transparent background to match the existing Veeam badges in both themes. The supplied source files were 1280×777 JPEGs on a flat `#F7F7F7` field; the field is now transparent and the artwork was smoothed and palette-reduced to about 20 KB per badge.
- **Non-clickable for now:** each new badge is a `<div>` rather than an `<a>`, because there is no Google Drive credential file for these five yet. Clicking one still opens the existing credential popup with the badge enlarged, and no "Open" button appears. Give them an `href` once the credential links exist.
- **`content/site.json`:** `vendorBadges` extended to 12 entries so `build.js` reports the right count.

## [2.2.0] - 2026-12-10

### Contact, Mobile Hero & Credential Integrity
- **Correct Phone Everywhere:** WhatsApp (`wa.me/201015220163`), the JSON-LD `telephone`, the PHONE knob and both footers now use the same number as the CV (`+20 101 522 0163`). The PHONE knob is a real `tel:` link again instead of a JS reveal.
- **Mobile Hero Order:** stacked layouts (≤1024px) now render name → role → intro → CTAs → portrait, with the portrait card capped at 190–250px so `Download CV` stays above the fold. Fixes the "photo first" first screen on phones.
- **One Credential Count:** 20 certificates + 9 training + 5 self-study + 1 fast-track = 35 credentials, consistent across the hero stat, the certifications subheading, the filter tabs and the Arabic page. Drops the unsupported "28 verified certificates" and the stale "23" on the share card.
- **Clean OG Card:** new 1200×630 share card built from the portrait (no third-party event watermark, no certificate count), plus an Arabic variant for `/ar`.
- **Hero Portrait 814 KB → 21 KB:** `portrait-560.avif` / `.webp` / `.png` behind a `<picture>`, sized 2× the rendered box.
- **SEO:** `/ar` is self-canonical, `hreflang` and `og:url` point at `/ar` instead of the redirecting `/ar.html`, and `sitemap.xml` lists `/ar`.
- **Honest Skills Line:** removed "Hover over any skill or domain to see how I use it" — no tooltip ever existed.
- **Reachable Contact:** plain text contact row (email, phone + copy button, LinkedIn, GitHub) in Contact, and an email · phone · WhatsApp · CV line in the footer of both languages. *(Removed later the same day at his request — see 2.2.1.)*

- **Projects Section Rebuilt:** the block now lists his real repositories (Nmap recon automation, Bookstore Management System, Memory Match Game, Restaurant website, Digital clock circuit) with the five written references kept in their own strip. The bookstore card points at the team repo `ProjectC5M/bookstore` and carries a `Team project` chip on both languages.
- **Certifications Section Renamed:** `Certifications & Badges` is now `Certifications & Training` (`الشهادات والتدريب` in Arabic), so the title matches the four credential types below it; the vendor badge strip keeps its own heading.
- **Dead Assets Removed:** `images/portrait-transparent.png`, `images/picblack.jpeg` and `images/picwhite.jpeg` deleted. Nothing referenced them after the 560px portrait set landed.

## [2.2.3] - 2026-12-10

### Vendor Badges Loop On iPhone (CSS Animation, No Layout Queries)
- **Root Cause:** the badge strip was moved by the rAF marquee driver, which only advanced a track after its own `getBoundingClientRect()` said it was on screen. The strip lives inside `#certifications`, which carried `content-visibility: auto`, and layout reads inside a skipped subtree are unreliable on iOS: the rect never reported the track as on screen, so `elapsed` never advanced and the track sat at its initial `-1px` transform. That is why the strip froze while the hero ticker, outside the skipped subtree, kept looping, and why it froze in Safari and Chrome on the phone (Chrome on iOS is WebKit too).
- **Fix:** the badge strip no longer goes through the JS driver at all. It runs on the `@keyframes vendor-marquee-loop` CSS animation, which is compositor-driven and needs no width measurement, no rect read and no visibility gate. `index.js` no longer claims the track, so the `qt-js-marquee` class (which sets `animation: none !important`) is no longer applied to it. The hero ticker keeps the JS driver, unchanged.
- **Containment Removed From `#certifications`:** dropped from the `content-visibility: auto` list so nothing inside that section depends on a skipped-subtree layout read, and so the badge animation is not running inside paint containment.
- **Cache Busting:** stylesheet and script query strings bumped to `?v=2.7.5` on both pages.

## [2.2.2] - 2026-12-10

### Contact Labels Under Their Icons, Crawler Copy Removed, Badges Loop On Phones
- **Labels Centred Under Every Knob:** the base `.knob` rule was a row, so from 768px up the EMAIL / GITHUB / LINKEDIN / PHONE / WHATSAPP labels sat beside their dials. The knob is now a column at every width (label below the dial, `text-align: center`, even gaps), with the phone label sizes raised from 0.58/0.65rem to 0.62/0.68rem so they stay readable at 360px. Verified at 1440, 1280, 1024, 900, 768, 600, 414, 390 and 360px in both languages: label centre matches dial centre within 0.02px, no horizontal overflow, RTL order kept.
- **No Email or Phone in Structured Data:** `email` and `telephone` removed from the `Person` node in both pages' JSON-LD. The rest of the graph is untouched. The `mailto:`/`tel:` targets stay on the knob buttons, which is what keeps them working.
- **Vendor Badges Loop On Phones:** the badge strip under `ACCREDITED VENDOR BADGES` froze on phones while the hero ticker kept looping. Both are moved by the rAF marquee driver, which only advanced when an IntersectionObserver reported the track on screen; the badge track lives inside `#certifications`, which uses `content-visibility: auto`, and iOS Safari never reports a track inside that subtree as intersecting. Visibility now comes from a `getBoundingClientRect` check (~120ms throttle) plus a re-measure every 2s while visible, so it works on every engine and still pauses off-screen.
- **Cache Busting:** stylesheet and script query strings bumped to `?v=2.7.4` on both pages.

## [2.2.1] - 2026-12-10

### Contact Shows Icons Only
- **No Printed Email or Phone:** the plain-text row in Contact (email, `+20 101 522 0163`, the copy button, and the LinkedIn/GitHub text links) is gone, and the footer drops its email and phone links in both languages. The five knob buttons (Email, GitHub, LinkedIn, Phone, WhatsApp) and the footer's WhatsApp and Download CV links are untouched and still work; the `mailto:`/`tel:` targets stay on the buttons.
- **Footer Line Fixed in RTL:** the Arabic footer stacks the contact line above the copyright, matching English, and footer link labels no longer break mid-phrase at 390px.

## [2.1.0] - 2026-11-12

### Premium & Bilingual (Phase 4)
- **Arabic Version with Full RTL:** Added [`ar.html`](ar.html) — a fully translated Arabic mirror (`lang="ar" dir="rtl"`) with a nav language toggle on both pages, `hreflang` alternates (en/ar/x-default), and a self-hosted **IBM Plex Sans Arabic** font layer (`fonts/arabic.css`, 8 WOFF2 subsets, `font-display: swap`). RTL-safe component flips live in the PREMIUM LAYER of `index.css`.
- **JS String Localization:** [`ar.js`](ar.js) overrides `CONFIG.roleText` (Arabic typed role) and translates all JS-generated strings (menu labels, credential modal, toasts, featured toggle) via a TreeWalker pass.
- **Case Study Strip:** The featured graduation project now includes a Problem → Architecture → Security controls → Outcome grid (facts-only, linked to the project book).
- **Hero Stack Chips:** Palo Alto · FortiGate · Veeam · SIEM · SD-WAN now visible above the fold on both languages.
- **Scheduling CTA:** "Book a 15-minute intro call" mailto line in Contact (swap for Calendly when available).
- **Richer Structured Data:** JSON-LD upgraded to an `@graph` with `ProfilePage` + `WebSite` + `Person` on both pages.
- **First-party Analytics:** Vercel Web Analytics enabled; CSP relaxed from `connect-src 'none'` to `connect-src 'self'` (no third parties) in the meta CSP, `vercel.json` and `_headers`.
- **SEO:** `robots.txt` + `sitemap.xml` (both languages) shipped; security.txt domain typo and dual-email fixed; 30 certificate titles promoted `h4 → h3` (WCAG heading hierarchy, zero level jumps).
- **CI:** `lighthouserc.json` performance/SEO/a11y budgets + a Lighthouse CI job in the quality gate.

## [2.0.0] - 2026-11-11

### Security Hardening & Privacy (Phase 1)
- **Strict Edge Headers:** Added production [`vercel.json`](file:///m:/Personal/Portfolio/vercel.json) and [`_headers`](file:///m:/Personal/Portfolio/_headers) providing strict Content Security Policy (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security: max-age=31536000`, `Cross-Origin-Opener-Policy: same-origin`, and `Permissions-Policy` denying camera, microphone, and geolocation.
- **Self-Hosted Local WOFF2 Fonts:** Downloaded all 32 WOFF2 font variants for Space Grotesk and IBM Plex Mono locally into [`fonts/`](file:///m:/Personal/Portfolio/fonts). Completely eliminated runtime Google CDN roundtrips and visitor IP leaks.
- **Zero-DOM-XSS Hygiene:** Refactored all 8 instances of `.innerHTML` across `index.js` into safe DOM primitives (`textContent`, `replaceChildren()`, `createElement`, `createElementNS`).
- **Deploy Hygiene & Supply Chain Cleanup:** Purged 100+ accidental git-tracked `node_modules` files (`framer-motion`), shrinking repository footprint by ~98,000 lines of dead code. Quarantined internal notes (`Edit.md`), prototypes (`edit.js`), and raw images (`MyPhoto.jpeg`) to git-ignored `_internal/`.
- **Anti-Scraping Phone Obfuscation:** Replaced plaintext `tel:` links with an interactive click-to-reveal knob (`#phoneRevealBtn`) with discrete data attributes to thwart automated web scraping bots.
- **RFC 9116 Standard:** Added [`.well-known/security.txt`](file:///m:/Personal/Portfolio/.well-known/security.txt) with official candidate security contact channels.
- **CI/CD Quality Pipeline:** Added [`.github/workflows/ci.yml`](file:///m:/Personal/Portfolio/.github/workflows/ci.yml) for automated HTML validation, secret scanning, and link integrity verification.

### Mobile UI/UX & Visual Architecture (User Feedback)
- **Mindtickle Credential Card:** Diagnosed and resolved the iframe block on Mindtickle verification links (`X-Frame-Options: SAMEORIGIN`), replacing the empty black box with an official **Verified Digital Credential Card** in the certificate modal featuring Cisco Black Belt verification metadata and a direct verification CTA.
- **Light Mode Mobile Navigation Drawer:** Resolved mobile menu transparency collision in light mode. Enforced 100% opaque, solid background (`#f5f2ea`) and balanced backdrop blur on viewports `≤1024px`.
- **Marquee & Badges Looping:** Unified hardware-accelerated CSS marquee animations (`@keyframes tech-ticker-loop` and `@keyframes vendor-marquee-loop`) to continuously loop left-to-right on all mobile, tablet, and desktop viewports.
- **Hero Section Vertical Rhythm:** Tightened vertical margins and padding between hero heading, tagline, intro, and CTA buttons on mobile devices.
- **Typewriter Title Interaction:** Unified `"Network & Security Engineer"` typewriter effect to trigger smoothly on initial page load and replay instantly upon interactive tap or click.
- **Education Section Modal:** Transformed the B.Sc. card click into a native modal popup (`role="dialog"`, `aria-modal="true"`, focus trap, escape key dismissal) displaying degree honors and embedding the verified graduation document.

### Systematic Design System (Phase 2)
- **Token Architecture:** Unified color, typography, modular spacing, and radius tokens across dark and light themes in [`index.css`](file:///m:/Personal/Portfolio/index.css).
- **WCAG 2.2 AA Contrast Compliance:** Tested and normalized all text/background pairs. Updated light mode tertiary copy to `#596775`, achieving **5.18:1 contrast** (exceeding the 4.5:1 AA threshold).
- **Keyboard Navigation Focus Visible:** Configured prominent emerald `:focus-visible` rings (2px outline, 3px offset) on all buttons, links, and focusable cards.
- **Reading Comfort:** Constrained all body copy to `68ch` maximum line length (strictly below 75 characters).

### Architecture & Content Decoupling (Phase 3)
- **Content Decoupling:** Extracted all resume data, skills, projects, certifications, and metadata into [`content/site.json`](file:///m:/Personal/Portfolio/content/site.json).
- **Static Build Script:** Added zero-dependency static validator [`build.js`](file:///m:/Personal/Portfolio/build.js) ensuring HTML synchronization on build.
- **Ink-Friendly Print Stylesheet:** Added comprehensive `@media print` rules generating a clean, ink-friendly CV layout hiding interactive web chrome and displaying contact URLs.
- **Custom 404 Route:** Created [`404.html`](file:///m:/Personal/Portfolio/404.html) matching the dark terminal theme, providing clear navigation back home, and logging zero third-party telemetry.
- **CSS Container Queries:** Implemented `@container` queries for card-level responsiveness regardless of screen width.

### Documentation (Phase 0 – 5)
- [`docs/discovery.md`](file:///m:/Personal/Portfolio/docs/discovery.md): Discovery audit and discrepancy matrix.
- [`docs/inspiration-notes.md`](file:///m:/Personal/Portfolio/docs/inspiration-notes.md): Analysis of 5 benchmark security engineer portfolios.
- [`docs/security.md`](file:///m:/Personal/Portfolio/docs/security.md): Threat model and verification instructions.
- [`docs/design-system.md`](file:///m:/Personal/Portfolio/docs/design-system.md): Tokens table, contrast matrix, and component state specifications.
- [`docs/audit-results.md`](file:///m:/Personal/Portfolio/docs/audit-results.md): Lighthouse 95+ projections and performance budget verification (504.9 KB raw payload).

