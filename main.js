import { loadCases, driveView } from './data.js';

// Top-level await: nothing can render until we know how many projects there are. loadCases
// always resolves (it falls back to the built-in list), so this cannot strand the loader.
const CASES = await loadCases();

const $ = s => document.querySelector(s);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const loader = $('#loader');
const setLoad = (pct, msg) => {
  loader.querySelector('.bar i').style.width = pct + '%';
  if (msg) loader.querySelector('.loader-status').textContent = msg;
};
const hideLoader = () => { loader.classList.add('done'); setTimeout(() => loader.remove(), 900); };

/* ---------------- case list + modal (works with or without 3D) ---------------- */
const modal = $('#modal');
let openCase = null, closeCase = null;

$('#caselist').innerHTML = CASES.map((c, i) => `
  <li><button type="button" data-i="${i}">
    <span class="n">CASE FILE ${c.n}</span>
    <span class="t">${c.title}</span>
    <span class="c">${c.category}</span>
    <span class="go mono">▶ WATCH</span>
  </button></li>`).join('');
$('#caselist').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) openCase(+b.dataset.i);
});

function fillModal(i) {
  const c = CASES[i];
  $('#m-case').textContent = `CASE FILE ${c.n}`;
  $('#m-title').textContent = c.title;
  $('#m-cat').textContent = c.category;
  $('#m-desc').textContent = c.desc;
  // sheet rows often fill only some of these — an empty heading with no list looks broken
  const list = (id, arr) => {
    $(id).innerHTML = (arr || []).map(v => `<li>${v}</li>`).join('');
    $(id).parentElement.hidden = !(arr || []).length;
  };
  list('#m-breakdown', c.breakdown);
  list('#m-visuals', c.visuals);
  list('#m-tech', c.tech);
  $('#m-frame').href = driveView(c.drive);
  const res = $('#m-research');
  res.innerHTML = '';
  import('./textures.js').then(({ worldMap, timelinePanel }) => {
    [[worldMap({ w: 900, h: 450, marks: c.marks, arcs: c.arcs, label: c.mapCaption }), c.mapCaption],
     [timelinePanel({ w: 900, h: 450, label: c.tlCaption, tracks: 6, seed: i * 5 + 3 }), c.tlCaption]]
      .forEach(([cv, cap]) => {
        const f = document.createElement('figure');
        cv.setAttribute('role', 'img');
        cv.setAttribute('aria-label', cap);
        f.append(cv, Object.assign(document.createElement('figcaption'), { textContent: cap }));
        res.append(f);
      });
  });
}

function showModal(i) {
  fillModal(i);
  // replaceState, not a hash assignment: no history spam, and it cannot re-fire hashchange
  history.replaceState(null, '', `#case-${CASES[i].n}`);
  modal.hidden = false;
  requestAnimationFrame(() => modal.classList.add('in'));
  document.body.classList.add('locked');
  $('#m-close').focus();
}
function hideModal() {
  if (hashCase() >= 0) history.replaceState(null, '', location.pathname + location.search);
  modal.classList.remove('in');
  document.body.classList.remove('locked');
  setTimeout(() => { modal.hidden = true; $('#m-frame').href = ''; $('#m-research').innerHTML = ''; }, 500);
}
$('#m-close').addEventListener('click', () => closeCase());
modal.querySelector('.modal-bg').addEventListener('click', () => closeCase());
addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeCase(); });

/* ---------------- room tone ----------------
   Synthesised, not a file: filtered noise plus two low sines, so there is no audio asset to
   ship and nothing to buffer. Off until asked — audio that starts on its own is hostile, and
   browsers block it anyway. The click is the gesture that lets the context start. */
function initSound() {
  const btn = $('#sound');
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { btn.remove(); return; }        // no Web Audio: offer nothing rather than a dead button
  let ctx = null, master = null, on = false;

  const build = () => {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // pink-ish noise: white through a one-pole, then rolled off hard — reads as a big quiet room
    const secs = 3, buf = ctx.createBuffer(1, ctx.sampleRate * secs, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      last = (last + (Math.random() * 2 - 1) * .06) * .98;
      d[i] = last;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf; noise.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 340; lp.Q.value = .6;
    const noiseGain = ctx.createGain(); noiseGain.gain.value = .9;
    noise.connect(lp).connect(noiseGain).connect(master);
    noise.start();

    // two detuned lows for the hum of a room full of machines
    for (const [hz, level] of [[55, .05], [82.5, .025]]) {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = hz; g.gain.value = level;
      // slow wobble so it never sounds like a held test tone
      const lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
      lfo.type = 'sine'; lfo.frequency.value = .05 + Math.random() * .05;
      lfoGain.gain.value = level * .5;
      lfo.connect(lfoGain).connect(g.gain);
      osc.connect(g).connect(master);
      osc.start(); lfo.start();
    }
  };

  const fade = to => {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(to, ctx.currentTime + (to ? 2 : .6));
  };

  const set = next => {
    on = next;
    if (on && !ctx) build();
    ctx.resume();
    fade(on ? .5 : 0);
    btn.querySelector('i').textContent = on ? '●' : '○';
    btn.setAttribute('aria-pressed', String(on));
    try { localStorage.setItem('roomtone', on ? '1' : '0'); } catch {}
  };

  btn.addEventListener('click', () => set(!on));
  // a returning visitor who had it on gets it back, but still only after they touch the page
  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    try { if (localStorage.getItem('roomtone') === '1') set(true); } catch {}
  };
  addEventListener('pointerdown', restore, { once: true });
  addEventListener('keydown', restore, { once: true });
  // no point running a room tone into a tab nobody is looking at
  addEventListener('visibilitychange', () => { if (ctx && on) document.hidden ? fade(0) : fade(.5); });
}
initSound();

/* ---------------- deep links ----------------
   #case-002 opens that project directly, so a single film can be sent to a client. */
const hashCase = () => CASES.findIndex(c => location.hash === `#case-${c.n}`);
function applyHash() {
  const i = hashCase();
  if (i >= 0) openCase(i); else if (!modal.hidden) closeCase();
}
addEventListener('hashchange', applyHash);

/* ---------------- contact address ----------------
   mailto: silently does nothing in a browser with no mail client registered, so the click
   copies the address as well. Needs a secure context (https / localhost) for the clipboard. */
const mail = $('.mailto');
mail.addEventListener('click', () => {
  navigator.clipboard?.writeText(mail.textContent.trim()).then(() => {
    mail.dataset.copied = '1';
    setTimeout(() => delete mail.dataset.copied, 2000);
  }, () => {});
});

/* ---------------- reveal panels ----------------
   Opacity is tied to each section's own scroll ratio (r), so copy is gone
   before its sticky pin releases and slides under the top bar. */
const scenes = [...document.querySelectorAll('.scene')].map(s => ({ s, p: s.querySelector('.panel') }));
function fadePanels() {
  for (const [i, { s, p }] of scenes.entries()) {
    if (!p) continue;
    let r = (scrollY - s.offsetTop) / Math.max(1, s.offsetHeight - innerHeight);
    if (i === scenes.length - 1) r = Math.min(r, .7);   // last panel stays up at the end
    const v = r < -.35 ? 0 : r < -.1 ? (r + .35) / .25 : r < .78 ? 1 : Math.max(0, 1 - (r - .78) / .18);
    p.style.opacity = v;
    p.style.transform = `translateY(${(1 - v) * 26}px)`;
  }
}

/* ---------------- 3D or fallback ---------------- */
const canRender = (() => {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
})();

if (!canRender) {
  document.body.classList.add('fallback');
  openCase = showModal; closeCase = hideModal;
  applyHash();
  import('./textures.js').then(({ worldMap, timelinePanel }) => {
    const put = (sel, cv, label) => {
      cv.className = 'fb-art'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', label);
      document.querySelector(sel)?.append(cv);
    };
    put('[data-scene="hero"] .panel', worldMap({ w: 900, h: 450, marks: ['US', 'CN', 'RU', 'IN', 'BR', 'ZA'], arcs: [['US', 'CN'], ['CN', 'RU'], ['BR', 'ZA'], ['IN', 'CN']], label: 'GLOBAL SITUATION BOARD' }), 'World situation board');
    put('[data-scene="about"] .panel', timelinePanel({ w: 900, h: 450, label: 'WORKSTATION · MASTER TIMELINE', tracks: 7 }), 'Editing timeline');
  });
  hideLoader();
} else {
  start();
}

async function start() {
  setLoad(12, 'LOADING ARCHIVE GEOMETRY…');
  const THREE = await import('three');
  const [{ buildArchive, KEYS, CASE_VIEW }] = await Promise.all([
    import('./scene.js'),
    document.fonts?.ready ?? Promise.resolve()
  ]);
  setLoad(48, 'BUILDING ENVIRONMENT…');

  const quality = navigator.hardwareConcurrency <= 4 || innerWidth < 1100 ? 'low' : 'high';
  const renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: quality === 'high', powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, quality === 'high' ? 1.75 : 1));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = quality === 'high';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04060a);
  scene.fog = new THREE.FogExp2(0x04060a, 0.026);
  // The corridor is framed for landscape; portrait needs a wider lens or you see a slice of wall.
  // ponytail: single portrait/landscape value, not a true constant-horizontal-FOV solve — tune 66 by eye on a phone.
  const fovFor = () => (innerWidth < innerHeight ? 66 : 48);
  const camera = new THREE.PerspectiveCamera(fovFor(), innerWidth / innerHeight, 0.1, 120);

  const archive = buildArchive(scene, CASES, { quality });
  setLoad(76, 'CALIBRATING CAMERA PATH…');

  // bloom only where there is headroom
  let composer = null;
  if (quality === 'high' && !REDUCED) {
    const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'),
      import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js'),
      import('three/addons/postprocessing/OutputPass.js')
    ]);
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.26, 0.75, 0.85));
    composer.addPass(new OutputPass());
    composer.setSize(innerWidth, innerHeight);
  }
  setLoad(94, 'ACCESS GRANTED');

  /* --- scroll-driven camera (damped scrub) --- */
  const scrollPos = new THREE.Vector3(), scrollLook = new THREE.Vector3();
  const look = new THREE.Vector3();
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const smooth = t => t * t * (3 - 2 * t);
  let target = 0, current = 0;

  const scrollProgress = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    return max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  };
  const poseAt = (p, outPos, outLook) => {
    let i = 0;
    while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
    const [p0, c0, l0] = KEYS[i], [p1, c1, l1] = KEYS[i + 1];
    const t = smooth(Math.min(1, Math.max(0, (p - p0) / (p1 - p0))));
    outPos.set(...c0).lerp(a.set(...c1), t);
    outLook.set(...l0).lerp(b.set(...l1), t);
  };

  /* --- pointer / raycasting --- */
  const ray = new THREE.Raycaster();
  const ptr = new THREE.Vector2(-2, -2);
  let hovered = null;
  const setPtr = e => ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  addEventListener('pointermove', setPtr);
  // raycast on the click itself — touch never produces the hover state a mouse does
  renderer.domElement.addEventListener('click', e => {
    setPtr(e);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(archive.caseMeshes, false)[0];
    if (hit) openCase(hit.object.userData.index);
  });

  /* --- cinematic focus transition --- */
  // wall-clock driven so the transition takes ~900ms even on a slow frame rate
  const FOCUS_MS = 900;
  const focus = { active: false, t: 0, start: 0, from: null, toPos: new THREE.Vector3(), toLook: new THREE.Vector3(), dir: 1, index: -1 };
  const easeExpo = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

  openCase = i => {
    if (focus.active && focus.dir === 1) return;
    const v = CASE_VIEW(i, CASES.length);
    focus.from = { pos: camera.position.clone(), look: look.clone() };
    focus.toPos.set(...v.pos); focus.toLook.set(...v.look);
    focus.active = true; focus.t = 0; focus.start = performance.now(); focus.dir = 1; focus.index = i;
    if (REDUCED) { focus.start -= FOCUS_MS; showModal(i); }
  };
  closeCase = () => {
    hideModal();
    if (!focus.active) return;
    focus.from = { pos: camera.position.clone(), look: look.clone() };
    focus.t = 0; focus.start = performance.now(); focus.dir = -1;
  };

  /* --- loop --- */
  let last = performance.now(), first = true;
  const clock = { t: 0 };
  renderer.setAnimationLoop(now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    clock.t += dt;

    fadePanels();
    target = scrollProgress();
    current += (target - current) * Math.min(1, dt * (REDUCED ? 60 : 3.4));
    poseAt(current, scrollPos, scrollLook);

    if (focus.active) {
      focus.t = Math.min(1, (now - focus.start) / FOCUS_MS);
      const e = easeExpo(focus.t);
      const toPos = focus.dir === 1 ? focus.toPos : scrollPos;
      const toLook = focus.dir === 1 ? focus.toLook : scrollLook;
      camera.position.lerpVectors(focus.from.pos, toPos, e);
      look.lerpVectors(focus.from.look, toLook, e);
      if (focus.t >= 1) {
        if (focus.dir === 1) { if (modal.hidden) showModal(focus.index); }
        else { focus.active = false; focus.index = -1; }
      }
    } else {
      camera.position.copy(scrollPos);
      look.copy(scrollLook);
      // subtle handheld float — documentary, not game
      if (!REDUCED) {
        camera.position.x += Math.sin(clock.t * .45) * .035;
        camera.position.y += Math.sin(clock.t * .63 + 1.2) * .022;
      }
    }
    camera.lookAt(look);

    // hover state on case files
    if (!focus.active && !document.body.classList.contains('locked')) {
      ray.setFromCamera(ptr, camera);
      const hit = ray.intersectObjects(archive.caseMeshes, false)[0];
      const next = hit ? hit.object : null;
      if (next !== hovered) {
        if (hovered) hovered.material.emissiveIntensity = 0;
        hovered = next;
        document.body.style.cursor = hovered ? 'pointer' : '';
      }
    } else if (hovered) { hovered.material.emissiveIntensity = 0; hovered = null; document.body.style.cursor = ''; }

    archive.caseMeshes.forEach(m => {
      const g = m.userData.group;
      const on = m === hovered;
      g.position.y += ((on ? g.userData.baseY + .07 : g.userData.baseY) - g.position.y) * Math.min(1, dt * 9);
      m.material.emissiveIntensity += ((on ? .55 : 0) - m.material.emissiveIntensity) * Math.min(1, dt * 9);
    });

    archive.update(clock.t, dt);
    composer ? composer.render() : renderer.render(scene, camera);

    if (first) { first = false; setLoad(100); hideLoader(); applyHash(); }
  });

  // fires on every mobile URL-bar show/hide too, so it must stay cheap and never reload
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = fovFor();
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    composer?.setSize(innerWidth, innerHeight);
  });
  addEventListener('pagehide', () => { archive.dispose(); renderer.dispose(); });
}
