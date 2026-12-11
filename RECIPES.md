# Writing recipes

**[Leer en español](RECIPES.es.md)**

A **preset** is one way of looking at a table: Profile, Duplicates, Totals by group, and so on. Presets are built
into the page. A new preset means changing `presets.js`.

A **recipe** is a list of presets with their options, saved under a name, to run again on the next file. Anyone can
write one; it is a small JSON file. A recipe never holds the table's rows. It holds column names, options, rule
text, and an optional note for whoever runs it.

This guide covers:

- [Send the analysis, not the data](#send-the-analysis-not-the-data)
- [Make a recipe in the page](#make-a-recipe-in-the-page)
- [The file format](#the-file-format)
- [Options for each preset](#options-for-each-preset)
- [Rules check syntax](#rules-check-syntax)
- [What the page checks when it reads a recipe](#what-the-page-checks-when-it-reads-a-recipe)
- [Ask an AI assistant to draft one](#ask-an-ai-assistant-to-draft-one)
- [What a result shows](#what-a-result-shows)
- [Examples](#examples)

## Send the analysis, not the data

The usual way to check someone else's file is to ask for the file. With a recipe, the file stays where it is:

1. You make the recipe on invented data or on your own copy, write a note, and press **Export**. You get a
   `.recipe.json` file.
2. You send that file to the person who has the data.
3. They open `index.html`, press **Import...**, open their CSV or paste from Excel, and press **Run recipe**.
4. They read the result and send back only the result (**Copy result** or **Download CSV**), not the file.

The note travels inside the recipe. It shows as soon as the recipe is picked, before anything runs, and again at
the top of the result. Use it to say what file to open and what to send back.

The person running it needs nothing installed and no account; the page works offline.

## Make a recipe in the page

This is the easiest way, and the page checks every step as you add it.

1. Paste or open a table (the sample buttons load invented tables).
2. Pick a preset, set its options, and press **Add to recipe**. The step appears in plain English under
   "New recipe". Repeat for each step.
3. Type a note (optional) and a name, then press **Save recipe**. It is kept in this browser.
4. Press **Export** to get the file.

A step is added only if it runs on the table in front of you, so a recipe made this way has no misspelled column
names.

## The file format

```json
{
  "kind": "TablePresets recipes",
  "recipes": [
    {
      "name": "Weekly sections check",
      "note": "Run this on the weekly sections export. Send back only the result.",
      "columns": ["Term", "CRN", "Campus", "Status", "Enrolled"],
      "steps": [
        { "preset": "duplicates", "keys": ["Term", "CRN"] },
        { "preset": "totals", "groups": ["Campus"], "value": "Enrolled", "key": "CRN" },
        { "preset": "crosstab", "row": "Campus", "col": "Status" }
      ],
      "version": 1
    }
  ]
}
```

| Field | Required | What it is |
|---|---|---|
| `kind` | no | `"TablePresets recipes"` in exported files |
| `recipes` | yes, in a file of several | A list of recipes. A file can also hold a single recipe object, or a plain list |
| `name` | yes | Shown in the recipe list. Importing a recipe with the same name replaces the old one |
| `note` | no | Plain text for whoever runs it, up to 2,000 characters. Line breaks are kept |
| `columns` | no | The columns of the table the recipe was made on. When the file in hand differs (missing, extra or moved columns), the run says so |
| `steps` | yes, at least one | Each step is `{ "preset": "<id>", ...options }` |
| `version` | no | Always `1` for now |

Column names are matched exactly, including case and spaces. A step whose columns are not in the file is skipped,
with the reason, and the other steps still run.

## Options for each preset

Options left out take the default shown. Three presets need a second table (Table B); when it is missing, the run
skips that step and says so.

| Preset (id) | Options | Default |
|---|---|---|
| Profile (`profile`) | none | |
| Blanks (`blanks`) | none | |
| Dirty data (`dirty`) | none | |
| Counts (`counts`) | `column` (text, required); `top` (number, 0 = all); `ignoreCase` (true/false) | `top` 0, `ignoreCase` false |
| Duplicates (`duplicates`) | `keys` (list of columns, required); `ignoreCase` | `ignoreCase` false |
| Cross-tab (`crosstab`) | `row` (column, required); `col` (column, required) | |
| Totals by group (`totals`) | `groups` (list of up to 3 columns); `value` (number column, required); `key` (column counted once per group; not one of the groups) | no groups = one line for the whole table; no key = every row adds |
| Compare two columns (`rowcompare`) | `left` (column, required); `op` (`>`, `>=`, `<`, `<=`, `=`, `<>`; `!=` and `==` are read as `<>` and `=`); `right` (column, required); `as` (`auto`, `number`, `date`, `text`; text takes only `=` and `<>`) | `as` auto |
| Dates (`dates`) | `column` (required) | |
| Value shapes (`shapes`) | `columns` (list; empty = all); `top` (shapes listed per column); `keepCase` (`a` for lower case); `collapseLetters` (a run of letters as `A+`) | `top` 8, others false |
| Rules check (`rules`) | `rules` (text, see below); `showValues` (true to show breaking values instead of their shapes) | `showValues` false |
| Compare A and B (`compare`) | `keys` (list of columns in both tables). Needs Table B | |
| Join preview (`join`) | `keysA` (list, Table A); `keysB` (list, Table B, same length and order). Needs Table B | |
| Values against a list (`vslist`) | `column` (Table A); `listColumn` (Table B); `ignoreCase`. Needs Table B | `ignoreCase` false |
| List to SQL (`listsql`) | `column` (required); `sqlColumn` (name to write in the SQL); `quote` (`always`, `never`, `auto`); `form` (`in` for IN lists of 1,000, `lines` for one value per line) | `quote` always, `form` in |
| Log digest (`digest`) | `minCount` (show patterns seen at least this many times); `keywords` (comma-separated; only lines with one of them); `sort` (`count` or `order`); `keepNumbers` (true to leave numbers unmasked) | `minCount` 1, `sort` count |
| Counts only, to share (`share`) | `columns` (list, required); `minCount` (values seen fewer times are folded) | `minCount` 10 |

The "may identify a person" override of **Counts only, to share** is never saved in a recipe. Whoever runs it has
to tick it on their own screen.

## Rules check syntax

One line per column: the column name, a colon, then rules separated by semicolons. Lines starting with `#` are
comments.

```
# Score file rules
Ref: required; unique; pattern ^T\d{4}$
English: required; digits; length 1-2; between 1 36
Science: ignore --; digits; between 1 36
Test Loc: in ST, DT, I, R, RP
```

| Rule | Meaning |
|---|---|
| `required` | Not blank |
| `number` | A number (`1,200` and `-3.5` count) |
| `integer` | A whole number |
| `digits` | Only the digits 0 to 9 |
| `between 1 36` | A number from 1 to 36 |
| `length 2` or `length 1-30` | Exact length or a range |
| `max 30` | At most 30 characters |
| `pattern ^T\d{4}$` | Matches a regular expression |
| `in A, B, C` | One of the listed values |
| `unique` | Appears once in the column |
| `ignore --, ---` | Values treated as "no value" (placeholders) |

Inside JSON, a backslash is written twice: `"Ref: pattern ^T\\d{4}$"`, and line breaks are `\n`. That is the
main reason to write rules in the page and export them, rather than by hand. **Draft rules from this data**
writes a first version from the table in front of you.

## What the page checks when it reads a recipe

When a recipe is imported (or read back from the browser), the page refuses it, and says why, if:

- the JSON does not parse;
- a recipe has no name or no steps;
- a step names a preset that does not exist;
- a step puts its options inside an `"options"` object instead of next to `"preset"`;
- a Totals by group step uses its key column as one of the groups;
- a step has an option that preset does not read. A misspelling such as `"group"` for `"groups"` is named in the
  message, with the options the preset does read. Without this check, the step would run without the option and
  give a different answer without a word;
- the note is not text or is longer than 2,000 characters.

What it cannot check is whether the steps are the right questions. After importing, run it once on a sample
and read the steps in plain English (the run shows one line per step), then compare them with what you meant.

## Ask an AI assistant to draft one

An AI assistant you already use can draft a recipe. Give it the column names and what you want to know. **Do not
paste rows.** The recipe needs only the header line, and the rows are the part that should stay with you.

A prompt to start from:

```
Write a Table Presets recipe (JSON) for a table with these columns:
<paste the header line only, no rows>

What I want to know:
- <for example: which Term + CRN repeat>
- <for example: students per campus, each CRN counted once>
- <for example: which campus codes are not in my list>

Use only these presets and options:
<paste the "Options for each preset" table from RECIPES.md, and the "Rules check syntax" section if you
want rule checks>

Write it as {"kind": "TablePresets recipes", "recipes": [ ... ]} with name, note, columns and steps.
Each step is one object with "preset" and its options side by side, for example:
{"preset": "totals", "groups": ["Campus"], "value": "Enrolled", "key": "CRN"}
Use column names exactly as written above. If a question cannot be answered with these presets, say so in the
note instead of forcing a step. Put a short note saying what file to open and what to send back.
```

Then save the answer as `something.recipe.json`, import it, and read the plain-English steps. If the page refuses
it, give the message back to the assistant; the message names the step and the option.

## What a result shows

A recipe holds no rows, but a result is made from the rows, and many presets show values from the file:

- **Duplicates** shows the repeated keys and their sheet row numbers.
- **Counts**, **Cross-tab** and **Totals by group** show the values of the columns they group on.
- **Profile** shows each column's minimum, maximum and most common values.
- **Compare A and B** shows keys, and the old and new value of each changed column.
- **Values against a list** shows the values that are not in the list.
- **Join preview** shows up to 10 example keys with no match.
- **Compare two columns** shows the sheet row and the two compared values of each row that matches.
- **Dates** shows the earliest and latest date.
- **Dirty data** shows sheet row numbers, not values.
- **Log digest** masks emails, dates, times, IDs and numbers, but not names.

Three presets are built to keep rows and identities out. **Counts only, to share** shows only the columns you pick,
as values with their counts; columns that look like names or IDs are withheld and small counts are folded.
**Value shapes** and **Rules check** (without "show values") show shapes such as `999` instead of values. Even
those are labeled "counts only", not "safe".

So "send back only the result" is safer than sending the file, and it is still not anonymous by itself. If the
result is going to someone who should not see the rows, build the recipe from those three presets, and read the
result before sending it.

## Examples

The `examples/` folder holds five recipes made on the invented tables in the page. Load the table with the sample
button, import the recipe, and run it.

| File | Sample button | What it does |
|---|---|---|
| `weekly-sections-check.recipe.json` | Course sections | Repeated Term + CRN, dirty data, start dates, students per campus (each CRN once), campus by status, sections with Enrolled over Capacity |
| `score-file-before-load.recipe.json` | Invented test scores | Rules check before a load, value shapes of three columns, repeated Ref |
| `counts-to-share.recipe.json` | Invented roster | Counts of Program, Status and Campus only, small counts folded |
| `before-and-after.recipe.json` | Sections, before and after | Keys only in one copy, and which columns changed |
| `codes-against-a-list.recipe.json` | Campus against a list | Campus values missing from the list, near misses, list entries never used |

The tests run each example on its table, so a change that breaks one shows up in CI.
