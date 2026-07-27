// Regenerates the FALLBACK array in data.js from projects.xlsx.
// Run manually with `npm run build:data`, or automatically by
// .github/workflows/update-data.yml whenever projects.xlsx changes.
import { readFileSync, writeFileSync } from 'node:fs';
import xlsx from 'xlsx';

const HEADERS = [
  'Title', 'Category', 'Drive Link', 'Description', 'Countries',
  'Editing Breakdown', 'Visual Elements', 'Editing Techniques', 'Cover Image'
];

const bullets = s => String(s || '').split(/\r?\n|;/).map(v => v.trim()).filter(Boolean);
const driveId = s => (String(s).match(/[-\w]{25,}/) || [''])[0];

function stillUrl(cell, videoId) {
  const raw = String(cell || '').trim();
  if (raw && !/drive\.google\.com|^[-\w]{25,}$/.test(raw)) return raw;
  const id = driveId(raw) || videoId;
  return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w1000` : '';
}

function rowToCase(row, n) {
  const get = h => String(row[h] ?? '').trim();
  const title = get('Title');
  const drive = driveId(get('Drive Link'));
  const marks = bullets(get('Countries').replace(/,/g, ';')).map(m => m.toUpperCase()).slice(0, 8);
  return {
    n: String(n).padStart(3, '0'),
    title,
    category: get('Category') || 'Documentary',
    drive,
    still: stillUrl(get('Cover Image'), drive),
    desc: get('Description'),
    breakdown: bullets(get('Editing Breakdown')),
    visuals: bullets(get('Visual Elements')),
    tech: bullets(get('Editing Techniques')),
    marks,
    arcs: marks.slice(1).map((m, j) => [marks[j], m]),
    mapCaption: marks.length ? `${title.toUpperCase()} — REGIONS COVERED` : title.toUpperCase(),
    tlCaption: `SEQUENCE — ${title.toUpperCase()}`
  };
}

const wb = xlsx.readFile(new URL('../projects.xlsx', import.meta.url));
const sheet = wb.Sheets[wb.SheetNames[0]];
const rows = xlsx.utils.sheet_to_json(sheet, { defval: '' });

const head = Object.keys(rows[0] || {});
const missing = HEADERS.filter(h => !head.includes(h));
if (missing.length) throw new Error(`projects.xlsx is missing column(s): ${missing.join(', ')}`);

const cases = rows
  .filter(r => String(r.Title).trim() && String(r['Drive Link']).trim())
  .map((r, i) => rowToCase(r, i + 1));

if (!cases.length) throw new Error('projects.xlsx has no row with both a Title and a Drive Link');

const block = 'export const FALLBACK = ' + JSON.stringify(cases, null, 2) + ';';

const dataJs = readFileSync(new URL('../data.js', import.meta.url), 'utf8');
const START = '/* AUTO-GENERATED:FALLBACK START — edit projects.xlsx, not this block */';
const END = '/* AUTO-GENERATED:FALLBACK END */';
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pattern = new RegExp(`${escapeRe(START)}[\\s\\S]*?${escapeRe(END)}`);
if (!pattern.test(dataJs)) throw new Error(`data.js is missing the ${START} / ${END} markers`);

writeFileSync(new URL('../data.js', import.meta.url), dataJs.replace(pattern, `${START}\n${block}\n${END}`));
console.log(`data.js updated — ${cases.length} project(s) from projects.xlsx`);
