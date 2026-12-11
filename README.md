# Table Presets

[![CI](https://github.com/peopleworks/TablePresets/actions/workflows/ci.yml/badge.svg)](https://github.com/peopleworks/TablePresets/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Dependencies](https://img.shields.io/badge/dependencies-zero-1e8a4c)](#repository-layout)
[![No AI, no upload](https://img.shields.io/badge/no_AI-no_upload-0e7490)](#privacy)

**[Leer en español](README.es.md)** · **[What it is, in one page](https://peopleworks.github.io/TablePresets/about.html)**

**Look at a table from several points of view with one click.** Paste cells from Excel or open a CSV, pick a
preset (duplicates, blanks, dirty data, totals by group, compare two versions...), and copy the result back into
Excel. One HTML page, nothing to install, no AI, and nothing leaves the computer.

Save the checks you run every week as a **recipe**, and send the recipe instead of asking for the file: the
person with the data runs it and sends back only the result.

**Created by Pedro Hernandez**, [PeopleWorks Services](https://peopleworksservices.com)

<img alt="Table Presets with the invented course sections loaded: Table A and the recipes on the left, the presets on the right, and Totals by group with a small bar beside each sum of Enrolled by Campus." src="assets/readme/tool.png" width="100%">

---

## Contents

- [Why this exists](#why-this-exists)
- [Quick start](#quick-start)
- [Presets](#presets)
- [Recipes: send the analysis, not the data](#recipes-send-the-analysis-not-the-data)
- [Privacy](#privacy)
- [Rules the code keeps](#rules-the-code-keeps)
- [Development](#development)
- [Roadmap](#roadmap)
- [Repository layout](#repository-layout)

## Why this exists

Anyone who works with exports knows the routine. A file arrives, and before using it you check the same things:
does a key repeat, which columns have gaps, is "North" also written "north ", do the totals tie out, what changed
since last week's copy. Excel can answer each question, with a pivot table here and a formula there, but it takes
many steps and the steps are not saved.

AI chat tools can answer them too, but you have to upload the data. Often the data is exactly what should not be
uploaded: people, grades, salaries, customers.

Table Presets is the small tool in between. The common questions are built in, each one a click away, the page
runs only in your browser, and a set of checks can be saved and shared without the data.

| You want to know... | By hand in Excel | With Table Presets |
|---|---|---|
| Which keys appear more than once | COUNTIF column, filter, sort | **Duplicates**, with sheet row numbers |
| Which values are the same thing written two ways | Eyes and luck | **Dirty data** finds spaces, case, hidden characters, lost leading zeros |
| What changed between two versions of a file | VLOOKUP both ways | **Compare A and B**: only in A, only in B, changed columns |
| Which rows have more enrolled than seats | A helper column with IF, then filter | **Compare two columns**: Enrolled > Capacity, with sheet rows |
| Whether a join will drop rows | Run it and count | **Join preview**: matches, dropped rows, fan-out, near misses |
| Counts you can send without the rows | Pivot table, then delete details | **Counts only, to share**: names and IDs withheld, small counts folded |

## Quick start

**Try it online: [peopleworks.github.io/TablePresets](https://peopleworks.github.io/TablePresets/).** It is the same
page, served by GitHub Pages; it runs in your browser and still sends nothing anywhere. To use it offline or on
a computer without internet:

1. Download the repository (**Code > Download ZIP**) and unzip it, or clone it.
2. Open `index.html` in Edge, Chrome or Firefox. It works from the file system; no server is needed.
3. Press one of the **Try it with invented data** buttons, pick a preset, and press **Run preset**.
4. Paste your own cells from Excel into Table A (or press **Open CSV...**). **Clear** empties a table for the next
   paste.
5. **Copy result** puts the result on the clipboard, ready to paste into Excel. **Download CSV** saves it as a file.

## Presets

Counts and sums (Counts, Totals by group, Cross-tab totals, Blanks, Dates per month, Value shapes, Rules check,
Log digest, Counts only) show a small bar beside each number, so the largest groups stand out at a glance. The
number stays in the cell, and Copy and Download carry the numbers only.

All the pictures here come from the invented tables in the page (the **Course sections** button).

| Totals by group: each CRN once per campus | Compare two columns: Enrolled > Capacity |
|---|---|
| <img alt="Totals of Enrolled by Campus: five campuses with a bar beside each sum, a Total of the groups line and an Each CRN once line." src="assets/result-bars.png"> | <img alt="Rows where Enrolled is greater than Capacity: 32 of 419 rows, each with its sheet row, the two values and the difference." src="assets/readme/compare-two-columns.png"> |
| **Dirty data: the same value written two ways** | **Dates: format, range and rows per month** |
| <img alt="Dirty data checks: double spaces, spaces around a value, a hidden character, a campus written two ways and text in a number column, each with its sheet rows." src="assets/readme/dirty-data.png"> | <img alt="Dates in Start Date: format M/D/Y, one blank, one invalid date, earliest and latest, and rows per month with a bar each." src="assets/readme/dates.png"> |

| Preset | What it answers |
|---|---|
| Profile | Each column: what it looks like, blanks, distinct values, min and max, leading zeros |
| Blanks | Which columns are incomplete, and how many rows have a gap |
| Counts | Rows per value of one column |
| Duplicates | Keys (one or more columns) that appear more than once, with sheet row numbers |
| Cross-tab | Counts of one column by another, with totals |
| Totals by group | A number summed per group (up to 3 group columns), with a key counted once per group, so a record printed on two rows of the same group adds once. A last line counts each key once in the whole table, for a tie-out |
| Compare two columns | Rows where one column is greater than, less than, equal to or different from another in the same row (Enrolled > Capacity, an end date before its start date), as numbers, dates or text. Shows the sheet row and the two values |
| Dirty data | Spaces, hidden characters, the same value written two ways, text in a number column, lost leading zeros |
| Dates | Format (ISO, M/D/Y, D/M/Y, Oracle DD-MON-YY), range, invalid dates, rows per month |
| Value shapes | Each value reduced to its shape (9 = digit, A = letter; `007` is `999`, `--` stays `--`), counted per column: lengths, leading zeros, spaces and placeholders without showing values |
| Rules check | Rules typed per column (`required`, `number`, `between 1 36`, `length 1-30`, `pattern`, `in A, B`, `unique`, `ignore --`...) and the rows that break each one. "Draft rules from this data" writes a first draft to edit |
| Compare A and B | Keys only in one table, and which columns changed |
| Join preview | Before writing a join: matches, rows an inner join drops without an error, fan-out, near misses |
| Values against a list | Values of a column missing from a list of valid values (a cross-walk, a code table), and list entries never used |
| List to SQL | A column as Oracle IN lists of 1,000 (ORA-01795), quoted when needed, or one value per line |
| Log digest | A job log or text report: emails, dates, times, IDs and numbers masked, repeated lines grouped and counted. Names are not masked |
| Counts only, to share | Picked columns as counts; columns that look like names or IDs withheld; small counts folded |

## Recipes: send the analysis, not the data

A recipe is a list of presets with their options, saved by name and run again on the next file, for example the
same export every Monday. Set up a preset, press **Add to recipe**, repeat, add a note if you like, name it, and
save. Each step is shown in plain English.

A recipe can be exported to a small `.recipe.json` file and imported on another computer. That opens a different
way of working:

1. You write the recipe once, with a note such as "Run this on the sections export and send me only the result".
2. You send the recipe file, not a request for the data.
3. The person who has the data opens the page, imports the recipe, opens their file, and presses **Run recipe**.
4. They send back the result, not the file.

<img alt="A recipe run on the invented sections: the note from the recipe on top, then six steps in plain English, each with a one-line finding." src="assets/recipe-run.png" width="100%">

A recipe keeps column names, options, rule text and the note; never the table's rows. A result, though, is made
from the rows, and many presets show values (repeated keys, group names, minimum and maximum). For a result without
rows or identities, use **Counts only, to share** (picked columns as counts), **Value shapes** and **Rules check**
(shapes instead of values), and read it before sending it.

**[RECIPES.md](RECIPES.md)** explains the file format, every option of every preset, the rules syntax, what each
result shows, and how to ask an AI assistant you already use to draft a recipe from the column names alone. The
[`examples/`](examples) folder holds five recipes that run on the invented tables in the page.

## Privacy

- **Nothing leaves the computer.** The page's Content Security Policy blocks every network connection
  (`connect-src 'none'`), and it loads no fonts, libraries or scripts from the web. You can check it by reading
  the `<meta>` line at the top of `index.html`, or by opening it with the network off.
- **No AI inside.** Every result comes from plain JavaScript you can read in `presets.js`.
- **Recipes are kept in this browser** (localStorage) until you export them. They never hold rows.
- **"Counts only" is not anonymization.** It is an allow list with small counts folded, labeled "counts only",
  not "safe". Read before sharing.
- The sample buttons load **invented** tables, built from a fixed seed. No real institution, person or record.

## Rules the code keeps

- Values are never converted. `007` stays `007`; types are reported, not applied.
- Day/month order is decided from the data, or reported as ambiguous. Two-digit years use Oracle's rule
  (00-49 = 2000s).
- "Counts only" is an allow list: nothing is used unless picked, a column whose name suggests personal data is
  withheld unless the user ticks the override, a column with more distinct values than half the rows is never
  listed, and values seen fewer than N times (default 10) are folded. The override is never saved in a recipe.
- A recipe with an option its preset does not read is refused, with the option named, instead of running
  without it.
- Pasted cells carry the displayed text only, so "number stored as text" cannot be seen from a paste.

## Development

No build step and no dependencies. All the logic is in `presets.js`, with no DOM and no network; it runs in the
browser (`window.TablePresets`) and in Node (`require('./presets.js')`).

```
node --test tests/presets.test.js
```

The tests (46, including one on 50,000 rows) cover every preset, recipes, the recipe checks, and each example
recipe against its invented table. CI runs them on every push.

To add a preset: a function in `presets.js`, its id in `PRESET_IDS`, its options in `STEP_OPTIONS`, a case in
`runStep` and `describeStep`, its form in `index.html` (`renderOpts` and `readStep`), a line in RECIPES.md, and
a test.

## Roadmap

- **Excel add-in**: the same `presets.js` in a task pane that reads the selected range and writes results to a
  new sheet. It can also see what a paste cannot: numbers stored as text, formulas, hidden rows, merged cells.
  Office add-ins must be served over HTTPS, so this step needs a host.
- **Outliers** (values far from the rest, by quartiles).
- Fixed-width text reports to columns; effective-dated rows (overlaps, gaps, current row); email lists.

Value shapes, the rules check and recipes were inspired by
[Squirrel](https://github.com/sudipto80/Squirrel), a .NET data library.

## Repository layout

```
index.html                 The page
about.html                 One-page introduction, English and Spanish (assets/: its two screenshots)
presets.js                 All the logic: presets, recipes, checks (no DOM, no network)
sample-data.js             Invented tables for the sample buttons
examples/                  Five recipes that run on the invented tables
RECIPES.md                 How to write recipes (also in Spanish: RECIPES.es.md)
tests/presets.test.js      Unit tests (node --test)
.github/workflows/ci.yml   Continuous integration
```

## License

[MIT](LICENSE), free to use, modify and distribute.

## Author

**Pedro Hernandez**, [PeopleWorks Services](https://peopleworksservices.com)

If Table Presets saves you a pivot table, a star on the repository helps others find it.
