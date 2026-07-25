/* Project data.
 *
 * Two sources, in order:
 *   1. A Google Sheet the client edits (SHEET_CSV below). See CLIENT-GUIDE.md.
 *   2. FALLBACK — the projects baked into this file.
 *
 * The fallback is what makes the sheet safe to hand over: if it is unpublished, deleted,
 * emptied, renamed, or just slow, the site still shows real work instead of an empty page.
 */

/* Paste the published-CSV link here. Empty string = ignore the sheet, use FALLBACK only.
   Google Sheets → File → Share → Publish to web → this sheet → Comma-separated values. */
export const SHEET_CSV = '';

const FETCH_TIMEOUT_MS = 5000;   // a hanging sheet must never hold the site hostage

export const FALLBACK = [
  {
    n: '001',
    title: 'China vs Taiwan: Geopolitics',
    category: 'Geopolitical Documentary',
    drive: '1cw54wt97YvFwSL2WFehiDBD2R6hZ7hhl',
    still: 'https://drive.google.com/thumbnail?id=1cw54wt97YvFwSL2WFehiDBD2R6hZ7hhl&sz=w1000',
    desc: 'An analysis of China–Taiwan relations, cross-strait tensions, and the geopolitical importance of Taiwan.',
    breakdown: [
      'Cold open built on archival news beats',
      'Chaptered structure: history → strait → semiconductors → scenarios',
      'Map animations timed to narration stress points',
      'Documentary pacing — long holds on evidence, hard cuts on escalation',
      'Sound design: low drones under tension, silence before key claims'
    ],
    visuals: [
      'Cross-strait theatre maps',
      'Naval and air incursion overlays',
      'Semiconductor supply-chain graphics',
      'Timeline of cross-strait events',
      'Archival broadcast and treaty documents'
    ],
    tech: ['Motion graphics', 'Map animations', 'Information visualization', 'Documentary pacing', 'Sound design'],
    marks: ['CN', 'TW', 'JP', 'US'],
    arcs: [['CN', 'TW'], ['US', 'TW'], ['JP', 'TW']],
    mapCaption: 'CROSS-STRAIT THEATRE — INCURSION TRACKS',
    tlCaption: 'SEQUENCE — CH.03 "THE STRAIT" — 6 TRACKS'
  },
  {
    n: '002',
    title: 'China vs US: Geopolitics',
    category: 'International Relations Documentary',
    drive: '18x47pk50m48Famhw99_vlSQNn6FLze8L',
    still: 'https://drive.google.com/thumbnail?id=18x47pk50m48Famhw99_vlSQNn6FLze8L&sz=w1000',
    desc: 'An exploration of strategic competition between China and the United States, covering global influence, economics, and international relations.',
    breakdown: [
      'Two-column narrative — each power argued on its own terms',
      'Economic data animated as it is spoken, never before',
      'News-style lower thirds for sourcing and dates',
      'Cinematic transitions between theatres of competition',
      'Act structure closing on open questions, not verdicts'
    ],
    visuals: [
      'US and China territorial maps',
      'Trade, GDP and defence-spend graphics',
      'Timeline of events since 1979',
      'News-style broadcast visuals',
      'Global influence and basing overlays'
    ],
    tech: ['Data visualization', 'Animated graphics', 'Cinematic transitions', 'Documentary storytelling'],
    marks: ['US', 'CN', 'RU', 'EU'],
    arcs: [['US', 'CN'], ['US', 'EU'], ['CN', 'RU']],
    mapCaption: 'GLOBAL INFLUENCE — STRATEGIC COMPETITION',
    tlCaption: 'SEQUENCE — ACT II "ECONOMIC FRONT" — 7 TRACKS'
  },
  {
    n: '003',
    title: 'BRICS: An Introduction',
    category: 'Global Economics Documentary',
    drive: '1AtUFj40n8g2fb3jDHY0Qyu7N5i2WfONs',
    still: 'https://drive.google.com/thumbnail?id=1AtUFj40n8g2fb3jDHY0Qyu7N5i2WfONs&sz=w1000',
    desc: 'An introduction to BRICS, emerging economies, and changing global power structures.',
    breakdown: [
      'Explainer spine — one idea per chapter, no backtracking',
      'Country profiles built as repeatable graphic modules',
      'World map reveal of member and applicant states',
      'Clean information design over stock-heavy b-roll',
      'Educational pacing with breathing room after each figure'
    ],
    visuals: [
      'World map highlighting BRICS nations',
      'Economic charts — GDP, population, reserves',
      'Country profile cards',
      'Global connection lines between members',
      'Currency and trade-settlement graphics'
    ],
    tech: ['Motion graphics', 'Educational storytelling', 'Clean information design'],
    marks: ['BR', 'RU', 'IN', 'CN', 'ZA'],
    arcs: [['BR', 'ZA'], ['ZA', 'IN'], ['IN', 'CN'], ['CN', 'RU'], ['RU', 'BR']],
    mapCaption: 'BRICS MEMBER STATES — TRADE CORRIDORS',
    tlCaption: 'SEQUENCE — "MEMBER PROFILES" — 5 TRACKS'
  }
];

export const driveView = id => `https://drive.google.com/file/d/${id}/view`;

/* ---------------- sheet → cases ---------------- */

/** RFC4180-ish: quoted fields may hold commas and newlines, "" is a literal quote. */
export function parseCSV(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  const t = String(text).replace(/\r\n?/g, '\n');
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (quoted) {
      if (ch === '"') { if (t[i + 1] === '"') { field += '"'; i++; } else quoted = false; }
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim()));
}

/** A whole Drive share link, or a bare id — both give the id. */
const driveId = s => (String(s).match(/[-\w]{25,}/) || [''])[0];

/**
 * Cover still. A Drive link (to the video, or to an image the client picked) becomes Drive's
 * thumbnail endpoint; any other URL is used as-is. Falls back to a frame grabbed from the video,
 * which is often black — see stillOk() in textures.js, which throws those out.
 */
export function stillUrl(cell, videoId) {
  const raw = String(cell || '').trim();
  if (raw && !/drive\.google\.com|^[-\w]{25,}$/.test(raw)) return raw;      // any plain image URL
  const id = driveId(raw) || videoId;
  return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w1000` : '';
}

/** One cell holding several bullets: newlines or semicolons both work. */
const bullets = s => String(s || '').split(/\n|;/).map(v => v.trim()).filter(Boolean);

/** Header cells → lookup keys, so "Drive link" and "drive_link" both land. */
const key = s => String(s).toLowerCase().replace(/[^a-z]/g, '');

const COLUMNS = {
  title: ['title', 'project', 'name'],
  category: ['category', 'type'],
  drive: ['drivelink', 'drive', 'video', 'videolink', 'link'],
  desc: ['description', 'desc', 'summary'],
  countries: ['countries', 'country', 'regions'],
  still: ['coverimage', 'thumbnail', 'thumb', 'still', 'image', 'poster', 'frame'],
  breakdown: ['editingbreakdown', 'breakdown'],
  visuals: ['visualelements', 'visuals'],
  tech: ['editingtechniques', 'techniques', 'tech']
};

/** get(column) → raw cell text. Shape matches what the rest of the site expects. */
export function rowToCase(get) {
  const marks = bullets(get('countries').replace(/,/g, ';')).map(m => m.toUpperCase()).slice(0, 8);
  const title = get('title').trim();
  const drive = driveId(get('drive'));
  return {
    n: '000',                                   // renumbered once empty rows are dropped
    title,
    category: get('category').trim() || 'Documentary',
    drive,
    still: stillUrl(get('still'), drive),
    desc: get('desc').trim(),
    breakdown: bullets(get('breakdown')),
    visuals: bullets(get('visuals')),
    tech: bullets(get('tech')),
    marks,
    // chain the countries in the order given — enough to draw a sensible route
    arcs: marks.slice(1).map((m, j) => [marks[j], m]),
    mapCaption: marks.length ? `${title.toUpperCase()} — REGIONS COVERED` : title.toUpperCase(),
    tlCaption: `SEQUENCE — ${title.toUpperCase()}`
  };
}

/** Rows → cases, dropping anything without both a name and a playable video. */
export function casesFromRows(rows) {
  if (rows.length < 2) throw new Error('sheet has no rows under the header');
  const head = rows[0].map(key);
  const cols = Object.fromEntries(Object.keys(COLUMNS).map(name => {
    const hit = COLUMNS[name].map(k => head.indexOf(k)).find(j => j >= 0);
    return [name, hit === undefined ? -1 : hit];
  }));
  if (cols.title < 0 || cols.drive < 0) throw new Error('sheet needs a Title and a Drive link column');

  const cases = rows.slice(1)
    .map(r => rowToCase(name => (cols[name] >= 0 ? r[cols[name]] || '' : '')))
    .filter(c => c.title && c.drive)
    .map((c, i) => ({ ...c, n: String(i + 1).padStart(3, '0') }));

  if (!cases.length) throw new Error('no row had both a title and a Drive link');
  return cases;
}

/**
 * Projects for the site: the sheet when it is reachable and usable, otherwise FALLBACK.
 * Never rejects and never resolves empty, so callers can treat the result as always valid.
 */
export async function loadCases() {
  if (!SHEET_CSV) return FALLBACK;
  try {
    const res = await fetch(SHEET_CSV, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!res.ok) throw new Error(`sheet responded ${res.status}`);
    return casesFromRows(parseCSV(await res.text()));
  } catch (err) {
    console.warn('[archive] using built-in projects —', err.message);
    return FALLBACK;
  }
}
