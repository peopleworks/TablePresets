// Run with: node --test tests/presets.test.js
// Invented data only.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../presets.js');

const csv = (lines) => lines.join('\r\n');

test('parse: tab paste from Excel, quoted cell with tab and line break, trailing newline', () => {
  const text = 'Code\tNote\r\n007\t"two\tparts"\r\n010\t"line one\nline two"\r\n';
  const t = P.parseTable(text);
  assert.equal(t.delimiter, '\t');
  assert.deepEqual(t.columns, ['Code', 'Note']);
  assert.equal(t.rows.length, 2);
  assert.deepEqual(t.rows[0], ['007', 'two\tparts']);
  assert.equal(t.rows[1][1], 'line one\nline two');
});

test('parse: CSV with quotes, doubled quotes, BOM, semicolon detection', () => {
  const t = P.parseTable('﻿A,B\r\n"x, y","say ""hi"""\r\n');
  assert.deepEqual(t.rows[0], ['x, y', 'say "hi"']);
  assert.equal(P.parseTable('A;B;C\n1;2;3').delimiter, ';');
});

test('parse: ragged rows are padded and counted; blank and repeated headers get names', () => {
  const t = P.parseTable('A,,A\n1\n1,2,3,4');
  assert.deepEqual(t.columns, ['A', 'Column 2', 'A (2)', 'Column 4']);
  assert.deepEqual(t.rows[0], ['1', '', '', '']);
  assert.equal(t.ragged, 1); // the short row was padded; the long one set the width
});

test('values are never converted: leading zeros survive into the output', () => {
  const t = P.parseTable(csv(['Zip,Amount', '00501,10', '54321,20', '00501,30']));
  const r = P.counts(t, 'Zip');
  assert.deepEqual(r.rows[0], ['00501', '2', '66.7%']);
  const prof = P.profile(t);
  assert.equal(prof.rows[0][1], 'code (digits, leading zeros)');
  assert.equal(prof.rows[0][7], '2');
});

test('profile: number min and max compare numerically, dates by calendar', () => {
  const t = P.parseTable(csv(['N,D', '9,01/15/2026', '10,12/01/2025', '1,03/02/2026']));
  const p = P.profile(t);
  assert.equal(p.rows[0][8], '1');
  assert.equal(p.rows[0][9], '10');
  assert.equal(p.rows[1][1], 'date');
  assert.equal(p.rows[1][8], '2025-12-01');
  assert.equal(p.rows[1][9], '2026-03-02');
});

test('dates: Oracle DD-MON-YY with the RR rule', () => {
  const f = P.detectDateFormat(['09-DEC-26', '01-JAN-99', '']);
  assert.equal(f.format, 'DD-MON-YY');
  assert.equal(P.parseDateAs('09-DEC-26', f.format).y, 2026);
  assert.equal(P.parseDateAs('01-JAN-99', f.format).y, 1999);
});

test('dates: day/month order is decided by the data, or flagged as ambiguous', () => {
  assert.equal(P.detectDateFormat(['13/02/2026', '01/03/2026']).format, 'D/M/Y');
  assert.equal(P.detectDateFormat(['02/13/2026', '01/03/2026']).format, 'M/D/Y');
  const amb = P.detectDateFormat(['01/03/2026', '02/04/2026']);
  assert.equal(amb.ambiguous, true);
  assert.equal(P.detectDateFormat(['13/02/2026', '02/13/2026']).format, 'MIXED');
  assert.equal(P.parseDateAs('02/30/2026', 'M/D/Y'), null);
});

test('dates preset: invalid rows and months', () => {
  const t = P.parseTable(csv(['When', '2026-01-05', '2026-01-20', '2026-02-30', '', 'soon']));
  const r = P.dates(t, 'When');
  const get = (k) => r.rows.find((x) => x[0] === k)[1];
  assert.equal(get('Format read as'), 'ISO');
  assert.match(get('Not a valid date'), /^2 \(rows 4, 6\)$/);
  assert.equal(get('Month 2026-01'), '2');
});

test('blanks: spaces count as blank; sorted by most blanks', () => {
  const t = P.parseTable(csv(['A,B', '1,', '2,  ', ',x']));
  const r = P.blanks(t);
  assert.deepEqual(r.rows[0].slice(0, 2), ['B', '2']);
  assert.match(r.notes[0], /^3 of 3 rows/);
});

test('duplicates: composite key, trimmed, sheet row numbers', () => {
  const t = P.parseTable(csv(['Term,CRN,Room', '202710,1001,A', '202710,1001 ,B', '202710,1002,C', ',,D']));
  const r = P.duplicates(t, ['Term', 'CRN']);
  assert.equal(r.rows.length, 1);
  assert.deepEqual(r.rows[0], ['202710', '1001', '2', '2, 3']);
  assert.match(r.notes[2], /1 row\(s\) with a blank key/);
});

test('crosstab: totals add up', () => {
  const t = P.parseTable(csv(['Dept,Status', 'Math,Open', 'Math,Closed', 'Art,Open', 'Math,Open']));
  const r = P.crosstab(t, 'Dept', 'Status');
  assert.deepEqual(r.columns, ['Dept \\ Status', 'Open', 'Closed', 'Total']);
  assert.deepEqual(r.rows[0], ['Math', '2', '1', '3']);
  assert.deepEqual(r.rows[r.rows.length - 1], ['Total', '3', '1', '4']);
});

test('dirty: spaces, hidden characters, variants, lost zeros', () => {
  const t = P.parseTable(csv(['City,Code', 'Riverton ,0042', 'riverton,42', 'Lake View,0042', 'Lake  View,7']));
  const issues = P.dirty(t).rows.map((r) => r[0] + ': ' + r[1]);
  assert.ok(issues.includes('City: Spaces before or after the value'));
  assert.ok(issues.includes('City: Two or more spaces inside'));
  assert.ok(issues.some((s) => s.startsWith('City: Hidden characters')));
  assert.ok(issues.some((s) => s.startsWith('City: Same value written differently')));
  assert.ok(issues.some((s) => s.startsWith('Code: Digit codes of different lengths')));
});

test('compare: only in A, only in B, differences per column', () => {
  const a = P.parseTable(csv(['ID,Status,Cap', '1,Open,30', '2,Open,25', '3,Closed,20']));
  const b = P.parseTable(csv(['ID,Status,Cap', '1,Open,30', '2,Closed,25', '4,Open,10']));
  const r = P.compare(a, b, ['ID']);
  assert.match(r.notes[0], /only in A 1, only in B 1, in both and equal 1, in both with differences 1/);
  assert.ok(r.rows.some((x) => x.join('|') === '2|Different|Status|Open|Closed'));
});

test('shareCounts: only picked columns, identifiers withheld, small counts folded', () => {
  const lines = ['Name,Program,Status'];
  for (let i = 0; i < 40; i++) lines.push(`Person ${i},${i < 25 ? 'Nursing' : i < 37 ? 'Welding' : 'Art ' + i},${i % 2 ? 'Active' : 'Inactive'}`);
  const t = P.parseTable(csv(lines));
  const r = P.shareCounts(t, ['Name', 'Program'], { minCount: 10 });
  assert.equal(r.withheld, 1);
  assert.ok(!r.rows.some((x) => /Person/.test(x[1])), 'no name is ever listed');
  assert.ok(!r.rows.some((x) => x[0] === 'Status'), 'a column not picked is not used');
  assert.deepEqual(r.rows.find((x) => x[1] === 'Nursing'), ['Program', 'Nursing', '25']);
  assert.deepEqual(r.rows.find((x) => x[1].startsWith('(3 other')), ['Program', '(3 other values, each under 10)', 'under 10']);
  assert.ok(!r.rows.some((x) => /^Art/.test(x[1])));
});

test('shareCounts: a column whose name suggests personal data is withheld unless allowed', () => {
  const lines = ['First Name,Program'];
  for (let i = 0; i < 60; i++) lines.push(`${['Alex', 'Sam', 'Jordan'][i % 3]},Nursing`);
  const t = P.parseTable(csv(lines));
  const r = P.shareCounts(t, ['First Name', 'Program']);
  assert.equal(r.withheld, 1);
  assert.ok(!r.rows.some((x) => x[0] === 'First Name'), 'low-cardinality names still withheld by name');
  const r2 = P.shareCounts(t, ['First Name'], { allowPersonal: true });
  assert.equal(r2.rows.length, 3);
});

test('looksPersonal: hints, not decisions', () => {
  for (const c of ['First Name', 'Email', 'Birth Date', 'StudentID', 'id', 'person_id', 'PIDM']) assert.ok(P.looksPersonal(c), c);
  for (const c of ['Program', 'Paid', 'Status', 'Valid', 'Term']) assert.ok(!P.looksPersonal(c), c);
});

test('toTsv: round trip through the parser', () => {
  const res = { columns: ['A', 'B'], rows: [['x\ty', 'say "hi"'], ['007', 'two\nlines']] };
  const back = P.parseTable(P.toTsv(res));
  assert.deepEqual(back.rows, res.rows);
});

test('50,000 rows: every preset finishes in reasonable time', () => {
  const lines = ['Term,CRN,Dept,Status,Start'];
  const depts = ['MTH', 'ENG', 'BIO', 'ART', 'WLD', 'NUR', 'HIS', 'CHM'];
  for (let i = 0; i < 50000; i++) lines.push(`2027${(i % 3) * 10 + 10},${10000 + (i % 45000)},${depts[i % 8]},${i % 7 ? 'Open' : 'Closed'},0${1 + (i % 9)}/1${i % 9}/2026`);
  const t0 = Date.now();
  const t = P.parseTable(lines.join('\n'));
  P.profile(t); P.blanks(t); P.counts(t, 'Dept'); P.duplicates(t, ['Term', 'CRN']);
  P.crosstab(t, 'Dept', 'Status'); P.dirty(t); P.dates(t, 'Start'); P.shareCounts(t, ['Dept', 'CRN']);
  P.compare(t, t, ['Term', 'CRN']);
  const ms = Date.now() - t0;
  assert.equal(t.rows.length, 50000);
  assert.ok(ms < 8000, 'took ' + ms + ' ms');
});

test('listToSql: dedupe, blanks, quotes, 1,000 per IN', () => {
  const lines = ['ID'];
  for (let i = 0; i < 2300; i++) lines.push('Z' + String(i).padStart(8, '0'));
  lines.push('Z00000001', '', "O'Brien");
  const t = P.parseTable(csv(lines));
  const r = P.listToSql(t, 'ID');
  assert.equal(r.rows[0][1], '2301');
  assert.equal((r.text.match(/ IN \(/g) || []).length, 3);
  assert.match(r.text, /'O''Brien'/);
  assert.match(r.text, /^-- 2301 value\(s\) from ID\n\(id IN \(/);
  const n = P.listToSql(P.parseTable(csv(['PIDM', '123', '456', '123'])), 'PIDM');
  assert.match(n.text, /pidm IN \(\n    '123', '456'\)$/, 'quoted by default');
  const nn = P.listToSql(P.parseTable(csv(['PIDM', '123', '456'])), 'PIDM', { quote: 'never' });
  assert.match(nn.text, /pidm IN \(\n    123, 456\)$/);
  const z = P.listToSql(P.parseTable(csv(['Code', '007', '12'])), 'Code', { quote: 'auto' });
  assert.match(z.text, /'007', '12'/, 'leading zeros force quotes even in auto');
});

test('listToSql: Memo form warns past 32,768 characters', () => {
  const lines = ['ID'];
  for (let i = 0; i < 3000; i++) lines.push('Z' + String(i).padStart(8, '0'));
  const r = P.listToSql(P.parseTable(csv(lines)), 'ID', { form: 'lines' });
  assert.ok(r.notes.some((n) => /Too long for an Argos Memo/.test(n)));
  const ok = P.listToSql(P.parseTable(csv(lines.slice(0, 2001))), 'ID', { form: 'lines' });
  assert.ok(!ok.notes.some((n) => /Too long/.test(n)));
});

test('valuesVsList: not in list, never used, case matters by default', () => {
  const data = P.parseTable(csv(['Gender', 'Male', 'Female', 'Male', 'Another Gender', '', 'male']));
  const list = P.parseTable(csv(['Tape value', 'Male', 'Female', 'Prefer not to respond']));
  const r = P.valuesVsList(data, 'Gender', list, 'Tape value');
  const res = Object.fromEntries(r.rows.map((x) => [x[0], x[3]]));
  assert.equal(res['Another Gender'], 'Not in the list');
  assert.equal(res['male'], 'Not in the list (only spaces or case differ)');
  assert.equal(res['Prefer not to respond'], 'In the list, never used');
  assert.equal(res['Male'], 'In the list');
  assert.equal(r.rows[0][3], 'Not in the list');
  const ci = P.valuesVsList(data, 'Gender', list, 'Tape value', { ignoreCase: true });
  assert.ok(!ci.rows.some((x) => x[0] === 'male'));
});

test('joinPreview: dropped rows, fan-out, near misses, row counts', () => {
  const a = P.parseTable(csv(['Room,Class', 'N-101,MTH', 'N-102,ENG', 'n-103 ,BIO', ',ART', 'N-104,CHM']));
  const b = P.parseTable(csv(['Room,Seats', 'N-101,30', 'N-102,25', 'N-102,40', 'N-103,20', 'R-001,50']));
  const r = P.joinPreview(a, b, ['Room'], ['Room']);
  const get = (k) => r.rows.find((x) => x[0] === k)[1];
  assert.equal(get('A rows with a match in B'), '2');
  assert.equal(get('A rows with no match (an inner join drops them)'), '2');
  assert.equal(get('A rows with a blank key (never match, like NULL)'), '1');
  assert.equal(get('B keys that repeat (each matching A row is multiplied)'), '1 key(s), up to 2 times');
  assert.equal(get('Rows after A INNER JOIN B'), '3');
  assert.equal(get('Rows after A LEFT JOIN B'), '6');
  assert.equal(get('B rows with no match in A'), '2');
  assert.equal(get('Rows after FULL OUTER JOIN'), '8');
  assert.equal(get('A rows that would match if spaces and case were ignored'), '1');
});

test('logDigest: masks ids, dates, emails, numbers; groups repeats; keyword filter', () => {
  const log = [
    'Starting DEMOLOAD 12/09/2026 10:15:02',
    'Record 1 Z00000001 GNDR value Male not valid',
    'Record 2 Z00000002 GNDR value Female not valid',
    'Record 3 Z00000003 sent to a.b@example.edu',
    '',
    'Total records read: 3',
  ].join('\n');
  const r = P.logDigest(log);
  assert.equal(r.rows[0][1], '1');
  const pats = r.rows.map((x) => x[0]);
  assert.ok(pats.includes('Starting DEMOLOAD <date> <time>'));
  assert.ok(pats.includes('Record # <id> sent to <email>'));
  assert.ok(pats.includes('Total records read: #'));
  assert.ok(!pats.some((p) => /Z0000/.test(p)));
  const f = P.logDigest(log, { keywords: 'total, not valid' });
  assert.equal(f.rows.length, 3);
  const k = P.logDigest(log, { keepNumbers: true, keywords: 'total' });
  assert.equal(k.rows[0][0], 'Total records read: 3');
  assert.equal(P.logDigest('Score A04 value -- not numeric for 3 rows').rows[0][0], 'Score A04 value -- not numeric for # rows');
  const g = P.logDigest('Record 1 ok\nRecord 2 ok\nRecord 3 ok');
  assert.deepEqual(g.rows[0], ['Record # ok', '3', '1', '1, 2, 3']);
});

test('valuesVsList: exact match; trailing and non-breaking spaces are near misses, shown in quotes', () => {
  const data = P.parseTable(csv(['Campus', 'North', 'North ', 'River\u00A0']));
  const list = P.parseTable(csv(['Campus', 'North', 'River']));
  const r = P.valuesVsList(data, 'Campus', list, 'Campus');
  const res = Object.fromEntries(r.rows.map((x) => [x[0], x[3]]));
  assert.equal(res['"North "'], 'Not in the list (only spaces or case differ)');
  assert.equal(res['"River[nbsp]"'], 'Not in the list (only spaces or case differ)');
  assert.equal(res['River'], 'In the list, never used');
});

test('shapes: digits, letters, spaces and placeholders', () => {
  assert.equal(P.shapeOf('007'), '999');
  assert.equal(P.shapeOf('T0123'), 'A9999');
  assert.equal(P.shapeOf(' 24'), '" 99"');
  assert.equal(P.shapeOf('Ab-1', { keepCase: true }), 'Aa-9');
  assert.equal(P.shapeOf('Grade 12', { collapseLetters: true }), 'A+ 99');
  const t = P.parseTable('Sci\tLoc\n22\tST\n--\t\n19\tDT');
  const r = P.valueShapes(t);
  assert.deepEqual(r.rows.find((x) => x[0] === 'Sci' && x[1] === '--').slice(2), ['1', '33.3%', 'only dashes (a placeholder?)']);
  assert.equal(r.rows.find((x) => x[0] === 'Loc' && x[1] === '(blank)')[2], '1');
  assert.equal(P.valueShapes(t, { columns: ['Loc'] }).rows.every((x) => x[0] === 'Loc'), true);
});

test('rules: ignore, required, unique counts every repeated row, shapes hide values', () => {
  const t = P.parseTable('Ref\tScore\tLoc\nT01\t24\tST\nT02\t--\t\nT02\t37\tXX\nT03\t\tDT\nT04\t 24\tRP');
  const r = P.rulesCheck(t, '# a note\nRef: unique\nScore: required; ignore --; digits; between 1 36\nLoc: in ST, DT, I, R, RP');
  const row = (col, rule) => r.rows.find((x) => x[0] === col && x[1] === rule);
  assert.deepEqual(row('Ref', 'unique').slice(2, 4), ['5', '2']);
  assert.deepEqual(row('Score', 'required').slice(2, 4), ['5', '1']);
  assert.deepEqual(row('Score', 'digits').slice(2, 4), ['3', '1']);
  assert.equal(row('Score', 'digits')[5], '" 99" (1)');
  assert.deepEqual(row('Score', 'between 1 36').slice(2, 4), ['3', '1']);
  assert.equal(row('Loc', 'in ST, DT, I, R, RP')[5], 'AA (1)');
  assert.ok(r.notes.some((n) => /Score: 1 value\(s\) ignored/.test(n)));
  assert.ok(r.notes.some((n) => /Loc: 1 blank cell/.test(n)));
  assert.equal(r.notes[0], '4 of 5 rows break at least one rule.');
  assert.equal(P.rulesCheck(t, 'Loc: in ST', { showValues: true }).rows[0][5].includes('XX'), true);
});

test('rules: range forms and clear errors', () => {
  const t = P.parseTable('X\n-3\n5\n40');
  for (const rule of ['between 1 36', 'between 1-36', 'between 1 to 36']) assert.equal(P.rulesCheck(t, 'X: ' + rule).rows[0][3], '2');
  assert.equal(P.rulesCheck(t, 'X: between -5 and 10').rows[0][3], '1');
  assert.throws(() => P.rulesCheck(t, 'X: between x'), /two numbers/);
  assert.throws(() => P.rulesCheck(t, 'Y: required'), /no column named "Y"/);
  assert.throws(() => P.rulesCheck(t, 'X: sorted'), /unknown rule/);
  assert.throws(() => P.rulesCheck(t, 'X: pattern ('), /not a valid pattern/);
  assert.throws(() => P.rulesCheck(t, '# only a note'), /at least one rule/);
});

test('rules: a draft from the data parses and passes on the same data', () => {
  const t = P.parseTable('Code\tN\tName\n007\t5\tab\n010\t12\tabc');
  const d = P.draftRules(t);
  assert.match(d, /Code: required; digits; length 3/);
  assert.match(d, /N: required; number; between 5 12/);
  assert.ok(P.rulesCheck(t, d).rows.every((x) => x[3] === '0'));
});

test('sample scores: every planted problem is found by the sample rules', () => {
  const S = require('../sample-data.js').SampleData;
  const r = P.rulesCheck(P.parseTable(S.scores), S.scoreRules);
  assert.equal(r.notes[0], '8 of 200 rows break at least one rule.');
});

test('recipes: a step runs the same as the preset, and reads as plain English', () => {
  const S = require('../sample-data.js').SampleData;
  const A = P.parseTable(S.scores);
  assert.deepEqual(P.runStep({ preset: 'duplicates', keys: ['Ref'] }, A), P.duplicates(A, ['Ref']));
  assert.equal(P.describeStep({ preset: 'counts', column: 'Test Loc', top: 5, ignoreCase: true }), 'Count rows per value of Test Loc, top 5, ignoring case.');
  assert.equal(P.describeStep({ preset: 'rules', rules: '# note\nRef: unique\nSum: digits' }), 'Check the rules for 2 column(s): Ref, Sum.');
  assert.throws(() => P.runStep({ preset: 'compare', keys: ['Ref'] }, A, null), /Table B/);
});

test('recipes: saved without rows and without the personal-data override', () => {
  const A = P.parseTable('Name\tCampus\nx\tNorth');
  const r = P.makeRecipe(' Weekly ', A, [{ preset: 'share', columns: ['Campus'], allowPersonal: true }]);
  assert.equal(r.name, 'Weekly');
  assert.deepEqual(r.columns, ['Name', 'Campus']);
  assert.equal('allowPersonal' in r.steps[0], false);
  assert.equal(JSON.stringify(r).includes('North'), false);
  assert.throws(() => P.makeRecipe('', A, [{ preset: 'profile' }]), /name/);
  assert.throws(() => P.makeRecipe('x', A, []), /at least one step/);
});

test('recipes: export and import round trip, bad files refused', () => {
  const A = P.parseTable('Ref\tLoc\nT1\tST');
  const r = P.makeRecipe('Scores', A, [{ preset: 'rules', rules: 'Loc: in ST, DT' }, { preset: 'profile' }]);
  assert.deepEqual(P.parseRecipes(P.exportRecipes([r])), [r]);
  assert.deepEqual(P.parseRecipes('﻿' + JSON.stringify(r)), [r]);
  assert.throws(() => P.parseRecipes('not json'), /does not parse/);
  assert.throws(() => P.parseRecipes(JSON.stringify({ name: 'x', steps: [{ preset: 'deleteAll' }] })), /unknown preset/);
  assert.throws(() => P.parseRecipes(JSON.stringify({ name: 'x', steps: [] })), /no steps/);
});

test('recipes: run reports layout changes and skips steps it cannot run', () => {
  const A = P.parseTable('Ref\tLoc\tSci\nT1\tST\t22\nT1\tXX\t--');
  const r = P.makeRecipe('Scores', A, [{ preset: 'duplicates', keys: ['Ref'] }, { preset: 'rules', rules: 'Loc: in ST, DT' }, { preset: 'vslist', column: 'Loc', listColumn: 'Code' }]);
  const same = P.runRecipe(r, A, null);
  assert.deepEqual(same.rows.map((x) => x[2]), ['ran', 'ran', 'skipped']);
  assert.equal(same.notes[1], 'Same columns, in the same order, as when the recipe was saved.');
  assert.equal(same.steps.length, 2);
  assert.equal(same.steps[1].stepNo, 2);
  const next = P.parseTable('Sci\tRef\tLocation\n20\tT2\tDT');
  const run2 = P.runRecipe(r, next, null);
  assert.deepEqual(run2.rows.map((x) => x[2]), ['ran', 'skipped', 'skipped']);
  assert.match(run2.rows[1][3], /not in this file: Loc/);
  assert.ok(run2.notes.includes('Columns missing since the recipe was saved: Loc.'));
  assert.ok(run2.notes.includes('New columns not in the saved layout: Location.'));
  assert.ok(run2.notes.includes('Some columns are in a different order than when the recipe was saved.'));
  const B = P.parseTable('Code\nST');
  assert.equal(P.runRecipe(r, A, B).rows[2][2], 'ran');
  assert.equal(P.runRecipe(r, A, P.parseTable('Other\nST')).rows[2][2], 'error');
});

// Invented class meetings: section 501 is printed twice in the same building and hour (two instructors),
// section 502 meets in two buildings, 503 has a blank count, 504 a text count.
const meetings = () => P.parseTable([
  'CRN,BUILDING,START_HOUR,ENROLLED',
  '501,A,09,20', '501,A,09,20', '502,A,10,15', '502,B,13,15', '503,B,13,', '504,B,13,n/a', '505,A,09,"1,000"'
].join('\r\n'));

test('totals: each key once per group, whole-table line counts it once overall', () => {
  const r = P.totals(meetings(), ['BUILDING'], 'ENROLLED', { key: 'CRN' });
  assert.deepEqual(r.columns, ['BUILDING', 'Rows', 'Distinct CRN', 'Sum of ENROLLED', '% of sum']);
  assert.deepEqual(r.rows[0].slice(0, 4), ['A', '4', '3', '1035']); // 501 once (20) + 502 (15) + 505 (1,000)
  assert.deepEqual(r.rows[1].slice(0, 4), ['B', '3', '3', '15']);   // 502 (15); 503 blank and 504 text left out
  assert.deepEqual(r.rows[2].slice(0, 4), ['Total of the groups', '7', '6', '1050']);
  assert.deepEqual(r.rows[3].slice(0, 4), ['Each CRN once, whole table', '7', '5', '1035']); // 502 counted once
  assert.ok(r.notes.some((n) => /1 blank and 1 text value/.test(n)));
});

test('totals: without a key every row adds; two group columns sort numerically', () => {
  const r = P.totals(meetings(), ['BUILDING', 'START_HOUR'], 'ENROLLED');
  assert.deepEqual(r.rows.map((x) => x.slice(0, 3)), [['A', '09', '3'], ['A', '10', '1'], ['B', '13', '3'], ['Total of the groups', '', '7']]);
  assert.equal(r.rows[0][3], '1040'); // 501 twice (40) + 1,000
});

test('totals: a key that repeats with a different value is reported; key cannot be a group', () => {
  const t = P.parseTable('CRN,B,N\n1,A,5\n1,A,7');
  const r = P.totals(t, ['B'], 'N', { key: 'CRN' });
  assert.equal(r.rows[0][3], '5');
  assert.ok(r.notes.some((n) => /different N/.test(n)));
  assert.throws(() => P.totals(t, ['CRN'], 'N', { key: 'CRN' }), /cannot also be a group/);
});

test('totals: a recipe step runs it and reads as plain English', () => {
  const step = { preset: 'totals', groups: ['BUILDING'], value: 'ENROLLED', key: 'CRN' };
  assert.equal(P.describeStep(step), 'Sum ENROLLED by BUILDING, each CRN once per group.');
  const rec = P.runRecipe(P.makeRecipe('Drill check', meetings(), [step]), meetings());
  assert.equal(rec.rows[0][2], 'ran');
  const missing = P.runRecipe(P.makeRecipe('Drill check', meetings(), [{ ...step, key: 'SECTION' }]), meetings());
  assert.equal(missing.rows[0][2], 'skipped');
});

test('recipe note: travels through export and import, shows first in the run, and is optional', () => {
  const t = P.parseTable('Room,Seats\nA1,30\nA2,25');
  const step = { preset: 'counts', column: 'Room' };
  const plain = P.makeRecipe('No note', t, [step]);
  assert.equal('note' in plain, false); // older recipe files read and write the same
  const r = P.makeRecipe('Room check', t, [step], '  Run this on the room CSV.\r\nSend me only the result.  ');
  assert.equal(r.note, 'Run this on the room CSV.\nSend me only the result.');
  const back = P.parseRecipes(P.exportRecipes([r]))[0];
  assert.equal(back.note, r.note);
  assert.deepEqual(Object.keys(back), ['name', 'note', 'columns', 'steps', 'version']);
  const run = P.runRecipe(back, t);
  assert.equal(run.notes[0], 'Note from the recipe: ' + r.note);
});

test('recipe note: longer than 2,000 characters or not text is refused', () => {
  const t = P.parseTable('Room\nA1');
  assert.throws(() => P.makeRecipe('Long', t, [{ preset: 'profile' }], 'x'.repeat(2001)), /longer than 2,000/);
  assert.throws(() => P.parseRecipes(JSON.stringify({ name: 'Bad', note: 5, steps: [{ preset: 'profile' }] })), /must be text/);
});

test('recipe check: a misspelled option is refused and named, with the options the preset reads', () => {
  const bad = { name: 'x', steps: [{ preset: 'totals', group: ['Building'], value: 'Students' }] };
  assert.throws(() => P.parseRecipes(JSON.stringify(bad)), /step 1 \(totals\): unknown option group\. It reads: groups, value, key\./);
  assert.throws(() => P.parseRecipes(JSON.stringify({ name: 'y', steps: [{ preset: 'profile', column: 'A' }] })), /It reads: no options/);
  // every step the page writes is accepted
  const ok = [{ preset: 'counts', column: 'A', top: 0, ignoreCase: false }, { preset: 'share', columns: ['A'], minCount: 10, allowPersonal: true },
    { preset: 'join', keysA: ['A'], keysB: ['A'] }, { preset: 'digest', minCount: 1, keywords: '', sort: 'count', keepNumbers: false }];
  assert.equal(P.parseRecipes(JSON.stringify({ name: 'z', steps: ok }))[0].steps.length, 4);
});

test('examples: every recipe in examples/ runs every step on the invented table it was written for', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const S = require('../sample-data.js').SampleData;
  const T = (k) => P.parseTable(S[k]);
  const tables = {
    'weekly-sections-check.recipe.json': [T('sections')],
    'score-file-before-load.recipe.json': [T('scores')],
    'counts-to-share.recipe.json': [T('roster')],
    'before-and-after.recipe.json': [T('sections'), T('sectionsUpdated')],
    'codes-against-a-list.recipe.json': [T('sections'), T('campusList')]
  };
  const dir = path.join(__dirname, '..', 'examples');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.recipe.json')).sort();
  assert.deepEqual(files, Object.keys(tables).sort(), 'each example has a table to run on');
  for (const f of files) {
    const [r] = P.parseRecipes(fs.readFileSync(path.join(dir, f), 'utf8'));
    const [a, b] = tables[f];
    const run = P.runRecipe(r, a, b || null);
    assert.ok(r.note, f + ' has a note');
    assert.equal(run.notes[0], 'Note from the recipe: ' + r.note);
    assert.ok(run.rows.every((x) => x[2] === 'ran'), f + ': ' + run.rows.map((x) => x.join(' | ')).join('; '));
  }
});

test('saved recipes: one this version cannot read is returned apart, as stored, and the rest still load', () => {
  const good = { name: 'Good', steps: [{ preset: 'profile' }] };
  const bad = { name: 'Old', steps: [{ preset: 'totals', group: ['X'] }] };
  const got = P.readSavedRecipes(JSON.stringify({ kind: 'TablePresets recipes', recipes: [good, bad] }));
  assert.deepEqual(got.recipes.map((r) => r.name), ['Good']);
  assert.equal(got.unreadable.length, 1);
  assert.equal(got.unreadable[0].name, 'Old');
  assert.deepEqual(got.unreadable[0].raw, bad);
  assert.match(got.unreadable[0].error, /unknown option group/);
  assert.throws(() => P.readSavedRecipes('not json'));
});

test('recipe check: options nested in "options" and a totals key used as a group get messages that say how to fix them', () => {
  const nested = { name: 'AI draft', steps: [{ preset: 'duplicates', options: { keys: ['Term', 'CRN'], ignoreCase: false } }] };
  assert.throws(() => P.parseRecipes(JSON.stringify(nested)), /step 1 \(duplicates\): put the options next to "preset", not inside "options"\. For example: \{"preset": "duplicates", "keys": \.\.\., "ignoreCase": \.\.\.\}/);
  const keyGroup = { name: 'AI draft', steps: [{ preset: 'totals', groups: ['Term', 'CRN'], value: 'Enrolled', key: 'CRN' }] };
  assert.throws(() => P.parseRecipes(JSON.stringify(keyGroup)), /the key column \(CRN\) cannot also be one of the groups/);
});

test('rowCompare: numbers, dates and text, row by row; blanks and unreadable values counted apart', () => {
  const t = P.parseTable(csv(['Cap,Enr,Start,End,A,B', '30,32,01/10/2027,01/05/2027,x,x', '25,25,01/10/2027,01/20/2027,x,X ', '20,,02/01/2027,02/01/2027,y,z', 'TBD,5,,02/03/2027,q,q']));
  const n = P.rowCompare(t, 'Enr', '>', 'Cap');
  assert.deepEqual(n.columns, ['Sheet row', 'Enr', 'Cap', 'Enr minus Cap']);
  assert.deepEqual(n.rows, [['2', '32', '30', '2']]);
  assert.equal(n.notes[0], '1 of 2 compared row(s) have Enr > Cap.');
  assert.ok(n.notes.includes('1 row(s) with a blank in Enr or Cap were not compared.'));
  assert.ok(n.notes.includes('1 row(s) where a value does not read as a number were not compared.'));
  const d = P.rowCompare(t, 'End', '<', 'Start');
  assert.deepEqual(d.rows, [['2', '01/05/2027', '01/10/2027', '-5']]);
  assert.match(d.notes[1], /dates \(read from the data\)/);
  const x = P.rowCompare(t, 'A', '!=', 'B');
  assert.deepEqual(x.rows.map((r) => r[0]), ['3', '4']);
  assert.ok(x.notes.includes('1 row(s) differ only in spaces or case: as text they are different.'));
  assert.throws(() => P.rowCompare(t, 'A', '>', 'B'), /text compares only with = or <>/);
  assert.throws(() => P.rowCompare(t, 'A', '=>', 'B'), /Use one of: >, >=, <, <=, =, <>/);
  assert.throws(() => P.rowCompare(t, 'A', '=', 'A'), /two different columns/);
});

test('rowCompare in a recipe: != is read as <>, a bad operator or "as" is refused at import, missing columns skip', () => {
  const r = P.parseRecipes(JSON.stringify({ name: 'Fill', steps: [{ preset: 'rowcompare', left: 'Enrolled', op: '!=', right: 'Capacity' }] }))[0];
  assert.equal(r.steps[0].op, '<>');
  assert.equal(P.normalizeOp('&gt;'), '>');
  assert.equal(P.describeStep(r.steps[0]), 'Rows where Enrolled <> Capacity.');
  assert.throws(() => P.parseRecipes(JSON.stringify({ name: 'Bad', steps: [{ preset: 'rowcompare', left: 'A', op: '=>', right: 'B' }] })), /step 1 \(rowcompare\): Unknown comparison "=>"/);
  assert.throws(() => P.parseRecipes(JSON.stringify({ name: 'Bad', steps: [{ preset: 'rowcompare', left: 'A', op: '>', right: 'B', as: 'money' }] })), /"as" is one of: auto, number, date, text/);
  const run = P.runRecipe(r, P.parseTable('Enrolled,Seats\n1,2'));
  assert.equal(run.rows[0][2], 'skipped');
});

test('bars: count or sum column, total lines left out, scale from every row; none for negatives or a single row', () => {
  const t = P.parseTable(csv(['G,N,K', 'a,5,1', 'a,7,2', 'b,-3,3', 'c,10,4']));
  assert.equal(P.runStep({ preset: 'totals', groups: ['G'], value: 'N' }, t).bar, undefined, 'a negative sum: no bars');
  const pos = P.parseTable(csv(['G,N', 'a,5', 'a,7', 'b,3']));
  const tot = P.runStep({ preset: 'totals', groups: ['G'], value: 'N' }, pos);
  assert.deepEqual(tot.bar, { col: 2, from: 0, to: 2, max: 12 });
  assert.equal(tot.rows[tot.bar.to][0], 'Total of the groups');
  assert.equal(P.runStep({ preset: 'totals', value: 'N' }, pos).bar, undefined, 'one line: no bars');
  const big = P.parseTable(['V'].concat(Array.from({ length: 1500 }, (_, i) => 'v' + i), ['v0', 'v0']).join('\n'));
  assert.equal(P.runStep({ preset: 'counts', column: 'V' }, big).bar.max, 3);
  assert.equal(P.runStep({ preset: 'duplicates', keys: ['V'] }, big).bar, undefined, 'no count column: no bars');
  const x = P.runStep({ preset: 'crosstab', row: 'G', col: 'N' }, pos);
  assert.equal(x.bar.to, x.rows.length - 1, 'the Total row has no bar');
});
