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
| `data.js` | Case-file content and Google Drive video IDs |

## Editing content

- Projects: `data.js` (`drive` is the Google Drive file ID; the player uses `/preview`).
- Camera path: `KEYS` in `scene.js` — each entry is `[scrollProgress, cameraPos, lookAt]`.
  The progress values line up with the sticky-pin window of each `<section>`, so if you change
  a section's height in `styles.css`, re-check the matching keyframe.
- Copy: `index.html`.

## Behaviour notes

- Phones run the same 3D scene. Only a missing WebGL context drops to the 2D fallback (same
  content, canvas illustrations, no 3D).
- Portrait viewports widen the camera to 66° FOV — the corridor is framed for landscape.
  Tune that value in `main.js` (`fovFor`) if the framing reads wrong on a phone.
- `prefers-reduced-motion` disables bloom, camera float and scroll damping.
- Quality drops (no shadows/AA, fewer dust particles, DPR 1) on ≤4-core machines or <1100px.
