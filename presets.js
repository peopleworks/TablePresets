/*
 * presets.js - table analysis presets, no DOM, no network.
 *
 * Table Presets (PeopleWorks Services), created by Pedro Hernandez.
 *
 * A table is { columns: [string], rows: [[string]] }. Cells stay strings from start to end:
 * a value is never converted, so "007" stays "007". Types are reported, never applied.
 * Every preset returns { title, columns, rows, notes }, ready to show or to copy back to Excel.
 *
 * Works in the browser (window.TablePresets) and in Node (require) for `node --test`.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.TablePresets = api;
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- parsing ----------

  function detectDelimiter(text) {
    var firstLine = text.split(/\r?\n/, 1)[0] || '';
    if (firstLine.indexOf('\t') >= 0) return '\t';
    var counts = { ',': 0, ';': 0, '|': 0 };
    var inQ = false;
    for (var i = 0; i < firstLine.length; i++) {
      var ch = firstLine[i];
      if (ch === '"') inQ = !inQ;
      else if (!inQ && counts.hasOwnProperty(ch)) counts[ch]++;
    }
    var best = ',', bestN = counts[','];
    if (counts[';'] > bestN) { best = ';'; bestN = counts[';']; }
    if (counts['|'] > bestN) { best = '|'; }
    return best;
  }

  // RFC 4180 style: quoted cells may hold the delimiter, line breaks and "" for a quote.
  // Excel uses the same quoting when it copies cells that contain tabs or line breaks.
  function parseDelimited(text, delimiter) {
    if (typeof text !== 'string') throw new TypeError('parseDelimited: text must be a string');
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    var d = delimiter || detectDelimiter(text);
    var rows = [], row = [], cell = '', i = 0, n = text.length, inQ = false;
    while (i < n) {
      var ch = text[i];
      if (inQ) {
        if (ch === '"') {
          if (text[i + 1] === '"') { cell += '"'; i += 2; continue; }
          inQ = false; i++; continue;
        }
        cell += ch; i++; continue;
      }
      if (ch === '"' && cell === '') { inQ = true; i++; continue; }
      if (ch === d) { row.push(cell); cell = ''; i++; continue; }
      if (ch === '\r' || ch === '\n') {
        row.push(cell); rows.push(row); row = []; cell = '';
        if (ch === '\r' && text[i + 1] === '\n') i++;
        i++; continue;
      }
      cell += ch; i++;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    // A trailing empty line (common at the end of a paste) is not a row.
    while (rows.length && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') rows.pop();
    return { rows: rows, delimiter: d };
  }

  function toTable(rawRows, hasHeader) {
    if (!Array.isArray(rawRows) || rawRows.length === 0) throw new Error('No rows found.');
    var width = 0, ragged = 0;
    rawRows.forEach(function (r) { if (r.length > width) width = r.length; });
    var header = hasHeader === false ? null : rawRows[0];
    var body = hasHeader === false ? rawRows : rawRows.slice(1);
    var columns = [], seen = {};
    for (var c = 0; c < width; c++) {
      var name = header ? String(header[c] == null ? '' : header[c]).trim() : '';
      if (!name) name = 'Column ' + (c + 1);
      var base = name, k = 2;
      while (seen[name.toLowerCase()]) name = base + ' (' + (k++) + ')';
      seen[name.toLowerCase()] = true;
      columns.push(name);
    }
    var rows = body.map(function (r) {
      if (r.length !== width) ragged++;
      var out = new Array(width);
      for (var c = 0; c < width; c++) out[c] = r[c] == null ? '' : String(r[c]);
      return out;
    });
    return { columns: columns, rows: rows, ragged: ragged };
  }

  function parseTable(text, opts) {
    opts = opts || {};
    var p = parseDelimited(text, opts.delimiter);
    var t = toTable(p.rows, opts.hasHeader !== false);
    t.delimiter = p.delimiter;
    return t;
  }

  // ---------- helpers ----------

  function isBlank(v) { return v == null || String(v).trim() === ''; }

  function colIndex(table, name) {
    var i = table.columns.indexOf(name);
    if (i < 0) throw new Error('Unknown column: ' + name);
    return i;
  }

  function pct(part, whole) {
    if (!whole) return '0%';
    var p = 100 * part / whole;
    return (p > 0 && p < 0.1 ? '<0.1' : (Math.round(p * 10) / 10).toString()) + '%';
  }

  var NUM_RE = /^[+-]?\$?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?%?$|^[+-]?\$?\.\d+%?$/;
  function looksNumber(v) { return NUM_RE.test(v.trim()); }
  function toNumber(v) { return parseFloat(v.trim().replace(/[$,%]/g, '')); }
  function hasLeadingZero(v) { return /^0\d/.test(v.trim()); }

  var MONTHS = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };

  // Date shapes seen in Banner and Excel work: ISO, US slashes, Oracle DD-MON-YY.
  function dateShape(v) {
    var s = v.trim(), m;
    if ((m = /^(\d{4})-(\d{2})-(\d{2})([ T]\d{2}:\d{2}(:\d{2})?)?$/.exec(s))) return { shape: 'ISO', a: +m[1], b: +m[2], c: +m[3] };
    if ((m = /^(\d{1,2})-([A-Za-z]{3})-(\d{2}|\d{4})( \d{1,2}:\d{2}(:\d{2})?( ?[AP]M)?)?$/.exec(s)) && MONTHS[m[2].toUpperCase()]) {
      return { shape: 'DD-MON-YY', a: +m[1], b: MONTHS[m[2].toUpperCase()], c: m[3] };
    }
    if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})( \d{1,2}:\d{2}(:\d{2})?( ?[AP]M)?)?$/.exec(s))) return { shape: 'SLASH', a: +m[1], b: +m[2], c: m[3] };
    return null;
  }

  // Two-digit years follow Oracle's RR rule: 00-49 = 2000s, 50-99 = 1900s.
  function fullYear(y) {
    if (typeof y === 'number') return y;
    if (y.length === 4) return +y;
    var n = +y; return n < 50 ? 2000 + n : 1900 + n;
  }

  function validYmd(y, m, d) {
    if (m < 1 || m > 12 || d < 1) return false;
    var dim = [31, (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
    return d <= dim;
  }

  // Decide the format of a date column from all its values; never guess day/month order silently.
  function detectDateFormat(values) {
    var shapes = { ISO: 0, 'DD-MON-YY': 0, SLASH: 0 }, other = 0, firstOver12 = 0, secondOver12 = 0, twoDigit = 0, filled = 0;
    values.forEach(function (v) {
      if (isBlank(v)) return;
      filled++;
      var s = dateShape(v);
      if (!s) { other++; return; }
      shapes[s.shape]++;
      if (s.shape === 'SLASH') { if (s.a > 12) firstOver12++; if (s.b > 12) secondOver12++; }
      if (typeof s.c === 'string' && s.c.length === 2) twoDigit++;
    });
    var best = null, bestN = 0;
    Object.keys(shapes).forEach(function (k) { if (shapes[k] > bestN) { best = k; bestN = shapes[k]; } });
    if (!best) return { format: null, filled: filled, matched: 0, ambiguous: false, notes: [] };
    var format = best, ambiguous = false, notes = [];
    if (best === 'SLASH') {
      if (firstOver12 && secondOver12) { format = 'MIXED'; notes.push('Some values only make sense as day/month and others only as month/day.'); }
      else if (firstOver12) format = 'D/M/Y';
      else if (secondOver12) format = 'M/D/Y';
      else { format = 'M/D/Y'; ambiguous = true; notes.push('Every value fits both month/day and day/month; read as month/day (US). Check one known date.'); }
    }
    if (twoDigit) notes.push(twoDigit + ' value(s) have a two-digit year, read with the Oracle rule: 00-49 = 2000s, 50-99 = 1900s.');
    return { format: format, filled: filled, matched: bestN, other: other, ambiguous: ambiguous, notes: notes };
  }

  function parseDateAs(v, format) {
    var s = dateShape(v);
    if (!s) return null;
    var y, m, d;
    if (s.shape === 'ISO') { y = s.a; m = s.b; d = s.c; }
    else if (s.shape === 'DD-MON-YY') { d = s.a; m = s.b; y = fullYear(s.c); }
    else if (format === 'D/M/Y') { d = s.a; m = s.b; y = fullYear(s.c); }
    else { m = s.a; d = s.b; y = fullYear(s.c); }
    if (!validYmd(y, m, d)) return null;
    return { y: y, m: m, d: d, key: y * 10000 + m * 100 + d };
  }

  function ymd(p) { return p.y + '-' + (p.m < 10 ? '0' : '') + p.m + '-' + (p.d < 10 ? '0' : '') + p.d; }

  function classify(values) {
    var filled = 0, nums = 0, dates = 0, zeros = 0;
    values.forEach(function (v) {
      if (isBlank(v)) return;
      filled++;
      if (looksNumber(v)) { nums++; if (hasLeadingZero(v)) zeros++; }
      else if (dateShape(v)) dates++;
    });
    if (!filled) return { kind: 'empty', zeros: 0 };
    if (nums === filled) return { kind: zeros ? 'code (digits, leading zeros)' : 'number', zeros: zeros };
    if (dates === filled) return { kind: 'date', zeros: 0 };
    if (nums + dates >= filled * 0.9) return { kind: 'mostly ' + (nums >= dates ? 'number' : 'date') + ', some text', zeros: zeros };
    return { kind: 'text', zeros: zeros };
  }

  function countValues(values, opts) {
    opts = opts || {};
    var map = new Map();
    values.forEach(function (v) {
      var k = isBlank(v) ? '' : (opts.trim === false ? v : v.trim());
      if (opts.ignoreCase) k = k.toLowerCase();
      map.set(k, (map.get(k) || 0) + 1);
    });
    return map;
  }

  function sortedCounts(map) {
    return Array.from(map.entries()).sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0); });
  }

  function column(table, i) { return table.rows.map(function (r) { return r[i]; }); }

  // ---------- presets ----------

  function profile(table) {
    var n = table.rows.length;
    var rows = table.columns.map(function (name, i) {
      var vals = column(table, i);
      var cls = classify(vals);
      var counts = countValues(vals);
      var blanks = counts.get('') || 0;
      counts.delete('');
      var top = sortedCounts(counts)[0];
      var min = '', max = '';
      if (cls.kind === 'number') {
        var lo = Infinity, hi = -Infinity, loS = '', hiS = '';
        vals.forEach(function (v) { if (isBlank(v)) return; var x = toNumber(v); if (x < lo) { lo = x; loS = v.trim(); } if (x > hi) { hi = x; hiS = v.trim(); } });
        min = loS; max = hiS;
      } else if (cls.kind === 'date') {
        var f = detectDateFormat(vals), loD = null, hiD = null;
        vals.forEach(function (v) { var p = isBlank(v) ? null : parseDateAs(v, f.format); if (!p) return; if (!loD || p.key < loD.key) loD = p; if (!hiD || p.key > hiD.key) hiD = p; });
        if (loD) { min = ymd(loD); max = ymd(hiD); }
      }
      return [name, cls.kind, String(n - blanks), String(blanks), pct(blanks, n), String(counts.size),
        counts.size === n - blanks && n - blanks > 0 ? 'yes' : 'no',
        cls.zeros ? String(cls.zeros) : '', min, max, top ? top[0] + ' (' + top[1] + ')' : ''];
    });
    return {
      title: 'Profile: one row per column',
      columns: ['Column', 'Looks like', 'Filled', 'Blank', 'Blank %', 'Distinct', 'All unique', 'Leading zeros', 'Min', 'Max', 'Most common (count)'],
      rows: rows,
      notes: [n + ' rows, ' + table.columns.length + ' columns.' + (table.ragged ? ' ' + table.ragged + ' row(s) had a different number of cells and were padded.' : ''),
        'Values are read as text and never converted. "Leading zeros" counts values like 007 that Excel would turn into 7.']
    };
  }

  function blanks(table) {
    var n = table.rows.length;
    var per = table.columns.map(function (name, i) {
      var b = 0; table.rows.forEach(function (r) { if (isBlank(r[i])) b++; });
      return [name, String(b), pct(b, n), b === n ? 'whole column blank' : b === 0 ? 'complete' : ''];
    }).sort(function (a, b) { return (+b[1]) - (+a[1]); });
    var anyBlank = 0, allBlank = 0;
    table.rows.forEach(function (r) {
      var k = r.filter(isBlank).length;
      if (k) anyBlank++;
      if (k === r.length) allBlank++;
    });
    return {
      title: 'Blanks by column',
      columns: ['Column', 'Blank', 'Blank %', 'Note'],
      rows: per,
      notes: [anyBlank + ' of ' + n + ' rows have at least one blank cell; ' + allBlank + ' rows are completely blank.',
        'A cell with only spaces counts as blank.']
    };
  }

  function counts(table, columnName, opts) {
    opts = opts || {};
    var i = colIndex(table, columnName), n = table.rows.length;
    var list = sortedCounts(countValues(column(table, i), { ignoreCase: !!opts.ignoreCase }));
    var top = opts.top || 0, shown = top ? list.slice(0, top) : list;
    var rows = shown.map(function (e) { return [e[0] === '' ? '(blank)' : e[0], String(e[1]), pct(e[1], n)]; });
    var notes = [list.length + ' distinct value(s) in ' + n + ' rows.'];
    if (top && list.length > top) {
      var rest = 0; list.slice(top).forEach(function (e) { rest += e[1]; });
      rows.push(['(the other ' + (list.length - top) + ' values)', String(rest), pct(rest, n)]);
    }
    if (opts.ignoreCase) notes.push('Upper and lower case counted together.');
    return { title: 'Counts of ' + columnName, columns: [columnName, 'Count', '%'], rows: rows, notes: notes };
  }

  function duplicates(table, keyColumns, opts) {
    opts = opts || {};
    if (!keyColumns || !keyColumns.length) throw new Error('Pick at least one key column.');
    var idx = keyColumns.map(function (c) { return colIndex(table, c); });
    var groups = new Map(), blankKeys = 0;
    table.rows.forEach(function (r, rowNo) {
      var parts = idx.map(function (i) { var v = r[i].trim(); return opts.ignoreCase ? v.toLowerCase() : v; });
      if (parts.every(function (p) { return p === ''; })) { blankKeys++; return; }
      var k = parts.join('\u0001');
      var g = groups.get(k);
      if (!g) { g = { shown: idx.map(function (i) { return r[i].trim(); }), rows: [] }; groups.set(k, g); }
      g.rows.push(rowNo + 2); // +1 for 1-based, +1 for the header row
    });
    var dup = Array.from(groups.values()).filter(function (g) { return g.rows.length > 1; })
      .sort(function (a, b) { return b.rows.length - a.rows.length; });
    var involved = 0; dup.forEach(function (g) { involved += g.rows.length; });
    return {
      title: 'Duplicates on ' + keyColumns.join(' + '),
      columns: keyColumns.concat(['Times', 'Rows (sheet row numbers)']),
      rows: dup.map(function (g) {
        var list = g.rows.slice(0, 12).join(', ') + (g.rows.length > 12 ? ', ...' : '');
        return g.shown.concat([String(g.rows.length), list]);
      }),
      notes: [dup.length + ' key(s) appear more than once, covering ' + involved + ' rows.',
        'Spaces around values are ignored' + (opts.ignoreCase ? ', and case is ignored.' : '; case matters.'),
        blankKeys ? blankKeys + ' row(s) with a blank key were left out.' : 'No blank keys.']
    };
  }

  function crosstab(table, rowColumn, colColumn, opts) {
    opts = opts || {};
    var ri = colIndex(table, rowColumn), ci = colIndex(table, colColumn), maxCols = opts.maxColumns || 30;
    var colCounts = sortedCounts(countValues(column(table, ci)));
    var colKeys = colCounts.slice(0, maxCols).map(function (e) { return e[0]; });
    var otherCol = colCounts.length > maxCols;
    var matrix = new Map(), keyOf = function (v) { return isBlank(v) ? '' : v.trim(); };
    table.rows.forEach(function (r) {
      var rk = keyOf(r[ri]), ck = keyOf(r[ci]);
      if (!matrix.has(rk)) matrix.set(rk, new Map());
      var m = matrix.get(rk), slot = colKeys.indexOf(ck) >= 0 ? ck : '\u0000other';
      m.set(slot, (m.get(slot) || 0) + 1);
    });
    var label = function (k) { return k === '' ? '(blank)' : k; };
    var head = [rowColumn + ' \\ ' + colColumn].concat(colKeys.map(label));
    if (otherCol) head.push('(other)');
    head.push('Total');
    var colTotals = new Array(head.length - 2).fill(0), grand = 0;
    var rowKeys = Array.from(matrix.keys()).sort(function (a, b) {
      var ta = 0, tb = 0; matrix.get(a).forEach(function (v) { ta += v; }); matrix.get(b).forEach(function (v) { tb += v; });
      return tb - ta || (a < b ? -1 : 1);
    });
    var rows = rowKeys.map(function (rk) {
      var m = matrix.get(rk), line = [label(rk)], tot = 0;
      colKeys.forEach(function (ck, j) { var v = m.get(ck) || 0; line.push(String(v)); colTotals[j] += v; tot += v; });
      if (otherCol) { var o = m.get('\u0000other') || 0; line.push(String(o)); colTotals[colKeys.length] += o; tot += o; }
      line.push(String(tot)); grand += tot;
      return line;
    });
    rows.push(['Total'].concat(colTotals.map(String)).concat([String(grand)]));
    return {
      title: 'Cross-tab: ' + rowColumn + ' by ' + colColumn,
      columns: head, rows: rows,
      notes: [rowKeys.length + ' row value(s) x ' + colCounts.length + ' column value(s).' +
        (otherCol ? ' Only the ' + maxCols + ' most common column values get their own column.' : '')]
    };
  }

  var ODD_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F ​-‍⁠﻿]/;

  function dirty(table) {
    var out = [];
    table.columns.forEach(function (name, i) {
      var vals = column(table, i);
      var issues = { spaces: [], doubles: [], odd: [], lineBreak: [] };
      var byFolded = new Map();
      vals.forEach(function (v, k) {
        if (isBlank(v)) return;
        var row = k + 2;
        if (v !== v.trim()) issues.spaces.push(row);
        if (/\S {2,}\S/.test(v)) issues.doubles.push(row);
        if (ODD_CHARS.test(v)) issues.odd.push(row);
        if (/[\r\n]/.test(v)) issues.lineBreak.push(row);
        var folded = v.trim().replace(/\s+/g, ' ').toLowerCase();
        if (!byFolded.has(folded)) byFolded.set(folded, new Set());
        byFolded.get(folded).add(v.trim());
      });
      var push = function (issue, rows) {
        if (rows.length) out.push([name, issue, String(rows.length), rows.slice(0, 10).join(', ') + (rows.length > 10 ? ', ...' : '')]);
      };
      push('Spaces before or after the value', issues.spaces);
      push('Two or more spaces inside', issues.doubles);
      push('Hidden characters (non-breaking space, zero-width, control)', issues.odd);
      push('Line break inside the cell', issues.lineBreak);
      var variants = 0; byFolded.forEach(function (set) { if (set.size > 1) variants++; });
      if (variants) out.push([name, 'Same value written differently (case or spacing)', String(variants) + ' value(s)', '']);
      var cls = classify(vals);
      if (/some text/.test(cls.kind)) {
        var odd = []; vals.forEach(function (v, k) { if (!isBlank(v) && !looksNumber(v) && !dateShape(v)) odd.push(k + 2); });
        push('Text in a column that is mostly ' + (cls.kind.indexOf('number') >= 0 ? 'numbers' : 'dates'), odd);
      }
      if (cls.zeros) {
        var lens = new Set(); vals.forEach(function (v) { if (!isBlank(v) && looksNumber(v)) lens.add(v.trim().length); });
        if (lens.size > 1) out.push([name, 'Digit codes of different lengths, some with leading zeros (zeros may have been lost)', String(lens.size) + ' lengths', '']);
      }
    });
    return {
      title: 'Dirty data checks',
      columns: ['Column', 'Issue', 'Affected', 'Sheet rows (first 10)'],
      rows: out,
      notes: [out.length ? out.length + ' issue(s) found.' : 'No issues found by these checks.',
        'Pasted cells carry the displayed text only, so "number stored as text" cannot be seen here.']
    };
  }

  function dates(table, columnName) {
    var i = colIndex(table, columnName), vals = column(table, i);
    var f = detectDateFormat(vals);
    if (!f.format) return { title: 'Dates in ' + columnName, columns: ['Finding', 'Value'], rows: [['Date values found', '0']], notes: ['No value in this column looks like a date (ISO, M/D/Y, D/M/Y or DD-MON-YY).'] };
    var bad = [], byMonth = new Map(), lo = null, hi = null, blank = 0;
    var now = new Date(), todayKey = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate(), future = 0;
    vals.forEach(function (v, k) {
      if (isBlank(v)) { blank++; return; }
      var p = parseDateAs(v, f.format === 'MIXED' ? 'M/D/Y' : f.format);
      if (!p) { bad.push(k + 2); return; }
      if (!lo || p.key < lo.key) lo = p;
      if (!hi || p.key > hi.key) hi = p;
      if (p.key > todayKey) future++;
      var mk = p.y + '-' + (p.m < 10 ? '0' : '') + p.m;
      byMonth.set(mk, (byMonth.get(mk) || 0) + 1);
    });
    var rows = [['Format read as', f.format + (f.ambiguous ? ' (ambiguous)' : '')], ['Filled', String(f.filled)], ['Blank', String(blank)],
      ['Not a valid date', String(bad.length) + (bad.length ? ' (rows ' + bad.slice(0, 10).join(', ') + (bad.length > 10 ? ', ...' : '') + ')' : '')],
      ['Earliest', lo ? ymd(lo) : ''], ['Latest', hi ? ymd(hi) : ''], ['After today', String(future)]];
    Array.from(byMonth.keys()).sort().forEach(function (mk) { rows.push(['Month ' + mk, String(byMonth.get(mk))]); });
    return { title: 'Dates in ' + columnName, columns: ['Finding', 'Value'], rows: rows, notes: [f.filled + ' filled value(s); ' + f.matched + ' look like a date.'].concat(f.notes) };
  }

  function compare(tableA, tableB, keyColumns, opts) {
    opts = opts || {};
    if (!keyColumns || !keyColumns.length) throw new Error('Pick at least one key column.');
    var ia = keyColumns.map(function (c) { return colIndex(tableA, c); });
    var ib = keyColumns.map(function (c) { return colIndex(tableB, c); });
    var keyOf = function (r, idx) { return idx.map(function (i) { return r[i].trim(); }).join('\u0001'); };
    var mapA = new Map(), mapB = new Map(), dupA = 0, dupB = 0;
    tableA.rows.forEach(function (r) { var k = keyOf(r, ia); if (mapA.has(k)) dupA++; else mapA.set(k, r); });
    tableB.rows.forEach(function (r) { var k = keyOf(r, ib); if (mapB.has(k)) dupB++; else mapB.set(k, r); });
    var shared = tableA.columns.filter(function (c) { return keyColumns.indexOf(c) < 0 && tableB.columns.indexOf(c) >= 0; });
    var onlyA = 0, onlyB = 0, same = 0, changed = 0, detail = [], maxDetail = opts.maxDetail || 500;
    var shownKey = function (k) { return k.split('\u0001').join(' | '); };
    mapA.forEach(function (ra, k) {
      if (!mapB.has(k)) { onlyA++; if (detail.length < maxDetail) detail.push([shownKey(k), 'Only in A', '', '', '']); return; }
      var rb = mapB.get(k), diff = false;
      shared.forEach(function (c) {
        var va = ra[tableA.columns.indexOf(c)].trim(), vb = rb[tableB.columns.indexOf(c)].trim();
        if (va !== vb) { diff = true; if (detail.length < maxDetail) detail.push([shownKey(k), 'Different', c, va, vb]); }
      });
      if (diff) changed++; else same++;
    });
    mapB.forEach(function (rb, k) { if (!mapA.has(k)) { onlyB++; if (detail.length < maxDetail) detail.push([shownKey(k), 'Only in B', '', '', '']); } });
    var notes = ['Keys: only in A ' + onlyA + ', only in B ' + onlyB + ', in both and equal ' + same + ', in both with differences ' + changed + '.',
      'Compared columns present in both tables: ' + (shared.length ? shared.join(', ') : 'none') + '.'];
    if (dupA || dupB) notes.push('Repeated keys were compared once (first row kept): A ' + dupA + ', B ' + dupB + '. Run Duplicates first.');
    if (detail.length >= maxDetail) notes.push('Detail shows the first ' + maxDetail + ' lines.');
    return { title: 'Compare A and B on ' + keyColumns.join(' + '), columns: ['Key', 'Result', 'Column', 'A', 'B'], rows: detail, notes: notes };
  }

  // Counts only, for sharing outside the sheet. Built as an allow list: nothing leaves unless
  // the column was picked, values that could point to one person are never listed, and small
  // counts are folded. It does not judge whether a column is personal: the person picking does.
  var PERSONAL_HINT = /name|email|e-mail|phone|ssn|social sec|birth|dob|address|street|zip|postal|pidm|student|employee/i;

  // A hint for the column list, never a decision.
  function looksPersonal(columnName) {
    return PERSONAL_HINT.test(columnName) || /ID$/.test(columnName) || /(^|[_\s-])id($|[_\s-])/i.test(columnName);
  }

  function shareCounts(table, pickedColumns, opts) {
    opts = opts || {};
    var minCount = Math.max(1, opts.minCount || 10);
    var maxShare = opts.maxDistinctShare || 0.5;
    var n = table.rows.length, rows = [], notes = [], withheld = [], folded = 0, foldedRows = 0;
    (pickedColumns || []).forEach(function (name) {
      var i = colIndex(table, name);
      if (!opts.allowPersonal && looksPersonal(name)) { withheld.push(name + ' (the name suggests personal data)'); return; }
      var list = sortedCounts(countValues(column(table, i)));
      var filledDistinct = list.filter(function (e) { return e[0] !== ''; }).length;
      if (n && filledDistinct / n > maxShare) { withheld.push(name + ' (' + filledDistinct + ' distinct values in ' + n + ' rows, likely names or IDs)'); return; }
      var small = 0, smallValues = 0;
      list.forEach(function (e) {
        if (e[1] < minCount) { small += e[1]; smallValues++; return; }
        rows.push([name, e[0] === '' ? '(blank)' : e[0], String(e[1])]);
      });
      if (smallValues) {
        folded += smallValues; foldedRows += small;
        rows.push([name, '(' + smallValues + ' other value' + (smallValues > 1 ? 's' : '') + ', each under ' + minCount + ')', small < minCount ? 'under ' + minCount : String(small)]);
      }
    });
    notes.push('Counts only. ' + n + ' rows; ' + (pickedColumns || []).length + ' column(s) picked; columns not picked are not used.');
    notes.push('Values seen fewer than ' + minCount + ' times are folded into one line, and a folded total under ' + minCount + ' is shown as "under ' + minCount + '". Folded: ' + folded + ' value(s), ' + foldedRows + ' row(s).');
    if (withheld.length) notes.push('Withheld: ' + withheld.join('; ') + '.');
    notes.push('Read the result before sharing it. This preset cannot tell whether a value identifies a person.');
    return { title: 'Counts only, for sharing', columns: ['Column', 'Value', 'Count'], rows: rows, notes: notes, withheld: withheld.length, folded: folded };
  }

  // ---------- SQL, lists and logs ----------

  function sqlName(s) { var n = String(s || '').trim().toLowerCase().replace(/[^a-z0-9_$#]+/g, '_').replace(/^_+|_+$/g, ''); return n || 'column_name'; }

  // A column of values as an Oracle IN list (1,000 values per IN, ORA-01795), or one value per line for an Argos Memo.
  function listToSql(table, columnName, opts) {
    opts = opts || {};
    var i = colIndex(table, columnName), seen = new Set(), values = [], blanksN = 0, repeats = 0;
    table.rows.forEach(function (r) {
      var v = r[i].trim();
      if (v === '') { blanksN++; return; }
      if (seen.has(v)) { repeats++; return; }
      seen.add(v); values.push(v);
    });
    if (!values.length) throw new Error('The column has no values.');
    var allPlainNumbers = values.every(function (v) { return /^-?\d+(\.\d+)?$/.test(v) && !hasLeadingZero(v); });
    // Quoted by default: most Banner codes are character columns, and an unquoted number against one makes Oracle
    // convert the column (no index, and ORA-01722 on the first non-numeric value). A quoted literal against a NUMBER
    // column only converts the literal.
    var quote = opts.quote === 'never' ? false : opts.quote === 'auto' ? !allPlainNumbers : true;
    var lit = function (v) { return quote ? "'" + v.replace(/'/g, "''") + "'" : v; };
    var col = opts.sqlColumn ? opts.sqlColumn.trim() : sqlName(columnName);
    var chunk = Math.max(1, Math.min(1000, opts.chunk || 1000));
    var memoChars = 0; values.forEach(function (v) { memoChars += v.length + 2; });
    var text, notes = [values.length + ' value(s) after removing ' + repeats + ' repeated and ' + blanksN + ' blank.'];
    if (opts.form === 'lines') {
      text = values.join('\r\n');
      notes.push('One value per line: ' + memoChars.toLocaleString('en-US') + ' characters with line breaks (CRLF).');
      if (memoChars >= 32768) notes.push('Too long for an Argos Memo: the Web Viewer keeps only (length mod 32,768) characters, with no error. Split the list, or load it into a table.');
    } else {
      var parts = [];
      for (var s = 0; s < values.length; s += chunk) {
        var lines = [], piece = values.slice(s, s + chunk).map(lit);
        for (var k = 0; k < piece.length; k += 10) lines.push('    ' + piece.slice(k, k + 10).join(', '));
        parts.push(col + ' IN (\n' + lines.join(',\n') + ')');
      }
      text = '-- ' + values.length + ' value(s) from ' + columnName + '\n' + (parts.length > 1 ? '(' + parts.join('\n OR ') + ')' : parts[0]);
      notes.push(parts.length > 1 ? 'Split into ' + parts.length + ' IN lists of up to ' + chunk + ' values, joined with OR (Oracle allows 1,000 per IN).' : 'One IN list.');
      notes.push(quote ? 'Values are quoted as text (safe for character and number columns); quotes inside values are doubled.' : 'Values are not quoted: use this only when the column is a NUMBER.');
    }
    return { title: 'List to SQL: ' + columnName, columns: ['Item', 'Value'],
      rows: [['Values', String(values.length)], ['Repeated, removed', String(repeats)], ['Blank, removed', String(blanksN)], ['Quoted', quote ? 'yes' : 'no'], ['Characters', String(text.length)]],
      notes: notes, text: text };
  }

  // Which values of a data column are not in a list of valid values, and which list entries are never used.
  function valuesVsList(table, columnName, listTable, listColumn, opts) {
    opts = opts || {};
    // Exact by default, as an Oracle lookup is; a value that only differs in spaces or case is reported apart.
    var norm = function (v) { return opts.ignoreCase ? v.toLowerCase() : v; };
    var near = function (v) { return v.replace(/\u00A0/g, ' ').trim().replace(/\s+/g, ' ').toLowerCase(); };
    var visible = function (v) { return v !== v.trim() || /\u00A0/.test(v) ? '"' + v.replace(/\u00A0/g, '[nbsp]') + '"' : v; };
    var li = colIndex(listTable, listColumn), list = new Map(), nearList = new Set();
    listTable.rows.forEach(function (r) { var v = r[li]; if (isBlank(v)) return; if (!list.has(norm(v))) list.set(norm(v), visible(v)); nearList.add(near(v)); });
    if (!list.size) throw new Error('The list column has no values.');
    var di = colIndex(table, columnName), data = new Map(), blankRows = 0;
    table.rows.forEach(function (r) {
      var v = r[di];
      if (isBlank(v)) { blankRows++; return; }
      var k = norm(v), e = data.get(k);
      if (!e) { e = { shown: visible(v), n: 0, nearHit: nearList.has(near(v)) }; data.set(k, e); }
      e.n++;
    });
    var notIn = [], used = [], unused = [], notInRows = 0;
    data.forEach(function (e, k) { if (list.has(k)) used.push(e); else { notIn.push(e); notInRows += e.n; } });
    list.forEach(function (shown, k) { if (!data.has(k)) unused.push(shown); });
    notIn.sort(function (a, b) { return b.n - a.n; }); used.sort(function (a, b) { return b.n - a.n; }); unused.sort();
    var nearN = 0; notIn.forEach(function (e) { if (e.nearHit) nearN++; });
    var rows = notIn.map(function (e) { return [e.shown, String(e.n), 'no', e.nearHit ? 'Not in the list (only spaces or case differ)' : 'Not in the list']; })
      .concat(unused.map(function (v) { return [v, '0', 'yes', 'In the list, never used']; }))
      .concat(used.map(function (e) { return [e.shown, String(e.n), 'yes', 'In the list']; }));
    return { title: columnName + ' against the list in ' + listColumn, columns: ['Value', 'Rows in data', 'In list', 'Result'], rows: rows,
      notes: [notIn.length + ' value(s) not in the list, in ' + notInRows + ' row(s); ' + unused.length + ' list value(s) never used; ' + used.length + ' value(s) found in both.',
        'Values compared exactly, as an Oracle lookup would' + (opts.ignoreCase ? ', except case.' : ', case included.') + (nearN ? ' ' + nearN + ' value(s) would match if spaces or case were ignored.' : ''),
        'Values with spaces around them are shown in quotes; [nbsp] is a non-breaking space.',
        blankRows ? blankRows + ' blank row(s) not counted.' : 'No blank rows.'] };
  }

  // What a join would do before writing it: matches, rows an inner join drops, and fan-out.
  function joinPreview(tableA, tableB, keysA, keysB, opts) {
    opts = opts || {};
    if (!keysA || !keysA.length || !keysB || keysA.length !== keysB.length) throw new Error('Pick the same number of key columns in A and in B, in the same order.');
    var ia = keysA.map(function (c) { return colIndex(tableA, c); }), ib = keysB.map(function (c) { return colIndex(tableB, c); });
    var exact = function (r, idx) { var p = idx.map(function (i) { return r[i]; }); return p.some(function (v) { return v.trim() === ''; }) ? null : p.join('\u0001'); };
    var loose = function (r, idx) { return idx.map(function (i) { return r[i].trim().toLowerCase(); }).join('\u0001'); };
    var countB = new Map(), looseB = new Set(), blankB = 0;
    tableB.rows.forEach(function (r) { var k = exact(r, ib); if (k === null) { blankB++; return; } countB.set(k, (countB.get(k) || 0) + 1); looseB.add(loose(r, ib)); });
    var matched = 0, unmatched = 0, blankA = 0, inner = 0, left = 0, nearMiss = 0, keysSeenA = new Set(), examples = [];
    tableA.rows.forEach(function (r) {
      var k = exact(r, ia);
      if (k === null) { blankA++; left++; return; }
      keysSeenA.add(k);
      var c = countB.get(k) || 0;
      if (c) { matched++; inner += c; left += c; }
      else { unmatched++; left++; if (looseB.has(loose(r, ia))) nearMiss++; if (examples.length < 10) examples.push(k.split('\u0001').join(' | ')); }
    });
    var bOnly = 0; countB.forEach(function (c, k) { if (!keysSeenA.has(k)) bOnly += c; });
    var fan = 0, maxFan = 0; countB.forEach(function (c) { if (c > 1) { fan++; if (c > maxFan) maxFan = c; } });
    var rows = [
      ['Rows in A', String(tableA.rows.length)], ['Rows in B', String(tableB.rows.length)],
      ['A rows with a match in B', String(matched)],
      ['A rows with no match (an inner join drops them)', String(unmatched)],
      ['A rows with a blank key (never match, like NULL)', String(blankA)],
      ['B keys that repeat (each matching A row is multiplied)', fan ? fan + ' key(s), up to ' + maxFan + ' times' : '0'],
      ['Rows after A INNER JOIN B', String(inner)], ['Rows after A LEFT JOIN B', String(left)],
      ['Rows after FULL OUTER JOIN', String(left + bOnly + blankB)],
      ['B rows with no match in A', String(bOnly)],
      ['A rows that would match if spaces and case were ignored', String(nearMiss)]
    ];
    if (examples.length) rows.push(['Examples of A keys with no match', examples.join('; ')]);
    var notes = ['Keys paired: ' + keysA.map(function (k, j) { return 'A.' + k + ' = B.' + keysB[j]; }).join(', ') + '. Compared exactly, as Oracle does. Blank keys never match.'];
    if (unmatched) notes.push('An inner join keeps ' + inner + ' rows; ' + unmatched + ' A row(s) would disappear without an error.');
    if (fan) notes.push('Repeated keys in B multiply A rows: totals summed after this join would be inflated.');
    if (nearMiss) notes.push(nearMiss + ' unmatched row(s) differ only in spaces or case: check them before trusting the join.');
    return { title: 'Join preview: A.' + keysA.join(' + ') + ' = B.' + keysB.join(' + '), columns: ['Finding', 'Value'], rows: rows, notes: notes };
  }

  var MASKS = [
    [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '<email>'],
    [/\b\d{1,2}[-\/ ](JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*[-\/ ]\d{2,4}\b/gi, '<date>'],
    [/\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g, '<date>'],
    [/\b\d{1,2}:\d{2}(:\d{2})?( ?[AP]M)?\b/gi, '<time>'],
    [/\b[A-Za-z]\d{6,}\b|\b\d{3}-\d{2}-\d{4}\b|\b\d{7,}\b/g, '<id>']
  ];

  // Groups the lines of a job log or text report: masked lines that repeat become one line with a count.
  function logDigest(text, opts) {
    opts = opts || {};
    var minCount = Math.max(1, opts.minCount || 1);
    var words = (opts.keywords || '').split(',').map(function (w) { return w.trim().toLowerCase(); }).filter(Boolean);
    var groups = new Map(), lines = String(text).split(/\r?\n/), nonBlank = 0;
    lines.forEach(function (line, n) {
      if (!line.trim()) return;
      nonBlank++;
      var m = line;
      MASKS.forEach(function (p) { m = m.replace(p[0], p[1]); });
      // Standalone numbers only: codes such as A04 or file names keep their digits.
      if (!opts.keepNumbers) m = m.replace(/(?<![A-Za-z0-9_])\d+(?:[.,]\d+)*(?![A-Za-z0-9_])/g, '#');
      m = m.replace(/\s+/g, ' ').trim();
      var g = groups.get(m);
      if (!g) { g = { n: 0, first: n + 1, at: [] }; groups.set(m, g); }
      g.n++; if (g.at.length < 5) g.at.push(n + 1);
    });
    var list = Array.from(groups.entries()).filter(function (e) {
      if (e[1].n < minCount) return false;
      if (!words.length) return true;
      var low = e[0].toLowerCase();
      return words.some(function (w) { return low.indexOf(w) >= 0; });
    });
    list.sort(opts.sort === 'order' ? function (a, b) { return a[1].first - b[1].first; } : function (a, b) { return b[1].n - a[1].n || a[1].first - b[1].first; });
    return { title: 'Log digest', columns: ['Line pattern', 'Times', 'First line', 'Lines (first 5)'],
      rows: list.map(function (e) { return [e[0], String(e[1].n), String(e[1].first), e[1].at.join(', ')]; }),
      notes: [nonBlank + ' non-blank line(s) became ' + groups.size + ' pattern(s); ' + list.length + ' shown.',
        'Masked: emails, dates, times, IDs (a letter and 6+ digits, SSN shapes, 7+ digit numbers)' + (opts.keepNumbers ? '.' : ', and other standalone numbers (#); codes like A04 keep their digits.'),
        'A reading aid, not a filter for sharing: names and any other free text pass through unmasked.'] };
  }

  // ---------- value shapes and rules ----------

  // A value reduced to its shape: digit 9, letter A (a for lower case when keepCase), other characters as they are.
  function shapeOf(v, opts) {
    opts = opts || {};
    var s = String(v).replace(/ /g, '␣');
    var out = '';
    for (var k = 0; k < s.length; k++) {
      var c = s.charAt(k);
      if (c >= '0' && c <= '9') out += '9';
      else if (c.toLowerCase() !== c.toUpperCase()) out += opts.keepCase && c === c.toLowerCase() ? 'a' : 'A';
      else out += c;
    }
    if (opts.collapseLetters) out = out.replace(/[Aa]{2,}/g, 'A+');
    if (out !== out.trim()) out = '"' + out + '"';
    return out.replace(/␣/g, '[nbsp]');
  }

  // Per column, how many values have each shape. Shows lengths, leading zeros and placeholders without showing values.
  function valueShapes(table, opts) {
    opts = opts || {};
    var top = opts.top == null ? 8 : opts.top, n = table.rows.length;
    var cols = opts.columns && opts.columns.length ? opts.columns : table.columns;
    var rows = [], totalShapes = 0;
    cols.forEach(function (name) {
      var i = colIndex(table, name), map = new Map();
      table.rows.forEach(function (r) { var k = isBlank(r[i]) ? '(blank)' : shapeOf(r[i], opts); map.set(k, (map.get(k) || 0) + 1); });
      var list = sortedCounts(map); totalShapes += list.length;
      var shown = top ? list.slice(0, top) : list;
      shown.forEach(function (e) {
        var note = e[0] === '(blank)' ? '' : /^-+$/.test(e[0]) ? 'only dashes (a placeholder?)' : e[0].charAt(0) === '"' ? 'spaces around' : /^9{2,}$/.test(e[0]) ? 'digits only (' + e[0].length + ')' : '';
        rows.push([name, e[0], String(e[1]), pct(e[1], n), note]);
      });
      if (top && list.length > top) {
        var rest = 0; list.slice(top).forEach(function (e) { rest += e[1]; });
        rows.push([name, '(' + (list.length - top) + ' other shapes)', String(rest), pct(rest, n), '']);
      }
    });
    return { title: 'Value shapes', columns: ['Column', 'Shape', 'Count', '%', 'Note'], rows: rows,
      notes: [cols.length + ' column(s), ' + totalShapes + ' shape(s) in ' + n + ' rows.',
        '9 = a digit, A = a letter' + (opts.keepCase ? ' (a = lower case)' : '') + (opts.collapseLetters ? ', A+ = a run of letters' : '') + '; other characters are shown as they are. "007" and "108" are both 999.',
        'Shapes show no values, but a free-text column still shows lengths: read it before sharing.'] };
  }

  var RULE_NAMES = 'required, number, integer, digits, between, length, max, pattern, in, ignore, unique';

  // Rules as text, one line per column: "Column: rule; rule". Blanks are checked only by "required".
  function parseRules(table, text) {
    var out = [];
    String(text || '').split(/\r?\n/).forEach(function (line, n) {
      var s = line.trim();
      if (!s || s.charAt(0) === '#') return;
      var at = s.indexOf(':');
      if (at < 1) throw new Error('Line ' + (n + 1) + ': write "Column: rule; rule".');
      var name = s.slice(0, at).trim();
      if (table.columns.indexOf(name) < 0) throw new Error('Line ' + (n + 1) + ': no column named "' + name + '".');
      var entry = { column: name, index: table.columns.indexOf(name), ignore: [], checks: [] };
      s.slice(at + 1).split(';').forEach(function (part) {
        var p = part.trim(); if (!p) return;
        var m = /^(\w+)\s*(.*)$/.exec(p), word = m[1].toLowerCase(), arg = m[2].trim(), fail = function (why) { throw new Error('Line ' + (n + 1) + ', "' + p + '": ' + why); };
        var list = function () { return arg.split(',').map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; }); };
        if (word === 'ignore') { if (!arg) fail('list the values to ignore, for example: ignore --, ---'); entry.ignore = entry.ignore.concat(list()); return; }
        var c = { label: p };
        if (word === 'required') c.test = null;
        else if (word === 'number') c.test = function (v) { return looksNumber(v); };
        else if (word === 'integer') c.test = function (v) { return /^[+-]?\d+$/.test(v.trim()); };
        else if (word === 'digits') c.test = function (v) { return /^\d+$/.test(v); };
        else if (word === 'between') {
          var tok = arg.replace(/\b(and|to)\b/gi, ' ').trim().split(/\s+/), rg = /^(-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)$/.exec(tok[0] || '');
          var b = (tok.length === 1 && rg ? [rg[1], rg[2]] : tok).map(Number);
          if (b.length !== 2 || isNaN(b[0]) || isNaN(b[1])) fail('write two numbers, for example: between 1 36');
          c.test = function (v) { if (!looksNumber(v)) return false; var x = toNumber(v); return x >= b[0] && x <= b[1]; };
        } else if (word === 'length' || word === 'max') {
          var l = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(arg);
          if (!l) fail('write a length or a range, for example: length 2 or length 1-30');
          var lo = word === 'max' ? 1 : +l[1], hi = l[2] ? +l[2] : +l[1];
          c.test = function (v) { return v.length >= lo && v.length <= hi; };
        } else if (word === 'pattern') {
          var re; try { re = new RegExp(arg); } catch (e) { fail('not a valid pattern (' + e.message + ')'); }
          c.test = function (v) { return re.test(v); };
        } else if (word === 'in') {
          var allowed = new Set(list()); if (!allowed.size) fail('list the allowed values, for example: in ST, DT');
          c.test = function (v) { return allowed.has(v); };
        } else if (word === 'unique') c.unique = true;
        else fail('unknown rule. Rules: ' + RULE_NAMES + '.');
        entry.checks.push(c);
      });
      out.push(entry);
    });
    if (!out.length) throw new Error('Write at least one rule, for example: Score: number; between 1 36');
    return out;
  }

  // Counts the rows that break each rule. Breaking values are shown as shapes unless opts.showValues.
  function rulesCheck(table, rulesText, opts) {
    opts = opts || {};
    var rules = parseRules(table, rulesText), n = table.rows.length, anyBad = new Set(), rows = [], notes = [];
    rules.forEach(function (rule) {
      var ignore = new Set(rule.ignore), ignored = 0, blanksN = 0;
      table.rows.forEach(function (r) { var v = r[rule.index]; if (isBlank(v)) blanksN++; else if (ignore.has(v.trim())) ignored++; });
      rule.checks.forEach(function (c) {
        var bad = new Map(), badRows = 0, checked = 0, times = new Map();
        if (c.unique) table.rows.forEach(function (r) { var v = r[rule.index]; if (!isBlank(v) && !ignore.has(v.trim())) times.set(v, (times.get(v) || 0) + 1); });
        table.rows.forEach(function (r, ri) {
          var v = r[rule.index], blank = isBlank(v);
          if (c.test === null) { checked++; if (blank) { badRows++; anyBad.add(ri); bad.set('(blank)', (bad.get('(blank)') || 0) + 1); } return; }
          if (blank || ignore.has(v.trim())) return;
          checked++;
          var ok = c.unique ? times.get(v) === 1 : c.test(v);
          if (!ok) { badRows++; anyBad.add(ri); var k = opts.showValues ? v : shapeOf(v); bad.set(k, (bad.get(k) || 0) + 1); }
        });
        var ex = sortedCounts(bad).slice(0, 5).map(function (e) { return e[0] + ' (' + e[1] + ')'; }).join('; ');
        rows.push([rule.column, c.label, String(checked), String(badRows), pct(badRows, checked), ex]);
      });
      if (ignored) notes.push(rule.column + ': ' + ignored + ' value(s) ignored (' + rule.ignore.join(', ') + ').');
      if (blanksN && !rule.checks.some(function (c) { return c.test === null; })) notes.push(rule.column + ': ' + blanksN + ' blank cell(s) not checked (add "required" to count them).');
    });
    notes.unshift(anyBad.size + ' of ' + n + ' rows break at least one rule.');
    notes.push(opts.showValues ? 'Breaking values are shown as they are: read them before sharing.' : 'Breaking values are shown as shapes (9 = digit, A = letter), not as values.');
    notes.push('Values are compared as they are, spaces and case included.');
    return { title: 'Rules check', columns: ['Column', 'Rule', 'Rows checked', 'Rows breaking', '%', opts.showValues ? 'Breaking values (first 5)' : 'Breaking shapes (first 5)'], rows: rows, notes: notes };
  }

  // A first draft of rules from the data itself, to edit to the real limits (for example the Banner column width).
  function draftRules(table) {
    var lines = ['# Drafted from this data: edit to the real limits before trusting it.'];
    table.columns.forEach(function (name, i) {
      var vals = column(table, i).filter(function (v) { return !isBlank(v); });
      if (!vals.length) { lines.push(name + ': '); return; }
      var cls = classify(column(table, i)), parts = [], lens = vals.map(function (v) { return v.length; });
      var lo = Math.min.apply(null, lens), hi = Math.max.apply(null, lens);
      if (vals.length === table.rows.length) parts.push('required');
      if (cls.kind === 'number') {
        var xs = vals.map(toNumber); parts.push('number'); parts.push('between ' + Math.min.apply(null, xs) + ' ' + Math.max.apply(null, xs));
      } else if (cls.kind.indexOf('code') === 0) { parts.push('digits'); parts.push('length ' + (lo === hi ? lo : lo + '-' + hi)); }
      else parts.push('length ' + (lo === hi ? lo : lo + '-' + hi));
      lines.push(name + ': ' + parts.join('; '));
    });
    return lines.join('\n');
  }

  // Sum of a number column per group (up to 3 group columns). With a key column, each key counts once per group:
  // a class printed on two rows of the same building and hour adds its students once.
  // Cells are read, never changed: "1,200" and "$5" are summed as numbers, blanks and text are counted and left out.
  function totals(table, groupColumns, valueColumn, opts) {
    opts = opts || {};
    var groups = (groupColumns || []).filter(Boolean);
    if (groups.length > 3) throw new Error('Group by at most 3 columns.');
    var gi = groups.map(function (c) { return colIndex(table, c); });
    var vi = valueColumn ? colIndex(table, valueColumn) : -1, ki = opts.key ? colIndex(table, opts.key) : -1;
    if (ki >= 0 && groups.indexOf(opts.key) >= 0) throw new Error('The key column cannot also be a group column.');
    var map = new Map(), order = [], blankValue = 0, textValue = 0, blankKey = 0, conflicts = 0, decimals = 0;
    var wholeKeys = new Map();
    var numberOf = function (v) {
      if (isBlank(v)) { blankValue++; return null; }
      if (!looksNumber(v)) { textValue++; return null; }
      var d = /\.(\d+)/.exec(v.trim()); if (d) decimals = Math.max(decimals, Math.min(4, d[1].length));
      return toNumber(v);
    };
    table.rows.forEach(function (r, rowNo) {
      var parts = gi.map(function (i) { return isBlank(r[i]) ? '' : r[i].trim(); });
      var gk = parts.join('\u0001'), g = map.get(gk);
      if (!g) { g = { parts: parts, rows: 0, keys: new Map(), sum: 0, valued: 0 }; map.set(gk, g); order.push(gk); }
      g.rows++;
      var key = ki >= 0 ? (isBlank(r[ki]) ? null : r[ki].trim()) : null;
      if (ki >= 0 && key === null) { blankKey++; key = '\u0000row' + rowNo; }
      var raw = vi >= 0 ? r[vi] : null;
      if (ki >= 0) {
        if (g.keys.has(key)) { if (vi >= 0 && String(g.keys.get(key)).trim() !== String(raw).trim()) conflicts++; return; }
        g.keys.set(key, raw);
        if (!wholeKeys.has(key)) wholeKeys.set(key, raw);
      }
      if (vi >= 0) { var n = numberOf(raw); if (n !== null) { g.sum += n; g.valued++; } }
    });
    var fmt = function (x) { return decimals ? x.toFixed(decimals) : String(Math.round(x)); };
    var keyed = ki >= 0, summed = vi >= 0;
    var list = order.map(function (k) { return map.get(k); }).sort(function (a, b) {
      for (var j = 0; j < a.parts.length; j++) {
        var c = a.parts[j].localeCompare(b.parts[j], undefined, { numeric: true });
        if (c) return c;
      }
      return 0;
    });
    var grandSum = 0, grandRows = 0;
    list.forEach(function (g) { grandSum += g.sum; grandRows += g.rows; });
    var head = groups.length ? groups.slice() : ['Group'];
    head.push('Rows');
    if (keyed) head.push('Distinct ' + opts.key);
    if (summed) { head.push('Sum of ' + valueColumn); head.push('% of sum'); }
    var rows = list.map(function (g) {
      var line = groups.length ? g.parts.map(function (p) { return p === '' ? '(blank)' : p; }) : ['(all rows)'];
      line.push(String(g.rows));
      if (keyed) line.push(String(g.keys.size));
      if (summed) { line.push(fmt(g.sum)); line.push(pct(g.sum, grandSum)); }
      return line;
    });
    var pad = function (label) { var l = [label]; for (var j = 1; j < Math.max(1, groups.length); j++) l.push(''); return l; };
    var total = pad('Total of the groups');
    total.push(String(grandRows));
    if (keyed) { var ks = 0; list.forEach(function (g) { ks += g.keys.size; }); total.push(String(ks)); }
    if (summed) { total.push(fmt(grandSum)); total.push(grandSum ? '100%' : '0%'); }
    rows.push(total);
    var notes = [list.length + ' group(s) from ' + table.rows.length + ' rows.'];
    if (keyed) {
      var once = pad('Each ' + opts.key + ' once, whole table'), onceSum = 0, onceVal = 0;
      wholeKeys.forEach(function (raw) {
        if (!summed || isBlank(raw) || !looksNumber(raw)) return;
        onceSum += toNumber(raw); onceVal++;
      });
      once.push(String(table.rows.length)); once.push(String(wholeKeys.size));
      if (summed) { once.push(fmt(onceSum)); once.push(''); }
      rows.push(once);
      notes.push('Each ' + opts.key + ' is counted once per group' + (summed ? ', with the value of its first row' : '') + '. A key in two groups counts in both, so the total of the groups can be larger than the last line, which counts each key once in the whole table.');
      if (conflicts) notes.push(conflicts + ' row(s) repeat a key in the same group with a different ' + valueColumn + '; the first row\'s value was used.');
      if (blankKey) notes.push(blankKey + ' row(s) with a blank ' + opts.key + ' were each counted on their own.');
    }
    if (summed && (blankValue || textValue)) notes.push((blankValue ? blankValue + ' blank' : '') + (blankValue && textValue ? ' and ' : '') + (textValue ? textValue + ' text' : '') + ' value(s) in ' + valueColumn + ' left out of the sums.');
    return { title: 'Totals' + (summed ? ' of ' + valueColumn : '') + (groups.length ? ' by ' + groups.join(' + ') : ''), columns: head, rows: rows, notes: notes };
  }

  // Rows where one column compares to another in the same row: Enrolled > Capacity, End Date < Start Date.
  // Compared as numbers, dates or text; 'auto' reads it from the data (both columns numbers, then both dates).
  // Text compares only with = and <>, exactly, as Oracle does; values that differ only in spaces or case are counted.
  // The result lists sheet row numbers and the two values, nothing else from the row.
  var OPS = { '>': 1, '>=': 1, '<': 1, '<=': 1, '=': 1, '<>': 1 };
  var OP_ALIASES = { '==': '=', '!=': '<>', '≠': '<>', '≥': '>=', '≤': '<=', 'gt': '>', 'ge': '>=', 'lt': '<', 'le': '<=', 'eq': '=', 'ne': '<>',
    '&gt;': '>', '&gt;=': '>=', '&lt;': '<', '&lt;=': '<=', '&lt;&gt;': '<>' }; // HTML-escaped forms, as text copied from a web page can carry them
  function normalizeOp(op) {
    var o = String(op == null ? '' : op).trim(), a = OP_ALIASES[o.toLowerCase()];
    if (a) o = a;
    if (!OPS[o]) throw new Error('Unknown comparison "' + (op == null ? '' : op) + '". Use one of: >, >=, <, <=, =, <>.');
    return o;
  }
  var COMPARE_AS = ['auto', 'number', 'date', 'text'];

  function rowCompare(table, left, op, right, opts) {
    opts = opts || {};
    var o = normalizeOp(op), il = colIndex(table, left), ir = colIndex(table, right);
    if (il === ir) throw new Error('Pick two different columns.');
    var as = opts.as || 'auto', auto = as === 'auto';
    if (COMPARE_AS.indexOf(as) < 0) throw new Error('Compare as auto, number, date or text.');
    if (auto) {
      var both = 0, nums = 0, dts = 0;
      table.rows.forEach(function (r) {
        var a = r[il], b = r[ir];
        if (isBlank(a) || isBlank(b)) return;
        both++;
        if (looksNumber(a) && looksNumber(b)) nums++;
        else if (dateShape(a) && dateShape(b)) dts++;
      });
      // More than half the filled pairs decide; the rows that do not read that way are counted and reported.
      as = nums * 2 > both ? 'number' : dts * 2 > both ? 'date' : 'text';
    }
    if (as === 'text' && o !== '=' && o !== '<>') {
      throw new Error('These columns compare as text, and text compares only with = or <>. To use ' + o + ', compare as number or date.');
    }
    var fmt = as === 'date' ? detectDateFormat(table.rows.map(function (r) { return r[il]; }).concat(table.rows.map(function (r) { return r[ir]; }))) : null;
    var rows = [], yes = 0, compared = 0, blank = 0, unreadable = 0, looseOnly = 0;
    table.rows.forEach(function (r, i) {
      var a = r[il], b = r[ir], x, y, pa, pb;
      if (isBlank(a) || isBlank(b)) { blank++; return; }
      if (as === 'number') {
        if (!looksNumber(a) || !looksNumber(b)) { unreadable++; return; }
        x = toNumber(a); y = toNumber(b);
      } else if (as === 'date') {
        pa = parseDateAs(a, fmt.format); pb = parseDateAs(b, fmt.format);
        if (!pa || !pb) { unreadable++; return; }
        x = pa.key; y = pb.key;
      } else {
        x = a; y = b;
        if (a !== b && a.trim().toLowerCase() === b.trim().toLowerCase()) looseOnly++;
      }
      compared++;
      var hit = o === '>' ? x > y : o === '>=' ? x >= y : o === '<' ? x < y : o === '<=' ? x <= y : o === '=' ? x === y : x !== y;
      if (!hit) return;
      yes++;
      var line = [String(i + 2), a, b];
      if (as === 'number') line.push(String(+(x - y).toFixed(10)));
      else if (as === 'date') line.push(String(Math.round((Date.UTC(pa.y, pa.m - 1, pa.d) - Date.UTC(pb.y, pb.m - 1, pb.d)) / 86400000)));
      rows.push(line);
    });
    var head = ['Sheet row', left, right];
    if (as === 'number') head.push(left + ' minus ' + right);
    else if (as === 'date') head.push('Days from ' + right + ' to ' + left);
    var notes = [yes + ' of ' + compared + ' compared row(s) have ' + left + ' ' + o + ' ' + right + '.',
      'Compared as ' + (as === 'number' ? 'numbers' : as === 'date' ? 'dates' : 'text') + (auto ? ' (read from the data).' : '.')];
    if (blank) notes.push(blank + ' row(s) with a blank in ' + left + ' or ' + right + ' were not compared.');
    if (unreadable) notes.push(unreadable + ' row(s) where a value does not read as a ' + as + ' were not compared.');
    if (looseOnly) notes.push(looseOnly + ' row(s) differ only in spaces or case: as text they are different.');
    if (fmt && fmt.notes) notes = notes.concat(fmt.notes);
    notes.push('The result shows the sheet row and the two values, nothing else from the row.');
    return { title: 'Rows where ' + left + ' ' + o + ' ' + right, columns: head, rows: rows, notes: notes };
  }

  // Where the page may draw inline bars: one count or sum column over a run of rows, scaled to the largest value in
  // all those rows (not only the rows on screen). No bars when fewer than two rows have a number, when the largest
  // is 0, or when any value is below zero: a bar grown from one baseline cannot show a negative.
  function barFor(preset, r) {
    if (!r || !r.columns || !r.rows) return null;
    var cols = r.columns, n = r.rows.length, col = -1, from = 0, to = n;
    switch (preset) {
      case 'counts': case 'shapes': case 'share': col = cols.indexOf('Count'); break;
      case 'blanks': col = cols.indexOf('Blank'); break;
      case 'rules': col = cols.indexOf('Rows breaking'); break;
      case 'digest': col = cols.indexOf('Times'); break;
      case 'totals':
        col = cols.length - 2;
        r.rows.some(function (x, i) { if (x[0] === 'Total of the groups' || /^Each .+ once, whole table$/.test(x[0])) { to = i; return true; } return false; });
        break;
      case 'crosstab': col = cols.length - 1; to = n - 1; break;
      case 'dates':
        col = 1; from = -1;
        r.rows.some(function (x, i) { if (/^Month /.test(x[0])) { from = i; return true; } return false; });
        if (from < 0) return null;
        break;
      default: return null;
    }
    if (col < 0) return null;
    var max = 0, count = 0;
    for (var i = from; i < to; i++) {
      var v = r.rows[i][col];
      if (v == null || !looksNumber(String(v))) continue;
      var x = toNumber(String(v));
      if (x < 0) return null;
      count++;
      if (x > max) max = x;
    }
    if (count < 2 || max <= 0) return null;
    return { col: col, from: from, to: to, max: max };
  }

  // ---------- recipes ----------
  // A step is { preset, ...options } with column names, never data. A recipe is { name, columns, steps }.

  var STEP_NEEDS_B = { compare: 1, join: 1, vslist: 1 };
  var PRESET_IDS = ['profile', 'blanks', 'counts', 'duplicates', 'crosstab', 'totals', 'rowcompare', 'dirty', 'dates', 'shapes', 'rules',
    'compare', 'join', 'vslist', 'listsql', 'digest', 'share'];

  // A step's result, with where to draw bars when the preset has a count or sum column.
  function runStep(step, tableA, tableB, rawA) {
    var res = runPreset(step, tableA, tableB, rawA), bar = barFor((step || {}).preset, res);
    if (bar) res.bar = bar;
    return res;
  }

  function runPreset(step, tableA, tableB, rawA) {
    var s = step || {};
    if (STEP_NEEDS_B[s.preset] && !tableB) throw new Error('Paste or open Table B too.');
    switch (s.preset) {
      case 'profile': return profile(tableA);
      case 'blanks': return blanks(tableA);
      case 'counts': return counts(tableA, s.column, { top: s.top || 0, ignoreCase: !!s.ignoreCase });
      case 'duplicates': return duplicates(tableA, s.keys, { ignoreCase: !!s.ignoreCase });
      case 'crosstab': return crosstab(tableA, s.row, s.col);
      case 'totals': return totals(tableA, s.groups, s.value, { key: s.key });
      case 'rowcompare': return rowCompare(tableA, s.left, s.op, s.right, { as: s.as });
      case 'dirty': return dirty(tableA);
      case 'dates': return dates(tableA, s.column);
      case 'shapes': return valueShapes(tableA, { columns: s.columns, top: s.top == null ? 8 : s.top, keepCase: !!s.keepCase, collapseLetters: !!s.collapseLetters });
      case 'rules': return rulesCheck(tableA, s.rules, { showValues: !!s.showValues });
      case 'compare': return compare(tableA, tableB, s.keys);
      case 'join': return joinPreview(tableA, tableB, s.keysA, s.keysB);
      case 'vslist': return valuesVsList(tableA, s.column, tableB, s.listColumn, { ignoreCase: !!s.ignoreCase });
      case 'listsql': return listToSql(tableA, s.column, { sqlColumn: s.sqlColumn, quote: s.quote, form: s.form });
      case 'digest': return logDigest(rawA == null ? '' : rawA, { minCount: s.minCount || 1, keywords: s.keywords, sort: s.sort, keepNumbers: !!s.keepNumbers });
      case 'share': return shareCounts(tableA, s.columns, { minCount: Math.max(1, s.minCount || 10), allowPersonal: !!s.allowPersonal });
    }
    throw new Error('Unknown preset: ' + s.preset);
  }

  function joinNames(list) { return (list || []).join(' + '); }

  // The step in plain English, as the recipe list shows it.
  function describeStep(step) {
    var s = step || {}, ic = s.ignoreCase ? ', ignoring case' : '';
    switch (s.preset) {
      case 'profile': return 'Profile every column.';
      case 'blanks': return 'Count the blanks in every column.';
      case 'counts': return 'Count rows per value of ' + s.column + (s.top ? ', top ' + s.top : '') + ic + '.';
      case 'duplicates': return 'Find keys that repeat on ' + joinNames(s.keys) + ic + '.';
      case 'crosstab': return 'Cross-tab ' + s.row + ' by ' + s.col + '.';
      case 'rowcompare': return 'Rows where ' + s.left + ' ' + s.op + ' ' + s.right + (s.as && s.as !== 'auto' ? ', compared as ' + s.as : '') + '.';
      case 'totals': return (s.value ? 'Sum ' + s.value : 'Count rows') + (s.groups && s.groups.length ? ' by ' + joinNames(s.groups) : '') + (s.key ? ', each ' + s.key + ' once per group' : '') + '.';
      case 'dirty': return 'Look for dirty data in every column.';
      case 'dates': return 'Check the dates in ' + s.column + '.';
      case 'shapes': return 'Show the value shapes of ' + (s.columns && s.columns.length ? s.columns.join(', ') : 'every column') + '.';
      case 'rules':
        var lines = String(s.rules || '').split(/\r?\n/).filter(function (l) { return l.trim() && l.trim().charAt(0) !== '#'; });
        var cols = lines.map(function (l) { return l.split(':')[0].trim(); });
        return 'Check the rules for ' + cols.length + ' column(s): ' + cols.join(', ') + (s.showValues ? ' (breaking values shown).' : '.');
      case 'compare': return 'Compare Table A with Table B on ' + joinNames(s.keys) + '.';
      case 'join': return 'Preview the join ' + (s.keysA || []).map(function (k, j) { return 'A.' + k + ' = B.' + (s.keysB || [])[j]; }).join(' and ') + '.';
      case 'vslist': return 'Check ' + s.column + ' against the list in Table B column ' + s.listColumn + ic + '.';
      case 'listsql': return 'Turn ' + s.column + ' into ' + (s.form === 'lines' ? 'one value per line (Argos Memo).' : 'SQL IN lists.');
      case 'digest': return 'Digest the job log' + (s.keywords ? ', lines with ' + s.keywords : '') + (s.minCount > 1 ? ', patterns seen ' + s.minCount + '+ times' : '') + '.';
      case 'share': return 'Counts only of ' + (s.columns || []).join(', ') + ', folding values seen fewer than ' + (s.minCount || 10) + ' times.';
    }
    return 'Unknown step.';
  }

  // Columns a step names, to find the ones a new file lacks before running.
  function stepColumns(step) {
    var s = step || {}, out = [];
    ['column', 'row', 'col', 'value', 'key', 'left', 'right'].forEach(function (k) { if (s[k]) out.push(s[k]); });
    ['keys', 'keysA', 'columns', 'groups'].forEach(function (k) { if (s[k]) out = out.concat(s[k]); });
    if (s.preset === 'rules') String(s.rules || '').split(/\r?\n/).forEach(function (l) { var t = l.trim(); if (t && t.charAt(0) !== '#' && t.indexOf(':') > 0) out.push(t.slice(0, t.indexOf(':')).trim()); });
    return out;
  }

  // The layout the recipe was saved with against the file in hand.
  function compareLayout(expected, table) {
    var got = table.columns, missing = expected.filter(function (c) { return got.indexOf(c) < 0; }), extra = got.filter(function (c) { return expected.indexOf(c) < 0; });
    var common = expected.filter(function (c) { return got.indexOf(c) >= 0; }), gotCommon = got.filter(function (c) { return expected.indexOf(c) >= 0; });
    var moved = common.some(function (c, i) { return gotCommon[i] !== c; });
    return { same: !missing.length && !extra.length && !moved, missing: missing, extra: extra, moved: moved };
  }

  function makeStep(step) {
    var s = JSON.parse(JSON.stringify(step || {}));
    if (s.preset === 'share') delete s.allowPersonal; // the personal-data override is never saved
    if (s.preset === 'rowcompare' && s.op != null) s.op = normalizeOp(s.op); // != is stored as <>
    return s;
  }

  // A recipe can carry a note for whoever runs it: what is needed and what to send back. Plain text, at most 2,000
  // characters; a recipe without one has no "note" key at all, so older files read and write the same.
  var NOTE_MAX = 2000;
  function cleanNote(note, name) {
    if (note == null) return '';
    if (typeof note !== 'string') throw new Error('Recipe "' + name + '": the note must be text.');
    var t = note.replace(/\r\n?/g, '\n').trim();
    if (t.length > NOTE_MAX) throw new Error('Recipe "' + name + '": the note is longer than 2,000 characters.');
    return t;
  }
  function recipeObject(name, note, columns, steps) {
    var r = { name: name };
    if (note) r.note = note;
    r.columns = columns; r.steps = steps; r.version = 1;
    return r;
  }

  function makeRecipe(name, table, steps, note) {
    var n = String(name || '').trim();
    if (!n) throw new Error('Give the recipe a name.');
    if (!steps || !steps.length) throw new Error('Add at least one step.');
    return recipeObject(n, cleanNote(note, n), table ? table.columns.slice() : [], steps.map(makeStep));
  }

  // The options each preset reads. A recipe written by hand (or by an AI assistant) with a misspelled option would
  // otherwise run without it: {"preset":"totals","group":[...]} summed the whole table without a word.
  var STEP_OPTIONS = {
    profile: [], blanks: [], dirty: [],
    counts: ['column', 'top', 'ignoreCase'], duplicates: ['keys', 'ignoreCase'], crosstab: ['row', 'col'],
    totals: ['groups', 'value', 'key'], rowcompare: ['left', 'op', 'right', 'as'], dates: ['column'], shapes: ['columns', 'top', 'keepCase', 'collapseLetters'],
    rules: ['rules', 'showValues'], compare: ['keys'], join: ['keysA', 'keysB'], vslist: ['column', 'listColumn', 'ignoreCase'],
    listsql: ['column', 'sqlColumn', 'quote', 'form'], digest: ['minCount', 'keywords', 'sort', 'keepNumbers'],
    share: ['columns', 'minCount', 'allowPersonal']
  };
  function unknownOptions(s) {
    var known = STEP_OPTIONS[s.preset] || [];
    return Object.keys(s).filter(function (k) { return k !== 'preset' && known.indexOf(k) < 0; });
  }

  // Checks a recipe read from a file or from the browser's storage; returns a clean copy or throws.
  function checkRecipe(r) {
    if (!r || typeof r !== 'object' || typeof r.name !== 'string' || !r.name.trim()) throw new Error('A recipe needs a name.');
    if (!Array.isArray(r.steps) || !r.steps.length) throw new Error('Recipe "' + r.name + '" has no steps.');
    r.steps.forEach(function (s, i) {
      if (!s || PRESET_IDS.indexOf(s.preset) < 0) throw new Error('Recipe "' + r.name + '", step ' + (i + 1) + ': unknown preset.');
      var where = 'Recipe "' + r.name + '", step ' + (i + 1) + ' (' + s.preset + '): ';
      // AI assistants often nest the options; say how to write them instead of naming "options" as unknown.
      if (s.options && typeof s.options === 'object') throw new Error(where + 'put the options next to "preset", not inside "options". For example: {"preset": "' + s.preset + '"' + Object.keys(s.options).slice(0, 2).map(function (k) { return ', "' + k + '": ...'; }).join('') + '}.');
      if (s.preset === 'totals' && s.key && (s.groups || []).indexOf(s.key) >= 0) throw new Error(where + 'the key column (' + s.key + ') cannot also be one of the groups.');
      if (s.preset === 'rowcompare') {
        try { normalizeOp(s.op); } catch (e) { throw new Error(where + e.message); }
        if (s.as != null && COMPARE_AS.indexOf(s.as) < 0) throw new Error(where + '"as" is one of: ' + COMPARE_AS.join(', ') + '.');
      }
      var bad = unknownOptions(s);
      if (bad.length) throw new Error('Recipe "' + r.name + '", step ' + (i + 1) + ' (' + s.preset + '): unknown option' + (bad.length > 1 ? 's ' : ' ') + bad.join(', ') + '. It reads: ' + (STEP_OPTIONS[s.preset].join(', ') || 'no options') + '.');
    });
    if (r.columns && !Array.isArray(r.columns)) throw new Error('Recipe "' + r.name + '": columns must be a list.');
    return recipeObject(r.name.trim(), cleanNote(r.note, r.name), (r.columns || []).map(String), r.steps.map(makeStep));
  }

  // Reads an exported file: one recipe or a list of them.
  function parseRecipes(text) {
    var data;
    try { data = JSON.parse(String(text).replace(/^﻿/, '')); } catch (e) { throw new Error('Not a recipe file (the JSON does not parse).'); }
    var list = Array.isArray(data) ? data : data && Array.isArray(data.recipes) ? data.recipes : [data];
    return list.map(checkRecipe);
  }

  // Reads the browser's saved list one recipe at a time: a recipe this version cannot read is returned apart, as it
  // was stored, so the page can keep it instead of losing the whole list on the next save.
  function readSavedRecipes(text) {
    var data = JSON.parse(String(text).replace(/^\uFEFF/, ''));
    var list = Array.isArray(data) ? data : data && Array.isArray(data.recipes) ? data.recipes : [data];
    var good = [], bad = [];
    list.forEach(function (r) {
      try { good.push(checkRecipe(r)); }
      catch (e) { bad.push({ name: r && typeof r.name === 'string' ? r.name : '(no name)', error: e.message, raw: r }); }
    });
    return { recipes: good, unreadable: bad };
  }

  function exportRecipes(recipes) { return JSON.stringify({ kind: 'TablePresets recipes', recipes: recipes.map(checkRecipe) }, null, 2); }

  // Runs every step on the tables in hand. A step that fails is reported and the rest still run.
  function runRecipe(recipe, tableA, tableB, rawA) {
    var r = checkRecipe(recipe), layout = r.columns.length ? compareLayout(r.columns, tableA) : null, steps = [];
    r.steps.forEach(function (s, i) {
      var cols = s.preset === 'digest' ? [] : stepColumns(s).filter(function (c) { return tableA.columns.indexOf(c) < 0; });
      if (STEP_NEEDS_B[s.preset] && !tableB) steps.push({ n: i + 1, text: describeStep(s), status: 'skipped', finding: 'Needs Table B.' });
      else if (cols.length) steps.push({ n: i + 1, text: describeStep(s), status: 'skipped', finding: 'Column(s) not in this file: ' + cols.join(', ') + '.' });
      else {
        try { var res = runStep(s, tableA, tableB, rawA); res.preset = s.preset; steps.push({ n: i + 1, text: describeStep(s), status: 'ran', finding: res.notes[0] || '', result: res }); }
        catch (e) { steps.push({ n: i + 1, text: describeStep(s), status: 'error', finding: e.message }); }
      }
    });
    var notes = [], ran = steps.filter(function (x) { return x.status === 'ran'; }).length;
    if (r.note) notes.push('Note from the recipe: ' + r.note);
    notes.push(ran + ' of ' + steps.length + ' step(s) ran on ' + tableA.rows.length + ' rows.');
    if (layout && layout.same) notes.push('Same columns, in the same order, as when the recipe was saved.');
    else if (layout) {
      if (layout.missing.length) notes.push('Columns missing since the recipe was saved: ' + layout.missing.join(', ') + '.');
      if (layout.extra.length) notes.push('New columns not in the saved layout: ' + layout.extra.join(', ') + '.');
      if (layout.moved) notes.push('Some columns are in a different order than when the recipe was saved.');
    }
    return { title: 'Recipe: ' + r.name, columns: ['Step', 'What it does', 'Status', 'Finding'],
      rows: steps.map(function (x) { return [String(x.n), x.text, x.status, x.finding]; }), notes: notes, layout: layout,
      steps: steps.filter(function (x) { return x.result; }).map(function (x) { var c = x.result; c.stepNo = x.n; return c; }) };
  }

  // ---------- output ----------

  function toTsv(result) {
    var esc = function (v) { v = v == null ? '' : String(v); return /[\t\r\n"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var lines = [result.columns.map(esc).join('\t')];
    result.rows.forEach(function (r) { lines.push(r.map(esc).join('\t')); });
    return lines.join('\r\n');
  }

  return {
    parseDelimited: parseDelimited, detectDelimiter: detectDelimiter, toTable: toTable, parseTable: parseTable,
    detectDateFormat: detectDateFormat, parseDateAs: parseDateAs, looksPersonal: looksPersonal,
    profile: profile, blanks: blanks, counts: counts, duplicates: duplicates, crosstab: crosstab, totals: totals,
    dirty: dirty, dates: dates, compare: compare, shareCounts: shareCounts, toTsv: toTsv,
    listToSql: listToSql, valuesVsList: valuesVsList, joinPreview: joinPreview, logDigest: logDigest,
    shapeOf: shapeOf, valueShapes: valueShapes, rulesCheck: rulesCheck, draftRules: draftRules,
    rowCompare: rowCompare, normalizeOp: normalizeOp, barFor: barFor,
    runStep: runStep, describeStep: describeStep, compareLayout: compareLayout, makeRecipe: makeRecipe,
    checkRecipe: checkRecipe, parseRecipes: parseRecipes, readSavedRecipes: readSavedRecipes, exportRecipes: exportRecipes, runRecipe: runRecipe,
    STEP_OPTIONS: STEP_OPTIONS
  };
});
