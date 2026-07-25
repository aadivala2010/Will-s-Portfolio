/* Self-check for the sheet → projects path: node test-data.mjs
   This is the code that eats whatever the client types into a spreadsheet, so it is the one
   piece worth a test. Loaded via a data: URL because data.js is a browser module in a repo
   with no package.json — nothing here needs installing. */
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('./data.js', import.meta.url), 'utf8');
const { parseCSV, casesFromRows, stillUrl, FALLBACK } =
  await import('data:text/javascript,' + encodeURIComponent(src));

/* --- stillUrl: whatever the client pastes into the cover column --- */
const VID = '1cw54wt97YvFwSL2WFehiDBD2R6hZ7hhl', IMG = '1AtUFj40n8g2fb3jDHY0Qyu7N5i2WfONs';
assert.match(stillUrl('', VID), new RegExp(`thumbnail\\?id=${VID}`), 'blank falls back to the video frame');
assert.match(stillUrl(`https://drive.google.com/file/d/${IMG}/view`, VID), new RegExp(`id=${IMG}`),
  'a Drive image link wins over the video frame');
assert.equal(stillUrl('https://example.com/still.jpg', VID), 'https://example.com/still.jpg',
  'a plain image URL passes straight through');
assert.equal(stillUrl('', ''), '', 'nothing to work with means no still, not a broken URL');

/* --- parseCSV: the awkward cells a real person produces --- */
const rows = parseCSV(
  'Title,Description\n' +
  '"China, Taiwan","He said ""no deal"", then left.\nSecond line."\n' +
  'Plain,Simple\n' +
  '\n'                                    // trailing blank line
);
assert.deepEqual(rows[1], ['China, Taiwan', 'He said "no deal", then left.\nSecond line.']);
assert.equal(rows.length, 3, 'blank lines are dropped, header kept');

/* --- casesFromRows: headers in any casing, links pasted whole, bullets either separator --- */
const cases = casesFromRows(parseCSV([
  'Title,Category,Drive Link,Description,Countries,Editing breakdown,Visual elements',
  '"Suez: Chokepoint",Documentary,https://drive.google.com/file/d/1cw54wt97YvFwSL2WFehiDBD2R6hZ7hhl/view?usp=sharing,"A film.","eg, us","Cold open;Chaptered","Maps\nCharts"',
  'No link,Documentary,,"Should be dropped",,,',
  ',Documentary,https://drive.google.com/file/d/18x47pk50m48Famhw99_vlSQNn6FLze8L/view,No title row,,,',
  'Second Film,Explainer,18x47pk50m48Famhw99_vlSQNn6FLze8L,"Bare id works too",CN,,'
].join('\n')));

assert.equal(cases.length, 2, 'rows without a title or a link are dropped');
assert.equal(cases[0].drive, '1cw54wt97YvFwSL2WFehiDBD2R6hZ7hhl', 'id pulled out of a share link');
assert.equal(cases[1].drive, '18x47pk50m48Famhw99_vlSQNn6FLze8L', 'a bare id passes through');
assert.deepEqual(cases.map(c => c.n), ['001', '002'], 'numbering closes the gaps');
assert.deepEqual(cases[0].breakdown, ['Cold open', 'Chaptered'], 'semicolons split bullets');
assert.deepEqual(cases[0].visuals, ['Maps', 'Charts'], 'newlines split bullets too');
assert.deepEqual(cases[0].marks, ['EG', 'US'], 'countries upper-cased');
assert.deepEqual(cases[0].arcs, [['EG', 'US']], 'arcs chain the countries in order');
assert.deepEqual(cases[1].tech, [], 'an empty column is an empty list, not undefined');

/* --- the shapes the site relies on are the same either way --- */
for (const c of [...cases, ...FALLBACK])
  for (const k of ['n', 'title', 'category', 'drive', 'still', 'desc', 'breakdown', 'visuals', 'tech', 'marks', 'arcs'])
    assert.ok(c[k] !== undefined, `${c.title} is missing ${k}`);

/* --- a broken sheet must throw, so loadCases can fall back --- */
assert.throws(() => casesFromRows(parseCSV('Name,Notes\nA,B')), /Title and a Drive link/);
assert.throws(() => casesFromRows(parseCSV('Title,Drive link')), /no rows/);
assert.throws(() => casesFromRows(parseCSV('Title,Drive link\nA film,')), /no row had/);
assert.throws(() => casesFromRows(parseCSV('Title,Drive link\n,')), /no rows/, 'all-blank row is not a row');

console.log('data.js: all checks pass');
