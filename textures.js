/* Procedural canvas textures — no external assets, nothing to download. */
import * as THREE from 'three';

export const INK = '#05070a';
export const CYAN = '#4fd6ff';
export const AMBER = '#ffb257';
export const RED = '#ff5a4d';

export function makeCanvas(w, h, fill = INK) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = fill;
  x.fillRect(0, 0, w, h);
  return { c, x };
}

export function texture(canvas, { repeat, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;   // disposed with its material in buildArchive().dispose()
}

/* ---------- world geography (coarse, stylised) ---------- */
const LAND = [
  // North America
  [[-168,66],[-158,71],[-125,70],[-95,73],[-80,73],[-60,60],[-52,47],[-65,45],[-70,41],[-75,35],[-81,25],[-97,26],[-105,20],[-115,32],[-125,40],[-125,49],[-135,58],[-150,60]],
  // Central + South America
  [[-105,20],[-97,26],[-90,15],[-83,9],[-77,8],[-70,12],[-60,10],[-51,0],[-44,-3],[-35,-8],[-38,-15],[-48,-25],[-58,-35],[-66,-45],[-70,-52],[-75,-50],[-73,-40],[-71,-30],[-70,-18],[-77,-5],[-79,2],[-84,10],[-95,16]],
  // Greenland
  [[-45,60],[-25,70],[-20,76],[-30,83],[-55,82],[-70,78],[-58,68]],
  // Eurasia
  [[-10,36],[-9,44],[-2,49],[4,53],[8,58],[5,62],[12,68],[28,71],[40,68],[60,72],[75,73],[100,77],[130,73],[160,70],[180,66],[180,59],[155,58],[142,48],[132,43],[127,35],[122,30],[112,21],[105,10],[100,5],[97,16],[90,22],[80,13],[73,20],[66,25],[58,25],[50,29],[43,40],[36,41],[28,41],[20,42],[14,38],[3,42]],
  // Arabia
  [[43,12],[52,17],[57,23],[48,29],[40,29],[35,28],[38,20]],
  // Africa
  [[-17,15],[-16,22],[-10,30],[0,35],[10,34],[20,32],[32,31],[35,23],[38,18],[43,12],[51,12],[48,3],[41,-3],[40,-12],[35,-20],[32,-26],[27,-33],[18,-35],[12,-18],[9,-2],[2,5],[-8,4],[-13,8]],
  // Australia
  [[114,-22],[122,-18],[130,-12],[137,-12],[142,-11],[146,-19],[151,-25],[153,-30],[150,-37],[143,-39],[136,-35],[129,-32],[120,-34],[115,-34],[113,-26]],
  // Japan / UK / NZ / Madagascar
  [[130,31],[135,34],[141,40],[145,44],[142,45],[138,37],[132,33]],
  [[-5,50],[-2,53],[-3,58],[-6,57],[-6,52]],
  [[172,-41],[176,-38],[178,-37],[174,-44],[167,-46],[170,-43]],
  [[44,-12],[50,-15],[50,-25],[45,-25],[43,-18]]
];

export const REGIONS = {
  US: [-98, 39, 'UNITED STATES'], CN: [104, 35, 'CHINA'], TW: [121, 24, 'TAIWAN'],
  JP: [138, 36, 'JAPAN'], RU: [95, 61, 'RUSSIA'], IN: [79, 22, 'INDIA'],
  BR: [-51, -11, 'BRAZIL'], ZA: [25, -29, 'SOUTH AFRICA'], EU: [10, 50, 'EUROPE']
};

const proj = (lon, lat, w, h) => [((lon + 180) / 360) * w, ((90 - lat) / 180) * h];

/** Dot-matrix intelligence map. marks/arcs use REGIONS keys. */
export function worldMap({ w = 1024, h = 512, marks = [], arcs = [], accent = CYAN, label = '', step = 6 } = {}) {
  const { c, x } = makeCanvas(w, h, '#060a10');

  // graticule
  x.strokeStyle = 'rgba(120,170,200,.09)'; x.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 20) { const [px] = proj(lon, 0, w, h); x.beginPath(); x.moveTo(px, 0); x.lineTo(px, h); x.stroke(); }
  for (let lat = -80; lat <= 80; lat += 20) { const [, py] = proj(0, lat, w, h); x.beginPath(); x.moveTo(0, py); x.lineTo(w, py); x.stroke(); }

  // landmass -> offscreen mask -> dot matrix
  const mask = makeCanvas(w, h, '#000');
  mask.x.fillStyle = '#fff';
  for (const poly of LAND) {
    mask.x.beginPath();
    poly.forEach(([lon, lat], i) => { const [px, py] = proj(lon, lat, w, h); i ? mask.x.lineTo(px, py) : mask.x.moveTo(px, py); });
    mask.x.closePath(); mask.x.fill();
  }
  const data = mask.x.getImageData(0, 0, w, h).data;
  const r = Math.max(1, step * 0.22);
  x.fillStyle = 'rgba(150,200,225,.5)';
  for (let py = step; py < h; py += step) {
    for (let px = step; px < w; px += step) {
      if (data[(py * w + px) * 4] > 128) { x.beginPath(); x.arc(px, py, r, 0, 6.284); x.fill(); }
    }
  }

  // connection arcs
  x.lineWidth = Math.max(1, w / 700);
  for (const [a, b] of arcs) {
    if (!REGIONS[a] || !REGIONS[b]) continue;
    const [ax, ay] = proj(REGIONS[a][0], REGIONS[a][1], w, h);
    const [bx, by] = proj(REGIONS[b][0], REGIONS[b][1], w, h);
    const g = x.createLinearGradient(ax, ay, bx, by);
    g.addColorStop(0, accent + '00'); g.addColorStop(.5, accent + 'cc'); g.addColorStop(1, accent + '00');
    x.strokeStyle = g;
    x.beginPath(); x.moveTo(ax, ay);
    x.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - Math.abs(bx - ax) * .28, bx, by);
    x.stroke();
  }

  // marks
  x.font = `500 ${Math.round(w / 64)}px "IBM Plex Mono", monospace`;
  x.textBaseline = 'middle';
  for (const key of marks) {
    const reg = REGIONS[key]; if (!reg) continue;
    const [px, py] = proj(reg[0], reg[1], w, h);
    const R = w / 70;
    const glow = x.createRadialGradient(px, py, 0, px, py, R * 3.2);
    glow.addColorStop(0, accent + '55'); glow.addColorStop(1, accent + '00');
    x.fillStyle = glow; x.beginPath(); x.arc(px, py, R * 3.2, 0, 6.284); x.fill();
    x.strokeStyle = accent; x.lineWidth = Math.max(1, w / 800);
    x.beginPath(); x.arc(px, py, R, 0, 6.284); x.stroke();
    x.beginPath(); x.moveTo(px - R * 1.7, py); x.lineTo(px - R * .5, py);
    x.moveTo(px + R * .5, py); x.lineTo(px + R * 1.7, py);
    x.moveTo(px, py - R * 1.7); x.lineTo(px, py - R * .5);
    x.moveTo(px, py + R * .5); x.lineTo(px, py + R * 1.7); x.stroke();
    x.fillStyle = accent; x.beginPath(); x.arc(px, py, R * .28, 0, 6.284); x.fill();
    x.fillStyle = 'rgba(230,245,255,.85)';
    x.fillText(reg[2], px + R * 2.1, py + R * .1);
  }

  if (label) {
    x.font = `500 ${Math.round(w / 58)}px "IBM Plex Mono", monospace`;
    x.fillStyle = accent; x.fillText(label, w * .035, h * .07);
    x.fillStyle = 'rgba(150,180,200,.55)';
    x.font = `400 ${Math.round(w / 78)}px "IBM Plex Mono", monospace`;
    x.fillText('EQUIRECTANGULAR · WGS84 · ARCHIVE RENDER', w * .035, h * .945);
  }
  // frame
  x.strokeStyle = 'rgba(120,170,200,.25)'; x.lineWidth = 2;
  x.strokeRect(1, 1, w - 2, h - 2);
  return c;
}

/* ---------- NLE timeline ---------- */
export function timelinePanel({ w = 1024, h = 512, label = 'SEQUENCE 01', tracks = 6, seed = 7 } = {}) {
  const { c, x } = makeCanvas(w, h, '#0a0d12');
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const colors = ['#4fd6ff', '#ffb257', '#7de08a', '#c58bff', '#ff5a4d', '#5c9bff'];
  const top = h * .17, th = (h - top - h * .06) / tracks;

  x.fillStyle = 'rgba(255,255,255,.04)'; x.fillRect(0, 0, w, top);
  x.font = `500 ${Math.round(h / 22)}px "IBM Plex Mono", monospace`;
  x.fillStyle = CYAN; x.fillText(label, 18, top * .45);
  x.fillStyle = 'rgba(150,180,200,.6)';
  x.font = `400 ${Math.round(h / 30)}px "IBM Plex Mono", monospace`;
  x.fillText('00:14:22:06   ·   3840×2160   ·   24 FPS', 18, top * .8);

  // ruler
  x.strokeStyle = 'rgba(160,190,215,.28)';
  for (let i = 0; i <= 40; i++) {
    const px = (i / 40) * w;
    x.beginPath(); x.moveTo(px, top - 10); x.lineTo(px, top); x.stroke();
  }

  for (let t = 0; t < tracks; t++) {
    const y = top + t * th;
    x.fillStyle = t % 2 ? 'rgba(255,255,255,.02)' : 'rgba(255,255,255,.035)';
    x.fillRect(0, y, w, th - 2);
    x.fillStyle = 'rgba(150,180,200,.45)';
    x.font = `400 ${Math.round(th * .3)}px "IBM Plex Mono", monospace`;
    x.fillText(t < 3 ? `V${3 - t}` : `A${t - 2}`, 8, y + th * .55);
    let px = 46 + rnd() * 40;
    while (px < w - 30) {
      const cw = 40 + rnd() * (t < 3 ? 190 : 260);
      const col = colors[(t + Math.floor(px)) % colors.length];
      x.fillStyle = col + '30'; x.fillRect(px, y + 4, cw, th - 12);
      x.fillStyle = col + 'bb'; x.fillRect(px, y + 4, 2, th - 12);
      if (t >= 3) { // waveform
        x.strokeStyle = col + '99'; x.beginPath();
        for (let i = 0; i < cw; i += 3) {
          const a = (rnd() * .5 + .2) * (th - 16) * .5;
          x.moveTo(px + i, y + th * .5 - a); x.lineTo(px + i, y + th * .5 + a);
        }
        x.stroke();
      } else {
        x.fillStyle = 'rgba(230,245,255,.55)';
        x.font = `400 ${Math.round(th * .26)}px "IBM Plex Mono", monospace`;
        x.fillText(['MAP_ANIM', 'ARCHIVE', 'GFX_LOWER3', 'SAT_PASS', 'INTERVIEW', 'B-ROLL'][Math.floor(rnd() * 6)], px + 6, y + th * .55);
      }
      px += cw + 6 + rnd() * 26;
    }
  }
  const ph = w * .42;
  x.strokeStyle = RED; x.lineWidth = 2;
  x.beginPath(); x.moveTo(ph, top - 12); x.lineTo(ph, h); x.stroke();
  x.fillStyle = RED; x.fillRect(ph - 7, top - 20, 14, 10);
  return c;
}

/* ---------- misc archive surfaces ---------- */
export function newspaper({ w = 512, h = 700, headline = 'GLOBAL ORDER SHIFTS' } = {}) {
  const { c, x } = makeCanvas(w, h, '#cdc7b6');
  x.fillStyle = 'rgba(90,70,45,.10)';
  for (let i = 0; i < 260; i++) x.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  x.fillStyle = '#1a1712';
  x.font = `600 ${Math.round(w / 12)}px Inter, sans-serif`;
  const words = headline.split(' '); let y = h * .1;
  let line = '';
  for (const wd of words) {
    const test = line ? line + ' ' + wd : wd;
    if (x.measureText(test).width > w * .88) { x.fillText(line, w * .06, y); y += w / 11; line = wd; }
    else line = test;
  }
  x.fillText(line, w * .06, y); y += w / 20;
  x.fillStyle = 'rgba(26,23,18,.55)';
  x.font = `400 ${Math.round(w / 34)}px "IBM Plex Mono", monospace`;
  x.fillText('ARCHIVE CLIPPING · SOURCE VERIFIED', w * .06, y); y += w / 26;
  x.strokeStyle = 'rgba(26,23,18,.4)'; x.beginPath(); x.moveTo(w * .06, y); x.lineTo(w * .94, y); x.stroke();
  y += w / 26;
  const colW = (w * .88 - 18) / 2;
  for (let col = 0; col < 2; col++) {
    let cy = y;
    while (cy < h * .93) {
      x.fillStyle = `rgba(26,23,18,${.18 + Math.random() * .18})`;
      x.fillRect(w * .06 + col * (colW + 18), cy, colW * (.62 + Math.random() * .38), 3);
      cy += 9;
    }
  }
  return c;
}

export function docPage({ w = 512, h = 660, title = 'FIELD RESEARCH', redact = true } = {}) {
  const { c, x } = makeCanvas(w, h, '#e2ddd0');
  x.fillStyle = '#141210';
  x.font = `500 ${Math.round(w / 20)}px "IBM Plex Mono", monospace`;
  x.fillText(title, w * .09, h * .1);
  x.strokeStyle = 'rgba(20,18,16,.35)';
  x.beginPath(); x.moveTo(w * .09, h * .125); x.lineTo(w * .91, h * .125); x.stroke();
  let y = h * .18;
  while (y < h * .92) {
    const lw = (.45 + Math.random() * .5) * w * .82;
    if (redact && Math.random() < .14) { x.fillStyle = '#141210'; x.fillRect(w * .09, y - 7, lw * .6, 11); }
    else { x.fillStyle = `rgba(20,18,16,${.2 + Math.random() * .2})`; x.fillRect(w * .09, y - 4, lw, 3); }
    y += 15;
  }
  x.save();
  x.translate(w * .68, h * .8); x.rotate(-.22);
  x.strokeStyle = 'rgba(180,40,30,.55)'; x.lineWidth = 3;
  x.strokeRect(-90, -26, 180, 52);
  x.fillStyle = 'rgba(180,40,30,.6)';
  x.font = `600 ${Math.round(w / 22)}px "IBM Plex Mono", monospace`;
  x.textAlign = 'center'; x.fillText('ARCHIVE', 0, 8);
  x.restore();
  return c;
}

export function dataScreen(kind = 'bars', { w = 512, h = 320, accent = CYAN } = {}) {
  const { c, x } = makeCanvas(w, h, '#070b10');
  x.strokeStyle = 'rgba(120,170,200,.10)';
  for (let i = 0; i < w; i += 26) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
  for (let i = 0; i < h; i += 26) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); }
  x.font = `400 ${Math.round(h / 22)}px "IBM Plex Mono", monospace`;
  x.fillStyle = accent;

  if (kind === 'bars') {
    x.fillText('GDP SHARE · PPP', 14, 26);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const bh = (.15 + Math.abs(Math.sin(i * 1.7)) * .68) * (h - 70);
      const bw = (w - 40) / n - 8;
      x.fillStyle = i % 3 === 0 ? accent : accent + '55';
      x.fillRect(20 + i * ((w - 40) / n), h - 24 - bh, bw, bh);
    }
  } else if (kind === 'sat') {
    for (let i = 0; i < 22; i++) {
      const cx = Math.random() * w, cy = Math.random() * h, r = 12 + Math.random() * 60;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(140,190,215,.22)'); g.addColorStop(1, 'rgba(140,190,215,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.284); x.fill();
    }
    x.strokeStyle = accent + 'aa'; x.lineWidth = 1;
    x.strokeRect(w * .34, h * .32, w * .3, h * .34);
    x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
    x.fillStyle = accent; x.fillText('SAT-PASS 04 · 12.4 km', 14, 26);
    x.fillStyle = 'rgba(180,215,235,.6)'; x.fillText('25°02\'N 121°31\'E', 14, h - 16);
  } else if (kind === 'wave') {
    x.fillText('DIALOGUE STEM · CH 1-2', 14, 26);
    x.strokeStyle = accent + 'cc'; x.beginPath();
    for (let i = 0; i < w; i += 2) {
      const a = (Math.sin(i * .07) * .4 + Math.sin(i * .31) * .3 + Math.random() * .3) * (h * .3);
      x.moveTo(i, h / 2 - a); x.lineTo(i, h / 2 + a);
    }
    x.stroke();
  } else { // terminal
    const lines = ['> LOAD ARCHIVE/GEO-001', 'SOURCE ........ VERIFIED', 'TRANSCRIPT .... 214 PAGES', 'SAT IMAGERY ... 38 PASSES', 'MAPS .......... 12 LAYERS', '> RENDER TIMELINE', 'STATUS ........ ONLINE'];
    lines.forEach((l, i) => {
      x.fillStyle = i === 0 || i === 5 ? accent : 'rgba(180,215,235,.7)';
      x.fillText(l, 16, 40 + i * (h / 9));
    });
  }
  x.strokeStyle = 'rgba(120,170,200,.3)'; x.strokeRect(.5, .5, w - 1, h - 1);
  return c;
}

/** Case-file folder cover. */
/**
 * Is this frame worth showing? Documentaries open on black, so an auto-grabbed thumbnail is
 * very often a black rectangle — which reads as a broken image, and nobody editing a
 * spreadsheet would notice. Cheap mean-luma test, no client action required.
 * ponytail: mean luminance only — a frame that is dim but composed still fails. Threshold by eye.
 */
export function stillOk(img) {
  const s = makeCanvas(32, 18, '#000');
  s.x.drawImage(img, 0, 0, 32, 18);
  const d = s.x.getImageData(0, 0, 32, 18).data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2];
  return sum / (d.length / 4) > 18;
}

/** Loads a still for a case file, resolving to null on anything unusable. Never rejects. */
export function loadStill(url) {
  return new Promise(resolve => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';       // WebGL refuses textures from non-CORS images
    img.onload = () => {
      try { resolve(stillOk(img) ? img : null); } catch { resolve(null); }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function caseLabel(item, still = null, { w = 512, h = 700 } = {}) {
  const { c, x } = makeCanvas(w, h, '#b9a985');
  // manila fibre
  for (let i = 0; i < 1800; i++) {
    x.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '90,70,40'},${Math.random() * .05})`;
    x.fillRect(Math.random() * w, Math.random() * h, 3, 1);
  }
  x.fillStyle = 'rgba(30,24,16,.10)'; x.fillRect(0, 0, w, 12);
  x.fillStyle = '#1b1610';
  x.font = `500 ${Math.round(w / 22)}px "IBM Plex Mono", monospace`;
  x.fillText(`CASE FILE ${item.n}`, w * .09, h * .12);
  x.fillStyle = 'rgba(27,22,16,.55)';
  x.font = `400 ${Math.round(w / 30)}px "IBM Plex Mono", monospace`;
  x.fillText(item.category.toUpperCase(), w * .09, h * .165);
  x.strokeStyle = 'rgba(27,22,16,.45)'; x.lineWidth = 2;
  x.beginPath(); x.moveTo(w * .09, h * .195); x.lineTo(w * .91, h * .195); x.stroke();

  x.fillStyle = '#15110c';
  x.font = `600 ${Math.round(w / 13)}px Inter, sans-serif`;
  let y = h * .28;
  let line = '';
  for (const wd of item.title.split(' ')) {
    const test = line ? line + ' ' + wd : wd;
    if (x.measureText(test).width > w * .82) { x.fillText(line, w * .09, y); y += w / 11.5; line = wd; }
    else line = test;
  }
  x.fillText(line, w * .09, y);

  // inset: a still from the film when we have a usable one, else the mini map
  const ix = w * .09, iy = h * .45, iw = w * .82, ih = h * .41;
  if (still) {
    // cover-fit the frame into the inset, then knock it back so it reads as a print on card
    const s = Math.max(iw / still.width, ih / still.height);
    const dw = still.width * s, dh = still.height * s;
    x.save();
    x.beginPath(); x.rect(ix, iy, iw, ih); x.clip();
    x.drawImage(still, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
    x.fillStyle = 'rgba(58,44,26,.16)'; x.fillRect(ix, iy, iw, ih);
    x.restore();
  } else {
    const mini = worldMap({ w: 420, h: 210, marks: item.marks, arcs: item.arcs, step: 8 });
    x.globalAlpha = .92;
    x.drawImage(mini, ix, iy, iw, h * .82 * .5);
    x.globalAlpha = 1;
  }
  x.strokeStyle = 'rgba(27,22,16,.5)'; x.lineWidth = 1;
  x.strokeRect(ix, iy, iw, ih);

  // barcode
  let bx = w * .09;
  while (bx < w * .62) { const bw = 1 + Math.random() * 4; x.fillStyle = '#15110c'; x.fillRect(bx, h * .9, bw, h * .045); bx += bw + 2 + Math.random() * 3; }
  x.fillStyle = 'rgba(27,22,16,.6)';
  x.font = `400 ${Math.round(w / 34)}px "IBM Plex Mono", monospace`;
  x.textAlign = 'right';
  x.fillText('ARCHIVE // W', w * .91, h * .935);
  return c;
}

export function plate(text, sub = '', { w = 512, h = 128 } = {}) {
  const { c, x } = makeCanvas(w, h, '#0d1117');
  x.strokeStyle = 'rgba(150,190,215,.35)'; x.strokeRect(4, 4, w - 8, h - 8);
  x.textAlign = 'center';
  x.fillStyle = '#e8eef4';
  x.font = `500 ${Math.round(h / 3)}px Inter, sans-serif`;
  x.fillText(text, w / 2, h * (sub ? .46 : .6));
  if (sub) {
    x.fillStyle = CYAN;
    x.font = `400 ${Math.round(h / 6.5)}px "IBM Plex Mono", monospace`;
    x.fillText(sub, w / 2, h * .74);
  }
  return c;
}

export function dustSprite() {
  const { c, x } = makeCanvas(64, 64, 'rgba(0,0,0,0)');
  x.clearRect(0, 0, 64, 64);
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,246,230,1)');
  g.addColorStop(.35, 'rgba(255,240,215,.35)');
  g.addColorStop(1, 'rgba(255,240,215,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return c;
}

export function scanlines({ w = 8, h = 256 } = {}) {
  const { c, x } = makeCanvas(w, h, 'rgba(0,0,0,0)');
  x.clearRect(0, 0, w, h);
  for (let y = 0; y < h; y += 4) { x.fillStyle = 'rgba(120,200,235,.055)'; x.fillRect(0, y, w, 2); }
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(120,200,235,0)'); g.addColorStop(.5, 'rgba(120,200,235,.14)'); g.addColorStop(1, 'rgba(120,200,235,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  return c;
}
