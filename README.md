# Visual Stories of a Changing World

Interactive 3D documentary archive — portfolio for Will, geopolitical documentary editor.

## Run

ES modules need a server; opening `index.html` from disk will not work.

```bash
python -m http.server 8000    # then open http://localhost:8000
```

No build step, no dependencies to install — Three.js loads from a CDN via the import map in
`index.html`, and every texture (maps, timelines, newspapers, case-file covers) is drawn with
canvas 2D at runtime, so there are no image assets to ship. (`package.json` exists only for the
`projects.xlsx` → `data.js` tooling below — it plays no part in serving the site.)

## Deploy

Static hosting (Netlify / Vercel / GitHub Pages / any web server) — upload the folder as-is.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Markup, scroll sections, case-file modal, import map |
| `styles.css` | Overlay UI, mobile/no-WebGL fallback |
| `main.js` | Renderer, scroll-driven camera, raycasting, modal, bloom |
| `scene.js` | Archive environment + camera keyframes (`KEYS`) |
| `textures.js` | Procedural canvas textures (world map, NLE timeline, documents) |
| `data.js` | The project list (`FALLBACK`) that the site renders — auto-generated, see below |
| `projects.xlsx` | The source of truth for projects — client-editable, one row per project |
| `tools/build-data.mjs` | Converts `projects.xlsx` → the `FALLBACK` block in `data.js` |
| `.github/workflows/update-data.yml` | Runs `build-data.mjs` and commits `data.js` on every push that touches `projects.xlsx` |
| `tools/make-og.html` | Generates `og.png`, the link-preview image (see below) |

## Editing content

Projects come from `projects.xlsx`, not `data.js` directly — see `CLIENT-GUIDE.md` for the
client-facing version of this. One row per project:

| Column | Notes |
| --- | --- |
| `Title` | required |
| `Category` | shown under the title; defaults to "Documentary" if blank |
| `Drive Link` | required. A full Drive share link or a bare file ID both work. The player uses `/preview`, which requires the file shared as *Anyone with the link* |
| `Description` | one paragraph |
| `Countries` | comma-separated ISO codes for the map overlay, limited to the keys of `REGIONS` in `textures.js`. Their order also decides the connecting-line route drawn on the map |
| `Editing Breakdown` / `Visual Elements` / `Editing Techniques` | bullet lists — put one bullet per line (Alt+Enter in Excel) or separate with `;` |

The cover image is always the Drive video's thumbnail (`https://drive.google.com/thumbnail?id=<fileId>&sz=w1000`) — there's no column for it.

A row needs at minimum a `Title` and a `Drive Link` — anything else missing just degrades
(e.g. no countries means no map overlay for that project). Rows missing both are skipped.

Pushing a changed `projects.xlsx` to `main` triggers the GitHub Action, which regenerates
`data.js` and commits it back — Vercel then redeploys automatically. To do the same locally:

```bash
npm install
npm run build:data
```

`data.js` between the `AUTO-GENERATED:FALLBACK` markers is generated output — hand edits there
get overwritten the next time the sheet changes. `driveView` (below the markers) is regular
code and safe to edit directly.

Other content:

- Camera path: `KEYS` in `scene.js` — each entry is `[scrollProgress, cameraPos, lookAt]`.
  The progress values line up with the sticky-pin window of each `<section>`, so if you change
  a section's height in `styles.css`, re-check the matching keyframe.
- Copy: `index.html`.
- The case table renders at most `TABLE_MAX` (6) covers, laid out by `caseLayout`/`caseX` in
  `scene.js`; the scroll list always shows every project. `CASE_VIEW` reads the same layout —
  if you change one, the camera and the geometry must move together.

## Link preview image

`og.png` is not in the repo — generate it once: serve the site, open `/tools/make-og.html`,
click Download, save the file next to `index.html`. It renders from `textures.js`, so the
preview always matches the real hero. Without it the meta tags still work, just with no image.

The `og:image` path is relative. Current scrapers resolve that; if you hit an old one that
doesn't, make it absolute once the domain is known.

## Behaviour notes

- Phones run the same 3D scene. Only a missing WebGL context drops to the 2D fallback (same
  content, canvas illustrations, no 3D).
- Portrait viewports widen the camera to 66° FOV — the corridor is framed for landscape.
  Tune that value in `main.js` (`fovFor`) if the framing reads wrong on a phone.
- `#case-002` opens that project on load; opening one rewrites the hash via `replaceState`
  (no history spam, and it cannot re-trigger `hashchange`).
- Room tone is synthesised in `initSound()` — filtered noise plus two low sines, no audio file.
  Off by default and only ever started by a user gesture; the choice persists in
  `localStorage`, and it fades out while the tab is hidden.
- Case-file covers show a still from the film when one is usable. `stillOk()` rejects
  near-black frames, which is what an auto-grabbed documentary thumbnail usually is; those fall
  back to the map inset. Images need CORS to be a WebGL texture — Drive's thumbnail endpoint
  sends `Access-Control-Allow-Origin: *`, an arbitrary host may not.
- `prefers-reduced-motion` disables bloom, camera float and scroll damping.
- Quality drops (no shadows/AA, fewer dust particles, DPR 1) on ≤4-core machines or <1100px.
