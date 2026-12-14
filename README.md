<p align="center"><img src="assets/img/stis-logo.webp" alt="STIS – Smart Transformer Inspection System" width="320"></p>

# STIS Unified Operations Portal

One web portal for the **NEDC Smart Transformer Inspection System (STIS)**. It brings the project's ArcGIS Online maps and apps, dashboards, Power BI report, automation and AI assistant together behind one sidebar. It also reads the live transformer and inspection data straight from ArcGIS Online.

Developed as part of the GIS Web course, Department of Geography, Sultan Qaboos University. Supervised by Dr. Ayman Al-Bimani. Prepared by Almoatasem Saif Aldafaie and Al-Moatez Abdullah Alazri.

---

## Features

| Area | What it does |
|---|---|
| **Overview** | Critical transformers (Risk Score 80 or above, the web map's rule) pulse on the maps. An alert bar for transformers that need an immediate shutdown. Live figures from ArcGIS Online: transformers, inspections, average Health Index and Risk Score, critical and immediate-shutdown counts. An interactive ArcGIS risk map, a detail card for the latest inspection of the selected transformer, risk bands, overall condition, average risk by manufacturer, the highest-risk table, transformers by district and the latest inspections. Refreshes every 5 minutes. |
| **GIS & Web Mapping** | Shows the web map, the Experience Builder app, the ArcGIS dashboard, the Survey123 form and the StoryMap inside the portal. The web map opens first. |
| **Power BI Center** | Two tabs. *Power BI report* shows the original report inside the portal through Power BI's secure embed link (viewers sign in with Microsoft; needs a Pro or trial licence unless the workspace is on Premium/Fabric capacity). *Live overview* is the *Transformer Inspection — Executive Overview* report rebuilt inside the portal on the live ArcGIS data, with the same measures as the Power BI report: Total Inspections, Average Risk Score, At Risk (Poor or Critical), Critical Inspections, Transformer Condition, Average Risk by Manufacturer, Geographic Risk Overview, Risk Trend Over Time and Highest-Risk Transformers. Slicers for district, manufacturer, condition and inspection type; click any bar to filter. A button opens the original report in Power BI. |
| **API Center** | Live health checks for every service (feature service, web map, Survey123, Experience Builder, NEDC AI assistant). A query console runs SQL where clauses against the live feature service, with presets. You can add and test your own REST endpoints. The Make.com scenario is drawn like the Make editor, and *Run demo* animates one run using the latest real inspection (no email is sent). |
| **AI Agent** | The NEDC AI GIS Assistant inside the portal: transformer cards, inspection history, comparisons, executive summaries and PDF reports from live ArcGIS data. |
| **Transformer Explorer** | Every transformer with its latest inspection. Search by NEDC ID, filter by district, manufacturer or status (inspected, not inspected, risk above 50, critical, immediate shutdown), sort, page through, and export to CSV for Excel. Select a row to show the transformer on the map. |
| **Inspection Planner** | Chooses the transformers above a minimum Risk Score and puts them in the shortest visiting order from a starting district (nearest neighbour plus 2-opt). Shows the route on an ArcGIS map with the distance of each leg. Opens the route in Google Maps and can copy the visit list. |
| **Executive Report** | A report with key figures, recommendations generated from the data, transformers requiring action, inspection coverage by district, risk bands and average risk by manufacturer. |
| **Health Index Calculator** | The exact HEALTH_IDX formula from the Survey123 form (13 fields, 100 points). Change any answer or load a real inspection to see the Health Index, Risk Score, StoryMap band and web map category, the points per field and where points are lost. A formula audit recalculates every inspection and flags records whose stored Health Index no longer matches their answers. |
| **Spatial Analysis** | Geodesic buffer analysis around Critical, High or shutdown transformers: transformers inside each buffer, the never-inspected ones to inspect next (nearest first), overlapping risk zones, and district statistics with risk-weighted centres. |
| **Global search** | The header search also finds transformers by NEDC ID, name, district or manufacturer and opens them on the map. |
| **Report template to PDF** | API Center explains step 3 of the Make.com scenario: the Survey123 report template with its placeholders, a slider comparing it with a generated PDF, and a table showing how each placeholder is filled from a chosen inspection. |
| **Project introduction** | The Overview opens with the project introduction: university, course, students, supervisor, NEDC partnership, live headline numbers, the challenge, solution and value, and how the system works, before the operations overview. |
| **Location check** | **Start inspection** (detail card) and **Inspect** (Explorer) read the device GPS. They open the Survey123 form only within 30 m of the transformer, with GPS accuracy of 25 m or better. See [docs/survey123-location-check.md](docs/survey123-location-check.md) for the matching rule inside the form. |
| **Application Registry** | Add, edit or remove applications without touching the code. |
| **Everywhere** | Global search (Ctrl + K), dark and light modes, full-screen workspaces, phone layout. |

## Data source

The portal reads the public feature service directly. No key or sign-in is needed.

```
https://services9.arcgis.com/hS9AefXbjCCacn5Q/arcgis/rest/services/NEDC_Transformer_Inspection_System/FeatureServer
  layer 1  TX           – transformers (points)
  table 2  Inspections  – Survey123 inspections, related by GlobalID_1 = TX_GUID
```

Risk bands follow the project definition: **Risk Score = 100 − Health Index**. The bands are Low 0–25, Medium 26–50, High 51–75 and Critical 76–100.

If ArcGIS Online cannot be reached, the portal falls back to the snapshot in `assets/js/snapshot.js` and says so at the top of the overview.

## Project structure

```
stis-portal/
├── index.html                 Page shell: sidebar, header, script order
├── assets/
│   ├── css/styles.css         All styles (dark and light themes)
│   ├── img/stis-logo.webp     STIS logo
│   └── js/
│       ├── core.js            Icons, statuses, application registry, storage, navigation model
│       ├── ui.js              Navigation and embedded workspaces
│       ├── snapshot.js        Offline fallback data (12 Dec 2026)
│       ├── live-data.js       Live queries to the ArcGIS feature service, charts and tables
│       ├── map.js             Interactive map (ArcGIS Maps SDK for JavaScript 4.30)
│       ├── overview.js        Overview and API Center views
│       ├── ai-agent.js        AI Agent page (NEDC AI GIS Assistant)
│       ├── bi.js              Power BI Center (executive overview on live data)
│       ├── apicenter.js       API Center: health checks, query console, endpoints
│       ├── explorer.js        Transformer Explorer and CSV export
│       ├── about.js           About Us page
│       ├── healthindex.js     Health Index Calculator and formula audit (Survey123 formula)
│       ├── spatial.js         Spatial Analysis (buffers, inspect-next list, district centres)
│       ├── planner.js         Inspection Planner (route ordering, Google Maps link)
│       ├── report.js          Executive Report
│       ├── geofence.js        Location check before opening Survey123
│       └── app.js             Registry editor, router, events, search, start-up
├── server/                    Optional Node.js host with security headers and /api/health
├── scripts/build-single-file.py   Builds dist/stis-portal.html (one file, opens with a double-click)
└── .nojekyll                  Serves the files on GitHub Pages as they are
```

## Run it

**Option 1: one file, no setup**
```bash
python scripts/build-single-file.py
```
Then double-click `dist/stis-portal.html` to open it in Chrome or Edge.

**Option 2: any static server**
```bash
python -m http.server 8080
# open http://localhost:8080
```

**Option 3: the Node.js server (adds security headers and a health check)**
```bash
cd server
npm install
npm start
# open http://localhost:3000        health check: http://localhost:3000/api/health
```

## Publish on GitHub Pages

1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to *Deploy from a branch*. Choose **main** and **/ (root)**, then **Save**.
3. After about a minute the portal is live at `https://<user>.github.io/stis-portal/`.

## Configuration

- **Applications**: edit `DEFAULT_APPS` in `assets/js/core.js`, or use the Application Registry page. Changes made on that page are kept in the browser.
- **Feature service**: change `FS` at the top of `assets/js/live-data.js`.
- **After changing a file**, bump the `?v=` number on its `<script>` or `<link>` tag in `index.html` so browsers load the new version.
- **Status labels** are honest by design. An application shows **Connected** only after it has been tested. *Not verified* means its link is registered but untested. *External launch* means the platform does not allow embedding.

## Integration notes

| Platform | How it is connected | Note |
|---|---|---|
| ArcGIS Online (web map, Experience Builder, dashboard, Survey123, StoryMap) | Shown inside the portal | Items are public |
| Feature service | Queried live from the browser | Public. The service allows calls from any site (CORS `*`) |
| Power BI | Secure embed (sign-in) plus a live rebuild that needs no licence | Viewing the secure embed needs a Power BI Pro or trial licence |
| Make.com | Scenario drawn in the portal with a demo run; the real scenario opens in Make | Make does not allow its editor to be embedded |
| NEDC AI GIS Assistant | Shown inside the portal | Its `/ask` API cannot be called from other sites until CORS is enabled on its server |

## Security

- No passwords, keys or tokens are stored anywhere in this repository.
- Values read from services are escaped before display.
- The Node server sends a Content-Security-Policy that lists only the hosts the portal uses. It also never serves the `server/` folder.

## Install as an app

The portal is a Progressive Web App (manifest, icons and a service worker).

- **Computer (Chrome or Edge):** open the site and press **Install app** in the header, or the install icon in the address bar. STIS opens in its own window and appears in the Start menu or Applications.
- **Android (Chrome):** menu ⋮ → **Install app** (or **Add to Home screen**).
- **iPhone / iPad (Safari):** Share → **Add to Home Screen**.

Live data, maps and dashboards still need an internet connection; the portal shell opens from the cache when offline.
