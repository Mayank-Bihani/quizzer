# `fixtures/bank/cat-pyq-dilr-2000-2005/` provenance

DILR (Data Interpretation + Logical Reasoning) content from the six CAT papers of 2000–2005 — the
companion to `fixtures/bank/cat-pyq-2000-2001-2003-2005/`, which covered the **Verbal** half of the
same papers and deliberately left Quant and DILR untouched. This fixture is **DILR-only**; Quant was
again not touched.

**Status: in progress.** CAT 2004 is complete and validated. The remaining five papers (2000, 2001,
2003-Leaked, 2003-Retest, 2005) are extracted-but-not-yet-transcribed — see "Remaining work".

## Sourcing

Same publisher and same URL pattern as the Verbal fixture: **Bodhee Prep**,
`https://bodheeprep.com/wp-content/uploads/2021/01/CAT-<id>-Question-Paper-with-Solution.pdf`,
fetched 2026-10-07. Each PDF presents itself as the actual CAT paper for that year plus an answer key
and per-question explanations. Converted with `pdftotext -layout` and read directly as text — no OCR,
no vision step, no re-typing, no paraphrasing of set material or question text.

CAT 2003's two papers (Leaked and Retest) are both shipped as genuinely distinct CAT-2003 content,
for the same reasons the Verbal fixture gives.

## Extraction method

Three different mechanisms, because the source stores the three parts differently:

| Part | How it is recovered |
|---|---|
| Set material + question text | `pdftotext -layout` — preserves table structure |
| Correct answer | the paper's own answer-key grid; source options are numbered `1-4`, mapped to `A-D` |
| Explanations | **per-column crops** (`-x 0 -W 272` / `-x 268 -W 272`), because the solutions pages are two-column and `-layout` alone interleaves the two columns onto single lines |

**Tables are parsed by column position, not by eye.** Header labels in these PDFs are *not* aligned
with their data columns (CAT 2004's grade table puts `Strategy` at character 55 while its data sits
at 64), so column boundaries are derived by clustering the character positions of the data values and
splitting at the gaps. The parse is then cross-checked against facts the paper states independently —
for the grade table, Nisha's grades reproduce the paper's own worked example of `(6+2+4+6+0)/5 = 3.6`,
and Gowri/Preeti/Utkarsh's derived grades each match the official answer key.

### Encoding: why there are no markdown tables

`MathText` (`web/src/components/MathText.tsx`) renders `$...$` spans as KaTeX and **everything else as
plain text** — there is no markdown renderer anywhere in `web/`. A markdown table in `body_md` would
display as literal pipe characters. `.passage__body` does set `white-space:pre-wrap`
(`web/src/styles/app.css:76`) so newlines and spacing survive, but its font is `var(--font-ui)`
(proportional, via `--type-stem`), so space-aligned columns would not line up either.

Every table is therefore encoded as **one labelled line per record** —
`Germany — Games Played: 2, Won: 2, ... Points: 6` — which is lossless, unambiguous, and renders
correctly in a proportional font. Charts whose data labels survive extraction are encoded the same
way (see below); nothing is left to the reader to infer from a picture.

### Charts reconstructed as data, not images

Where a bar/line chart's data labels survive extraction, the series are written out as text rather
than shipped as an image — no R2 upload, and the values stay searchable. CAT 2004's mixer-grinder
chart became `Purana — 1995: 120, ... 2000: 236` / `Naya — 1995: 0, ... 2000: 134`. The series-to-year
mapping was **verified against the answer key before being trusted**: Q13 computes from it as
`124 = 80 + P − 6 ⇒ P = 50`, which is the key's stated option (2).

## Explanations

The source stores DILR explanations in two shapes, and both are carried across:

- **Computational sets** get per-question reasoning (`13. 2  Number of Naya mixer-grinders disposed
  off in 1999 = 20% of 30 = 6 ...`).
- **Logic-puzzle sets** get a single shared worked solution headed `For questions 9 to 12:` followed by
  bare answer letters per question.

For a shared solution, the set-level reasoning is stored on **each** member question, since
`questions.explanation_md` is per-question and `NOT NULL` and passages carry no explanation field.
Nothing was fabricated: where the source states no reasoning at all, that is recorded rather than
invented, and `src/core/csv.ts` requires a non-empty explanation on this branch, so such a question
cannot be shipped silently blank.

Where the source itself flags a problem with its own data, that note is carried into the explanation
verbatim — CAT 2004 Q37-38 ship with the publisher's statement that the round 4/5 data set "appears to
be inconsistent", which is why both answers are "Cannot be determined".

## Set-size findings (why this fixture exists now)

`GROUP_MAX_SIZE` was raised 5 → 8 on 2026-10-07 to admit older papers. For **DILR specifically that
raise barely matters**: across all six papers the largest DILR set is **6**, so only 3 sets use the new
headroom. The binding constraint is the `GROUP_MIN_SIZE = 4` **floor**.

Measured across all 81 set-style direction blocks in the six papers:

| Set size | Sets | Status |
|---:|---:|---|
| 1 | 1 | below floor |
| 2 | 18 | below floor |
| 3 | 28 | below floor |
| 4 | 26 | admissible |
| 5 | 5 | admissible |
| 6 | 3 | admissible (needs the raise) |

- **Admissible at 4-8:** 34 sets / 147 questions — less `2001 Q51-55`, which the Verbal fixture
  already imported as `Word Usage`, giving **33 sets / 142 questions**.
- **Below the floor:** 47 sets / 121 questions. Old CAT DILR was simply built in 2-3 question sets.

These are **not** dropped from the pull. Import is all-or-nothing — one undersized group makes
`parseBankCsv` error and `src/routes/bank.ts:208` rejects the entire CSV — so they cannot sit in the
importable file, and there is no "present but hidden" state for a question (the `questions` table has
no `active`/`retired` column; anything unused is eligible for auto-draw). They are therefore extracted
into a separate holding CSV that is never imported, so lowering `GROUP_MIN_SIZE` later needs no
re-scrape.

## Sets needing a figure

6 of the 33 admissible sets cannot be represented as text, because their data exists only in the
picture (axis ticks survive extraction; the plotted values do not):

| Set | Why |
|---|---|
| `2000 Q160-165` | variable-cost graph — axis ticks only, no plotted values |
| `2001 Q109-114` | two bar charts — no bar values, only axis ticks and category names |
| `2003-L Q54-57` | infant growth chart — four unlabelled lines |
| `2004 Q5-8` | income/expenditure **scatter plot** — the data points *are* the data, and the legend markers extract as empty `( )` |
| `2004 Q27-30` | three triangle diagrams carrying the runs scored |
| `2003-R Q147-150` | office-block plan — the corridor/corner geometry the constraints refer to |

The other 27 sets are text-complete; this includes every logic puzzle (cricket tournament, faculty
lounge, office allocation, UN conference, Olympics voting, NGO volunteers) and every real table.

## Totals so far

**CAT 2004 — complete.** 6 passages / 24 questions, all `type=lr`, all `format=mcq`, 4-option,
single-letter answer, every group exactly 4.

| Set | `passage_ref` | Topic | Source Qs |
|---|---|---|---|
| Scanned grade table | `cat-2004-dilr1-scanned-grades` | Tables | 1-4 |
| Homepage visitors | `cat-2004-dilr2-homepage-visitors` | Tables | 9-12 |
| Mixer-grinders | `cat-2004-dilr3-mixer-grinders` | Bar Graphs | 13-16 |
| CEO trait ranks | `cat-2004-dilr4-ceo-traits` | Tables | 17-20 |
| UN conference | `cat-2004-dilr5-un-conference` | Puzzles | 31-34 |
| World Cup hockey Pool A | `cat-2004-dilr6-hockey-pool-a` | Games and Tournaments | 35-38 |

CAT 2004's other two DILR sets are held back: `Q5-8` and `Q27-30` both need figures (above).
`Q21-26` is Data Sufficiency, which is standalone rather than set material and is out of this
fixture's scope.

`topic` reuses the DILR taxonomy already in production (`Tables`, `Bar Graphs`, `Puzzles`,
`Games and Tournaments`) so admins filtering by topic see one consistent vocabulary. `subtopic` is
`CAT <year>`, following the Verbal fixture's own convention. `difficulty` is this session's estimate,
not sourced — none of the PDFs grade difficulty, same caveat as the Verbal fixture.

## Known scraping-bug checks performed

- **`<sup>`/`<sub>` / raw MathJax**: not applicable — plain-text PDF extraction, no HTML. Confirmed 0
  occurrences of `<sup>`, `<sub>`, `\(`, `\)` in the shipped CSV.
- **Group completeness**: every shipped group has exactly the question count its
  `Directions for questions X to Y` block states. No question dropped to fit, no group padded — this
  is the failure mode that broke the 2IIM import three separate times, where structural validation
  passed every time.
- **Orphaned passages / dangling refs**: none — asserted in validation below.
- **5-option or free-text answers**: none encountered in DILR across these papers.
- **Mangled set operators**: `2001 Q147-150` renders `A ∩ B` as `A . B` in extraction and must be
  repaired when that set is transcribed. Flagged, not yet shipped.

## Validation

`cat-2004-dilr.csv` was parsed with this repo's actual `parseBankCsv` (`src/core/csv.ts`) via a
throwaway Vitest test (not committed) using Vite's `?raw` loader, mirroring the Verbal fixture's own
pattern. Result: **0 structural errors**, 6 passages, 24 questions, every group size in `{4}`, every
question carrying a `passage_ref` that resolves, every `correct` in `{A,B,C,D}`, every `explanation`
non-empty.

This confirms structural validity and answer-key transcription, **not** independent answer-key
correctness — the keys are Bodhee's, with the per-set cross-checks described under "Extraction
method". Treat as good-confidence single-primary-source transcription, same standing as the Verbal
fixture.

## Remaining work

- Transcribe the 27 remaining admissible sets: `2000` (7 sets), `2001` (4), `2003-L` (1), `2003-R` (7),
  `2005` (6), plus CAT 2004's 2 figure-dependent sets.
- Render the 6 figure-dependent sets' graphics and ship them with a companion `images/` ZIP.
- Extract the 47 below-floor sets into the holding CSV.

## Not touched

No D1/R2 writes, no `src/db/bank-import.ts` calls, no changes to production. Fixture-only, for review
before any import. The source PDFs themselves are deliberately **not** committed — they are
third-party copyrighted material, consistent with `.gitignore`'s existing exclusion of the CAT 2018
source PDFs.
