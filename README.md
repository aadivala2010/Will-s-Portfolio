# Visual Stories of a Changing World

Interactive 3D documentary archive — portfolio for Will, geopolitical documentary editor.

## Run

ES modules need a server; opening `index.html` from disk will not work.

```bash
python -m http.server 8000    # then open http://localhost:8000
```

No build step, no dependencies to install — Three.js loads from a CDN via the import map in
`index.html`, and every texture (maps, timelines, newspapers, case-file covers) is drawn with
canvas 2D at runtime, so there are no image assets to ship.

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
| `data.js` | Sheet loader, CSV parsing, and the built-in fallback projects |
| `test-data.mjs` | `node test-data.mjs` — checks the sheet → projects path |
| `tools/make-og.html` | Generates `og.png`, the link-preview image (see below) |
| `CLIENT-GUIDE.md` | Hand this to the client; how to add a project without touching code |

## Handing the site over

The client adds projects by editing a Google Sheet — no GitHub account, no build, no
developer. One-time setup:

1. Import `project-sheet-template.csv` into a new Google Sheet (File → Import). The heading
   row is what the code matches on; the example row below it can be deleted.
2. **File → Share → Publish to web → that sheet → Comma-separated values (.csv)**. Publishing
   is separate from sharing, and it is what makes the CSV readable cross-origin.
3. Paste that published URL into `SHEET_CSV` at the top of `data.js`, commit, deploy.
4. Put the sheet's edit link at the top of `CLIENT-GUIDE.md` and send them the guide.

Design notes for whoever inherits this:

- `SHEET_CSV = ''` disables the sheet entirely and uses the projects baked into `data.js`.
- `loadCases()` never rejects and never resolves empty. Anything wrong with the sheet — 404,
  unpublished, timeout, no heading row, no usable rows — logs a warning and falls back to
  `FALLBACK`, so a client mistake can never blank the site. That guarantee is the reason the
  three original projects stay hardcoded; don't delete them.
- Fetching is capped at 5s (`FETCH_TIMEOUT_MS`). Google's CSV is cached ~5 min, so edits are
  not instant.
- Only `Title` and `Drive link` are required per row; everything else degrades to a hidden
  section. Country codes are limited to the keys of `REGIONS` in `textures.js`.
- The case table renders at most `TABLE_MAX` (6) covers, laid out by `caseLayout`/`caseX` in
  `scene.js`; the scroll list always shows every project. `CASE_VIEW` reads the same layout —
  if you change one, the camera and the geometry must move together.

## Editing content

- Projects: the sheet, or `FALLBACK` in `data.js` (`drive` is the Drive file ID; the player
  uses `/preview`, which requires the file shared as *Anyone with the link*).
- Camera path: `KEYS` in `scene.js` — each entry is `[scrollProgress, cameraPos, lookAt]`.
  The progress values line up with the sticky-pin window of each `<section>`, so if you change
  a section's height in `styles.css`, re-check the matching keyframe.
- Copy: `index.html`.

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
