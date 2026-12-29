# Mohamed Qurtam: portfolio

The source of [qurtamportfolio.vercel.app](https://qurtamportfolio.vercel.app), the portfolio of a network and security engineer in Egypt. In English and [Arabic](https://qurtamportfolio.vercel.app/ar).

## Labs

| Lab | What it does |
|---|---|
| [FortiGate to Splunk detections](labs/fortigate-splunk-detections) | Six Splunk searches that find attacks in FortiGate logs, with sample logs, tests and MITRE ATT&CK mapping |
| [FortiGate policy audit](labs/fortigate-policy-audit) | A Python tool that reports 12 common mistakes in a FortiGate configuration backup. [Try it in your browser](https://qurtamportfolio.vercel.app/projects/firewall-policy-audit#bench) |

Both run with Python 3 alone. All logs, addresses and configurations in them are invented.

## The site

Plain HTML, CSS and JavaScript, with no framework and no packages. Every page works without JavaScript. Visits are counted with Vercel Web Analytics, which sets no cookies.

| Path | Contents |
|---|---|
| `index.html`, `ar.html` | The home page in each language |
| `content/pages/` | Source of the project pages, the notes and the CV |
| `projects/`, `ar/`, `notes.html`, `cv.html`, `feed.xml` | Built from `content/pages/`. Do not edit these. |
| `index.css`, `index.js`, `theme.js` | Styles and behaviour for every page |
| `palette.js`, `audit-page.js` | The search window and the audit tool on its page. Loaded only when somebody uses them. |
| `assets/` | Small copies of those files, which the pages load, and the lists of the search. Built, do not edit. |
| `docs/design-system.md` | Colours, type, components and rules |

```sh
npm run build   # rebuild after changing the home pages, content/pages, the styles or the scripts
npm test        # check links, anchors, both languages and the built pages
```

## Licence

The code in [`labs/`](labs) is under the [MIT licence](labs/LICENSE). The rest of the repository, including the text, the photos and the CV, is not licensed for reuse.
