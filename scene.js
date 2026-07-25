/* Archive environment. Shared materials/geometry, instanced shelf files, no external assets. */
import * as THREE from 'three';
import {
  texture, worldMap, timelinePanel, newspaper, docPage, dataScreen,
  caseLabel, loadStill, plate, dustSprite, scanlines, CYAN, AMBER
} from './textures.js';

const box = new THREE.BoxGeometry(1, 1, 1);
const plane = new THREE.PlaneGeometry(1, 1);

const M = {
  concrete: new THREE.MeshStandardMaterial({ color: 0x14181d, roughness: .95, metalness: .02 }),
  floor: new THREE.MeshStandardMaterial({ color: 0x0c1014, roughness: .55, metalness: .25 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x272d35, roughness: .55, metalness: .75 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: 0x171b21, roughness: .6, metalness: .6 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x2e241b, roughness: .78, metalness: .05 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x0a0f14, roughness: .18, metalness: .5 }),
  strip: new THREE.MeshBasicMaterial({ color: 0x8fb6d0 }),
  warm: new THREE.MeshBasicMaterial({ color: 0xffd9a0 })
};

const add = (parent, geo, mat, [x, y, z], [sx, sy, sz] = [1, 1, 1], rot) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
  parent.add(m);
  return m;
};

const screen = (canvas, w, h, pos, rot) => {
  const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: texture(canvas), toneMapped: false }));
  m.scale.set(w, h, 1); m.position.set(...pos);
  if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
  return m;
};

/* Case-file table layout. The table top is 4.4 wide, so covers spread from its centre and
   shrink once they would touch (a cover is .86 wide, hence the .95 spacing floor). Both the
   geometry and the camera's focus pose read from here — they must not drift apart. */
export const TABLE_MAX = 6;
export const caseLayout = n => {
  const gap = n <= 3 ? 1.4 : 3.9 / n;
  return { gap, scale: Math.min(1, gap / .95) };
};
export const caseX = (i, n) => (i - (n - 1) / 2) * caseLayout(n).gap;

export function buildArchive(scene, cases, { quality = 'high' } = {}) {
  const root = new THREE.Group();
  scene.add(root);
  const anim = [];              // per-frame callbacks
  const caseMeshes = [];
  const shelfFiles = [];        // instance transforms
  const dummy = new THREE.Object3D();

  /* ---------- shell ---------- */
  const Z0 = 10, Z1 = -52, LEN = Z0 - Z1, MID = (Z0 + Z1) / 2, W = 14, H = 4.4;
  const floor = add(root, plane, M.floor, [0, 0, MID], [W, LEN, 1], [-Math.PI / 2, 0, 0]);
  floor.receiveShadow = true;
  add(root, plane, M.concrete, [0, H, MID], [W, LEN, 1], [Math.PI / 2, 0, 0]);
  add(root, plane, M.concrete, [-W / 2, H / 2, MID], [LEN, H, 1], [0, Math.PI / 2, 0]);
  add(root, plane, M.concrete, [W / 2, H / 2, MID], [LEN, H, 1], [0, -Math.PI / 2, 0]);
  add(root, plane, M.concrete, [0, H / 2, Z1], [W, H, 1]);
  add(root, plane, M.concrete, [0, H / 2, Z0], [W, H, 1], [0, Math.PI, 0]);

  // structural ribs + ceiling strips
  for (let z = Z0 - 3; z > Z1; z -= 6) {
    add(root, box, M.darkSteel, [-W / 2 + .12, H / 2, z], [.24, H, .5]);
    add(root, box, M.darkSteel, [W / 2 - .12, H / 2, z], [.24, H, .5]);
    add(root, box, M.darkSteel, [0, H - .1, z], [W, .2, .4]);
    add(root, box, M.strip, [0, H - .22, z - 3], [2.6, .05, .12]);
  }

  /* ---------- zone 1: shelves ---------- */
  const shelfFileGeo = new THREE.BoxGeometry(.26, .34, .22);
  const buildShelf = (px, pz, flip) => {
    const g = new THREE.Group();
    g.position.set(px, 0, pz);
    g.rotation.y = flip ? Math.PI : 0;
    const w = 2.4, h = 3.2, d = .6;
    for (const sx of [-w / 2, w / 2]) {
      add(g, box, M.steel, [sx, h / 2, -d / 2], [.07, h, .07]);
      add(g, box, M.steel, [sx, h / 2, d / 2], [.07, h, .07]);
    }
    for (let i = 0; i < 5; i++) {
      const y = .45 + i * .66;
      const b = add(g, box, M.steel, [0, y, 0], [w, .05, d]);
      b.receiveShadow = true;
      // file rows (instanced later)
      const n = 7;
      for (let j = 0; j < n; j++) {
        if (Math.random() < .12) continue;
        dummy.position.set(px + (flip ? -1 : 1) * (-w / 2 + .22 + j * (w - .4) / (n - 1)), y + .2, pz + (Math.random() - .5) * .12);
        dummy.rotation.set(0, (flip ? Math.PI : 0) + (Math.random() - .5) * .12, (Math.random() - .5) * .09);
        dummy.scale.set(1, .85 + Math.random() * .35, 1);
        dummy.updateMatrix();
        shelfFiles.push(dummy.matrix.clone());
      }
    }
    add(g, box, M.darkSteel, [0, h, 0], [w + .1, .08, d + .06]);
    root.add(g);
  };
  for (let z = 4; z > -8; z -= 3) { buildShelf(-4.6, z); buildShelf(4.6, z, true); }
  for (let z = -30; z > -44; z -= 3.4) { buildShelf(-5.4, z); }

  const files = new THREE.InstancedMesh(
    shelfFileGeo,
    new THREE.MeshStandardMaterial({ roughness: .85, metalness: .02 }),
    shelfFiles.length
  );
  const palette = [0x8f7f5f, 0x6b6353, 0x9b8a63, 0x4b5560, 0x7a6a4d, 0x39424c];
  const col = new THREE.Color();
  shelfFiles.forEach((m, i) => {
    files.setMatrixAt(i, m);
    files.setColorAt(i, col.setHex(palette[i % palette.length]));
  });
  files.castShadow = quality === 'high';
  root.add(files);

  /* ---------- zone 2: case file table ---------- */
  const table = new THREE.Group();
  table.position.set(2.1, 0, -13);
  root.add(table);
  const top = add(table, box, M.wood, [0, .92, 0], [4.4, .09, 1.7]);
  top.castShadow = top.receiveShadow = true;
  for (const [dx, dz] of [[-2, -.7], [2, -.7], [-2, .7], [2, .7]])
    add(table, box, M.steel, [dx, .46, dz], [.08, .92, .08]);
  add(table, plane, new THREE.MeshBasicMaterial({ map: texture(plate('CASE FILES', 'SELECT TO OPEN')), transparent: true, toneMapped: false }),
    [0, .97, .72], [1.5, .375, 1], [-Math.PI / 2, 0, 0]);

  // ponytail: the table shows at most TABLE_MAX covers; the scroll list carries every project.
  // Beyond that they overlap into mush — pages of shelf props would be the real fix.
  const shown = cases.slice(0, TABLE_MAX);
  const { scale } = caseLayout(shown.length);
  shown.forEach((item, i) => {
    const g = new THREE.Group();
    g.position.set(caseX(i, shown.length), .965, 0);
    g.rotation.set(-.42, (i - (shown.length - 1) / 2) * .12, 0);
    const cover = new THREE.Mesh(box, new THREE.MeshStandardMaterial({
      map: texture(caseLabel(item)), roughness: .82, metalness: .02, emissive: 0x0a1218, emissiveIntensity: 0
    }));
    cover.scale.set(.86 * scale, 1.16 * scale, .045);
    cover.position.y = .58 * scale + .29 * (1 - scale);
    cover.castShadow = true;
    g.add(cover);
    // paper edge
    add(g, box, new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: .95 }),
      [0, cover.position.y, -.032], [.8 * scale, 1.1 * scale, .02]);
    g.userData = { index: i, cover, baseY: g.position.y };
    table.add(g);
    caseMeshes.push(cover);
    cover.userData.group = g;
    cover.userData.index = i;

    // The cover renders immediately with the map inset; a usable frame from the film swaps in
    // when it arrives. Off the critical path, and a dead or black image just never resolves one.
    loadStill(item.still).then(still => {
      if (!still) return;
      const map = texture(caseLabel(item, still));
      cover.material.map.dispose();
      cover.material.map = map;
      cover.material.needsUpdate = true;
    });
  });

  /* ---------- zone 3: map wall + screens ---------- */
  const wall = screen(worldMap({ w: 1400, h: 700, marks: ['US', 'CN', 'RU', 'IN', 'BR', 'ZA', 'EU'], arcs: [['US', 'CN'], ['CN', 'RU'], ['RU', 'EU'], ['IN', 'CN'], ['BR', 'ZA'], ['US', 'EU']], label: 'GLOBAL SITUATION BOARD' }),
    9, 4.5, [-6.83, 2.25, -21], [0, Math.PI / 2, 0]);
  root.add(wall);
  const scan = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({
    map: texture(scanlines(), { repeat: [1, 6] }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
  }));
  scan.scale.set(9, 4.5, 1); scan.position.set(-6.8, 2.25, -21); scan.rotation.y = Math.PI / 2;
  root.add(scan);
  add(root, box, M.darkSteel, [-6.9, 2.25, -21], [.1, 4.8, 9.3]);

  const wallLight = new THREE.PointLight(0x4fd6ff, 9, 14, 2);
  wallLight.position.set(-5.4, 2.4, -21);
  root.add(wallLight);

  // satellite / data screens, right wall
  ['sat', 'bars', 'terminal', 'wave'].forEach((kind, i) => {
    const z = -17.5 - i * 2.6;
    root.add(screen(dataScreen(kind), 2.1, 1.3, [6.78, 2.3, z], [0, -Math.PI / 2, 0]));
    add(root, box, M.darkSteel, [6.86, 2.3, z], [.08, 1.5, 2.3]);
  });
  const rl = new THREE.PointLight(0x6fd0ff, 6, 12, 2);
  rl.position.set(5.6, 2.3, -21); root.add(rl);

  // research boards / newspaper archive
  const boardMat = kind => new THREE.MeshStandardMaterial({ map: texture(kind), roughness: .95 });
  for (let i = 0; i < 5; i++) {
    const z = -11.6 - i * 1.15;
    const pinned = add(root, plane, boardMat(i % 2 ? newspaper({ headline: ['GLOBAL ORDER SHIFTS', 'STRAIT TENSIONS RISE', 'TRADE BLOC EXPANDS', 'SUMMIT ENDS WITHOUT DEAL'][i % 4] }) : docPage({ title: ['FIELD RESEARCH', 'TRANSCRIPT 04', 'SOURCE LOG'][i % 3] })),
      [-6.6, 1.55 + (i % 2) * .12, z], [.78, 1.05, 1], [0, Math.PI / 2, (Math.random() - .5) * .07]);
    pinned.receiveShadow = false;
  }

  // free-standing timeline display
  const tl = screen(timelinePanel({ label: 'ARCHIVE MASTER TIMELINE', tracks: 7 }), 3.6, 1.8, [3.4, 2.1, -25.6], [0, -.45, 0]);
  root.add(tl);
  add(root, box, M.darkSteel, [3.4, 2.1, -25.5], [3.8, 2, .08], [0, -.45, 0]);
  add(root, box, M.steel, [3.4, 1.05, -25.5], [.12, 2.1, .12]);

  /* ---------- zone 4: editing workstation ---------- */
  const ws = new THREE.Group();
  ws.position.set(0, 0, -34.5);
  root.add(ws);
  const desk = add(ws, box, M.wood, [0, .76, 0], [4.6, .08, 1.5]);
  desk.castShadow = desk.receiveShadow = true;
  add(ws, box, M.darkSteel, [-2.1, .38, 0], [.12, .76, 1.3]);
  add(ws, box, M.darkSteel, [2.1, .38, 0], [.12, .76, 1.3]);
  const monitors = [
    [timelinePanel({ label: 'SEQ · CH04 "THE STRAIT"', tracks: 6, seed: 3 }), 2.2, 1.24, [0, 1.52, -.35], [0, 0, 0]],
    [worldMap({ w: 900, h: 500, marks: ['CN', 'TW'], arcs: [['CN', 'TW']], label: 'MAP LAYER 03' }), 1.5, .84, [-1.75, 1.36, -.1], [0, .5, 0]],
    [dataScreen('wave'), 1.5, .84, [1.75, 1.36, -.1], [0, -.5, 0]]
  ];
  monitors.forEach(([cv, w, h, pos, rot]) => {
    ws.add(screen(cv, w, h, pos, rot));
    add(ws, box, M.darkSteel, [pos[0], pos[1], pos[2] - .04], [w + .06, h + .06, .06], rot);
    add(ws, box, M.steel, [pos[0], pos[1] - h / 2 - .16, pos[2] - .02], [.1, .32, .1]);
    add(ws, box, M.steel, [pos[0], .81, pos[2]], [.42, .03, .26]);
  });
  const wsLight = new THREE.PointLight(0x8fd4ff, 5, 8, 2);
  wsLight.position.set(0, 1.6, -33.6); root.add(wsLight);

  // desk objects: keyboard, control surface, notes, lens/camera, coffee
  add(ws, box, M.darkSteel, [0, .82, .45], [1.3, .03, .38]);
  add(ws, box, M.steel, [1.35, .83, .45], [.5, .06, .34]);
  for (let i = 0; i < 3; i++)
    add(ws, plane, new THREE.MeshStandardMaterial({ map: texture(docPage({ w: 300, h: 400, title: 'NOTES', redact: false })), roughness: .95 }),
      [-1.5 + i * .12, .805, .5 - i * .04], [.42, .56, 1], [-Math.PI / 2, 0, .4 + i * .2]);
  // camera body + lens
  const cam = new THREE.Group(); cam.position.set(-2.0, .95, .3); cam.rotation.y = .7; ws.add(cam);
  add(cam, box, M.darkSteel, [0, 0, 0], [.34, .24, .22]);
  add(cam, new THREE.CylinderGeometry(.09, .1, .26, 18), M.steel, [0, 0, .2], [1, 1, 1], [Math.PI / 2, 0, 0]);
  add(cam, new THREE.CylinderGeometry(.075, .075, .02, 18), M.glass, [0, 0, .33], [1, 1, 1], [Math.PI / 2, 0, 0]);
  add(cam, box, M.steel, [0, .16, 0], [.1, .08, .1]);
  add(ws, new THREE.CylinderGeometry(.05, .04, .11, 16), M.steel, [1.9, .85, .35]);

  /* ---------- zone 5: director's desk ---------- */
  const dd = new THREE.Group();
  dd.position.set(0, 0, -46.5);
  root.add(dd);
  const dtop = add(dd, box, M.wood, [0, .78, 0], [3.4, .1, 1.4]);
  dtop.castShadow = dtop.receiveShadow = true;
  add(dd, box, M.darkSteel, [0, .39, -.5], [3.2, .78, .3]);
  add(dd, box, M.steel, [-1.5, .39, .5], [.1, .78, .1]);
  add(dd, box, M.steel, [1.5, .39, .5], [.1, .78, .1]);
  // chair — behind the desk, so it never blocks the plate
  add(dd, box, M.darkSteel, [0, .48, -1.5], [.7, .1, .7]);
  add(dd, box, M.darkSteel, [0, .85, -1.82], [.7, .75, .1]);
  add(dd, new THREE.CylinderGeometry(.05, .05, .45, 12), M.steel, [0, .25, -1.5]);
  add(dd, new THREE.CylinderGeometry(.32, .32, .04, 16), M.darkSteel, [0, .04, -1.5]);
  // name plate + contact screen
  dd.add(screen(plate('WILL', 'GEOPOLITICAL DOCUMENTARY EDITOR'), 1.5, .375, [0, .87, .35], [-.35, 0, 0]));
  dd.add(screen(plate('ARCHIVE STATUS · OPEN', 'COMMISSIONS · DOCUMENTARY EDIT'), 2.6, .65, [0, 1.85, -.62], [-.12, 0, 0]));
  add(dd, box, M.darkSteel, [0, 1.85, -.68], [2.7, .75, .06], [-.12, 0, 0]);
  // desk lamp
  const lamp = new THREE.Group(); lamp.position.set(-1.2, .83, -.2); dd.add(lamp);
  add(lamp, new THREE.CylinderGeometry(.12, .14, .03, 16), M.steel, [0, 0, 0]);
  add(lamp, new THREE.CylinderGeometry(.015, .015, .5, 8), M.steel, [0, .25, 0], [1, 1, 1], [0, 0, -.25]);
  add(lamp, new THREE.ConeGeometry(.14, .18, 18, 1, true), M.steel, [.13, .5, 0], [1, 1, 1], [0, 0, Math.PI + .5]);
  add(lamp, new THREE.SphereGeometry(.05, 10, 10), M.warm, [.14, .44, 0]);
  const lampLight = new THREE.PointLight(0xffb257, 3, 5, 2);
  lampLight.position.set(-1.05, 1.2, -.2); dd.add(lampLight);
  // scattered papers
  for (let i = 0; i < 4; i++)
    add(dd, plane, new THREE.MeshStandardMaterial({ map: texture(docPage({ w: 300, h: 400, title: 'BRIEF' })), roughness: .95 }),
      [.6 + i * .1, .835 + i * .004, .2 + i * .08], [.44, .58, 1], [-Math.PI / 2, 0, -.5 + i * .25]);

  /* ---------- lighting ---------- */
  scene.add(new THREE.AmbientLight(0x2a3644, .5));
  const hemi = new THREE.HemisphereLight(0x3d5568, 0x090c10, .45);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xbcd8f0, .25);
  key.position.set(6, 9, 4);
  scene.add(key);

  const spot = (color, intensity, pos, targetZ, shadow, angle = .62, targetX = pos[0] * .3) => {
    const s = new THREE.SpotLight(color, intensity, 26, angle, .55, 1.6);
    s.position.set(...pos);
    s.target.position.set(targetX, 0, targetZ);
    if (shadow && quality === 'high') {
      s.castShadow = true;
      s.shadow.mapSize.set(1024, 1024);
      s.shadow.bias = -0.0012;
      s.shadow.camera.far = 22;
    }
    root.add(s, s.target);
    return s;
  };
  spot(0xcfe6ff, 150, [0, 4.1, 2], -2, false, 1.05);
  spot(0xcfe6ff, 110, [0, 4.1, -5], -6, false, 1.05);
  // shelf practicals — the corridor has to read, not just the pools of light
  for (const z of [2, -4, -33, -40]) {
    const p = new THREE.PointLight(0xffd9ad, 14, 11, 1.7);
    p.position.set(0, 3.4, z);
    root.add(p);
  }
  spot(0xffd8b0, 68, [2.1, 4.3, -12.2], -13.2, true, .8, 2.1);
  spot(0xbcd8f0, 95, [-2, 4.1, -20], -21);
  spot(0xcfe6ff, 140, [0, 4.1, -33.6], -34.6, true);
  spot(0xffd0a0, 80, [0, 4.1, -45.6], -46.6, true, .7);

  /* ---------- dust ---------- */
  const count = quality === 'high' ? 1500 : 500;
  const pos = new Float32Array(count * 3);
  const drift = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - .5) * W;
    pos[i * 3 + 1] = Math.random() * H;
    pos[i * 3 + 2] = Z1 + Math.random() * LEN;
    drift[i] = .1 + Math.random() * .5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    map: texture(dustSprite()), size: .028, sizeAttenuation: true, transparent: true,
    opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false
  }));
  root.add(dust);

  anim.push((t, dt) => {
    const p = dustGeo.attributes.position.array;
    for (let i = 0; i < count; i++) {
      p[i * 3 + 1] += drift[i] * dt * .06;
      p[i * 3] += Math.sin(t * .3 + i) * dt * .012;
      if (p[i * 3 + 1] > H) p[i * 3 + 1] = 0;
    }
    dustGeo.attributes.position.needsUpdate = true;
    scan.material.map.offset.y = (t * .035) % 1;
    wallLight.intensity = 9 + Math.sin(t * 1.7) * .8;
    wsLight.intensity = 5 + Math.sin(t * 2.3 + 1) * .5;
    lampLight.intensity = 3 + Math.sin(t * 4.1) * .15;
  });

  return {
    caseMeshes,
    update: (t, dt) => anim.forEach(f => f(t, dt)),
    dispose() {
      root.traverse(o => {
        o.geometry?.dispose?.();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        mats.forEach(m => { m.map?.dispose?.(); m.dispose(); });
      });
      scene.remove(root);
    }
  };
}

/* Camera path: [scrollProgress, position, lookAt] */
/* Keyframes line up with each section's sticky-pin window. Heights are all vh-based, so the
   ratios hold at any viewport size — but they are derived from the section stack in index.html
   (hero 200 + intro 180 + cases 180 + spacer 150 + about 180 + contact 150 = 1040vh, minus one
   100vh viewport = 940vh of scroll). Change a height and these have to be re-derived:
   hero .00-.11 | intro .21-.30 | cases .40-.49 | editor .76-.84 | desk .95-1
   The .49-.76 stretch is the map-wall corridor — travelled, not dwelt on, no copy over it. */
export const KEYS = [
  [0.000, [0, 1.66, 7.2], [0, 1.55, -2]],
  [0.106, [0, 1.64, 4.6], [-.2, 1.52, -3.5]],
  [0.213, [-.4, 1.60, 0.4], [-1.4, 1.46, -5.2]],
  [0.298, [-.2, 1.58, -2.6], [-1.0, 1.44, -8.0]],
  [0.404, [.15, 1.56, -6.6], [1.2, 1.34, -12.4]],
  [0.489, [.25, 1.54, -7.9], [1.25, 1.30, -12.7]],
  [0.541, [.6, 1.56, -11.8], [-1.0, 1.62, -16.4]],
  [0.582, [2.6, 1.66, -16.6], [-3.2, 1.86, -20.0]],
  [0.623, [2.3, 1.68, -18.6], [-3.2, 1.90, -21.6]],
  [0.660, [2.0, 1.68, -20.4], [-3.2, 1.92, -23.2]],
  [0.697, [1.6, 1.62, -21.6], [5.4, 1.90, -24.0]],
  [0.725, [1.2, 1.58, -24.5], [3.6, 1.80, -26.6]],
  [0.755, [-.5, 1.52, -31.0], [.35, 1.40, -34.8]],
  [0.840, [-.5, 1.46, -33.1], [.35, 1.36, -35.2]],
  [0.907, [0, 1.50, -38.6], [0, 1.28, -44.0]],
  [0.947, [0, 1.48, -43.4], [0, 1.18, -47.0]],
  [1.000, [0, 1.45, -44.6], [0, 1.15, -47.2]]
];

/** Camera pose when a case file is opened. Projects past the table just get its centre view. */
export const CASE_VIEW = (i, n = 3) => {
  const shown = Math.min(n, TABLE_MAX);
  const x = caseX(Math.min(i, shown - 1), shown);
  return {
    pos: [2.1 + x * .5, 1.5, -11.1],
    look: [2.1 + x, 1.45, -13]
  };
};
