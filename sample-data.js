/*
 * sample-data.js - invented tables for trying the presets. No real institution, person or record.
 * Built from a fixed seed, so every run shows the same rows.
 */
(function (root) {
  'use strict';
  var seed = 20261209;
  function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }

  var depts = ['MTH', 'ENG', 'BIO', 'ART', 'WLD', 'NUR', 'HIS', 'CHM', 'PSY', 'ACC'];
  var campuses = ['North', 'North', 'North', 'River', 'River', 'Downtown', 'Online', 'Online'];
  var modes = ['In person', 'In person', 'Online', 'Hybrid'];
  var statuses = ['Open', 'Open', 'Open', 'Closed', 'Cancelled'];

  function sections() {
    var rows = [['Term', 'CRN', 'Dept', 'Course', 'Campus', 'Mode', 'Status', 'Capacity', 'Enrolled', 'Start Date', 'Room']];
    for (var i = 0; i < 420; i++) {
      var dept = pick(depts), cap = pick([20, 24, 25, 30, 35, 40]);
      var term = pick(['202710', '202710', '202720', '202730']);
      var start = term === '202710' ? '08/' + pad(17 + Math.floor(rnd() * 10), 2) + '/2026'
        : term === '202720' ? '01/' + pad(19 + Math.floor(rnd() * 10), 2) + '/2027' : '05/' + pad(24 + Math.floor(rnd() * 6), 2) + '/2027';
      var campus = pick(campuses);
      rows.push([term, String(10000 + i), dept, dept + ' ' + (100 + Math.floor(rnd() * 180)), campus, campus === 'Online' ? 'Online' : pick(modes),
        pick(statuses), String(cap), String(Math.floor(rnd() * (cap + 3))), start,
        campus === 'Online' ? '' : (campus.charAt(0) + '-' + pad(Math.floor(rnd() * 240), 3))]);
    }
    // Planted problems, so every preset has something to find.
    rows[12][1] = rows[11][1]; rows[12][0] = rows[11][0];          // duplicate Term + CRN
    rows[40][1] = rows[39][1]; rows[40][0] = rows[39][0];
    rows[55][4] = 'North ';                                          // trailing space
    rows[56][4] = 'north';                                           // case variant
    rows[57][4] = 'River ';                                     // non-breaking space
    rows[70][7] = 'TBD';                                             // text in a number column
    rows[80][9] = '02/30/2027';                                      // impossible date
    rows[81][9] = '';                                                // blank date
    rows[90][10] = 'N-007'; rows[91][10] = 'N-7';                    // same room, written two ways
    rows[100][3] = 'MTH  101';                                       // double space
    return rows;
  }

  function sectionsUpdated(base) {
    var rows = base.map(function (r) { return r.slice(); });
    rows[3][6] = rows[3][6] === 'Open' ? 'Closed' : 'Open';
    rows[8][8] = String(+rows[8][8] + 4);
    rows[20][10] = 'N-101';
    rows.splice(30, 2);
    rows.push(['202730', '19001', 'NUR', 'NUR 210', 'North', 'In person', 'Open', '24', '0', '05/26/2027', 'N-118']);
    rows.push(['202730', '19002', 'WLD', 'WLD 120', 'River', 'Hybrid', 'Open', '20', '0', '05/27/2027', 'R-031']);
    return rows;
  }

  // Obviously invented people, to try the counts-only preset on a table that holds names and IDs.
  function roster() {
    var first = ['Alex', 'Sam', 'Jordan', 'Taylor', 'Casey', 'Riley', 'Morgan', 'Avery', 'Quinn', 'Rowan', 'Jamie', 'Drew'];
    var programs = ['Nursing', 'Nursing', 'Nursing', 'Welding', 'Welding', 'Accounting', 'Accounting', 'Psychology', 'Art', 'Undecided', 'Undecided', 'Fire Science', 'Aviation'];
    var rows = [['Sample ID', 'First Name', 'Last Name', 'Email', 'Program', 'Status', 'Campus', 'Credits']];
    for (var i = 0; i < 300; i++) {
      var fn = pick(first);
      rows.push(['S' + pad(100000 + i, 6), fn, 'Sample' + pad(i, 3), fn.toLowerCase() + '.sample' + pad(i, 3) + '@example.edu',
        pick(programs), pick(['Active', 'Active', 'Active', 'Inactive']), pick(campuses), String(3 * Math.floor(1 + rnd() * 5))]);
    }
    return rows;
  }

  function rooms() {
    var rows = [['Room', 'Building', 'Seats']];
    [['N', 'North Hall', 200], ['R', 'River Center', 240], ['D', 'Downtown Center', 240]].forEach(function (c) {
      for (var i = 0; i < c[2]; i++) rows.push([c[0] + '-' + pad(i, 3), c[1], String(pick([20, 24, 30, 40]))]);
    });
    rows.push(['D-010', 'Downtown Center', '35']);                  // the same room twice
    return rows;
  }

  function campusList() { return [['Campus'], ['North'], ['River'], ['Downtown'], ['Online'], ['East']]; }

  // An invented job log, shaped like a load job's output.
  function jobLog() {
    var out = ['Connected.', 'Starting DEMOLOAD (Release 1.0)', 'RUN SEQUENCE NUMBER: 1000123', 'Run date 12/09/2026 10:15:02',
      'Interface DEMO, file demo_20261209.csv', 'Reading first line (header record) and ignoring it.'];
    var kinds = ['GNDR value Male not in translation table', 'GNDR value Female not in translation table', 'TEIN value Full not in translation table',
      'Score A04 value -- not numeric', 'County 99999 not found'];
    for (var i = 1; i <= 40; i++) {
      out.push('Record ' + i + ' Z' + pad(i, 8) + ' read');
      if (rnd() < 0.7) out.push('  Record ' + i + ' Z' + pad(i, 8) + ': ' + pick(kinds));
    }
    out.push('Number of records read: 40', 'Records loaded: 40', 'Conversion errors: 28', 'demoload completed successfully',
      '112 lines written to demoload_1000123.lis', 'TOTAL EXECUTION TIME IN SECONDS: 2');
    return out.join('\r\n');
  }

  // Invented test-score rows: no names, no real people. Shaped like a score file with placeholders and planted problems.
  function scores() {
    var rows = [['Ref', 'Test Date', 'English', 'Math', 'Reading', 'Science', 'Composite', 'Sum', 'Test Loc']];
    for (var i = 0; i < 200; i++) {
      var e = 10 + Math.floor(rnd() * 25), m = 12 + Math.floor(rnd() * 23), r = 10 + Math.floor(rnd() * 26);
      var sci = rnd() < 0.12 ? '--' : String(11 + Math.floor(rnd() * 25));
      var comp = Math.round((e + m + r) / 3);
      rows.push(['T' + pad(i + 1, 4), pad(1 + Math.floor(rnd() * 12), 2) + '2026', String(e), String(m), String(r), sci, String(comp),
        sci === '--' ? '---' : String(e + m + r + (+sci)), pick(['', '', '', 'ST', 'ST', 'DT', 'RP'])]);
    }
    // Planted problems.
    rows[5][0] = rows[4][0];            // repeated Ref
    rows[9][3] = '037';                 // three digits with a leading zero
    rows[17][2] = '41';                 // out of range
    rows[23][4] = ' 24';                // space in front
    rows[31][6] = '';                   // blank composite
    rows[40][8] = 'XX';                 // unknown location
    rows[52][1] = '132026';             // month 13
    return rows;
  }
  var scoreRules = ['# Invented rules for the invented scores.', 'Ref: required; unique; pattern ^T\\d{4}$', 'Test Date: required; digits; length 6; pattern ^(0[1-9]|1[0-2])\\d{4}$',
    'English: required; digits; length 1-2; between 1 36', 'Math: required; digits; length 1-2; between 1 36', 'Reading: required; digits; length 1-2; between 1 36',
    'Science: ignore --; digits; between 1 36', 'Composite: required; between 1 36', 'Sum: ignore ---; digits; length 2-3', 'Test Loc: in ST, DT, I, R, RP'].join('\n');

  function toTsv(rows) { return rows.map(function (r) { return r.join('\t'); }).join('\r\n'); }

  var s = sections();
  root.SampleData = {
    sections: toTsv(s),
    sectionsUpdated: toTsv(sectionsUpdated(s)),
    roster: toTsv(roster()),
    rooms: toTsv(rooms()),
    campusList: toTsv(campusList()),
    jobLog: jobLog(),
    scores: toTsv(scores()),
    scoreRules: scoreRules
  };
})(typeof self !== 'undefined' ? self : this);
