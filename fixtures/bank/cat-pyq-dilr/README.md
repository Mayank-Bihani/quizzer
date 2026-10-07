# `fixtures/bank/cat-pyq-dilr/` provenance

DILR (Data Interpretation + Logical Reasoning) sets from CAT past-year papers — the companion to
`fixtures/bank/cat-pyq-2000-2001-2003-2005/`, which covered the **Verbal** half of the 2000–2005
papers and deliberately left Quant and DILR untouched. This fixture is **DILR-only**; Quant was again
not touched.

**Status: CAT 2004 and CAT 2005 are complete and live in production.** CAT 2006 and 2007 are blocked
by a schema limit (see "Why 2006 and 2007 are not here"). CAT 2000–2003 is deferred.

## Sourcing

Same publisher and URL pattern as the Verbal fixture: **Bodhee Prep**,
`https://bodheeprep.com/wp-content/uploads/2021/01/CAT-<id>-Question-Paper-with-Solution.pdf`,
fetched 2026-10-07. Converted with `pdftotext -layout` and read directly as text — no OCR, no vision
step, no re-typing, no paraphrasing of set material or question text. Answer keys come from each
paper's own grid, where source options are numbered `1-4` and are mapped to `A-D`.

The source PDFs are deliberately **not** committed — third-party copyrighted material, consistent
with `.gitignore`'s existing exclusion of the CAT 2018 source PDFs. The derived CSVs are tracked
because the questions themselves are public past-year exam content.

## Answer keys cross-checked against an independent source

Bodhee is a single primary source, so its key was spot-checked against **Cracku**, which hosts its
own separate transcriptions of the same papers. Answers were *verified*, never re-derived — nothing
here was solved from scratch.

| Question | Cracku's answer | Bodhee key | Agree |
|---|---|---|---|
| 2005 Q71 | Venus Williams = (4) | 4 → D | yes |
| 2005 Q72 | Nadia Petrova = (3) | 3 → C | yes |
| 2005 Q73 | Anastasia Myskina = (1) | 1 → A | yes |
| 2005 Q74 | Kim Clijsters = (3) | 3 → C | yes |
| 2005 Q86 | "Truthful's lowest revenues are from UP" = (3) | 3 → C | yes |

Five checks across two different sets, all agreeing — which validates the option-number → letter
mapping, the step most likely to be silently off by one. CAT 2004's key was instead cross-checked
*internally*, against facts the paper states independently (see below).

## Extraction method

| Part | How it is recovered |
|---|---|
| Set material + question text | `pdftotext -layout` — preserves table structure |
| Correct answer | the paper's own answer-key grid, options `1-4` → `A-D` |
| Explanations | per-column crops (`-x 0 -W 272` / `-x 268 -W 272`); the solution pages are two-column and `-layout` alone interleaves both columns onto single lines |

**Tables are parsed by column position, not by eye.** Header labels in these PDFs are *not* aligned
with their data columns (CAT 2004's grade table puts `Strategy` at character 55 while its data sits at
64; CAT 2005's seed table is three side-by-side `Seed#`/`Name` column pairs). Boundaries are derived
by clustering the character positions of the data values and splitting at the gaps, then the parse is
cross-checked against something the paper asserts independently:

- CAT 2004's grade table reproduces the paper's own worked example, `Nisha = (6+2+4+6+0)/5 = 3.6`, and
  Gowri / Preeti / Utkarsh's derived grades each land on the official key.
- CAT 2005's seed table yields all 32 seeds with no gaps.

### Encoding: why there are no markdown tables

`MathText` (`web/src/components/MathText.tsx`) renders `$...$` spans as KaTeX and **everything else as
plain text** — there is no markdown renderer anywhere in `web/`, so a markdown table would display as
literal pipe characters. `.passage__body` does set `white-space:pre-wrap`
(`web/src/styles/app.css:76`) so newlines survive, but its font is `var(--font-ui)` via `--type-stem`
(proportional), so space-aligned columns would not line up either.

Every table is therefore encoded as **one labelled line per record** —
`UP — Firm A: 49, Firm B: 82, Firm C: 80, Firm D: 55` — lossless, unambiguous, and correct in a
proportional font. Stacked fractions in options are encoded as KaTeX: CAT 2005 Q75's `31 ¼ %`, which
extracts as a three-line mess, ships as `$31\frac{1}{4}\%$`.

### Charts reconstructed as data, not images

Where a chart's data labels survive extraction, the series are written out as text rather than shipped
as an image — no R2 upload, and the values stay searchable. CAT 2004's mixer-grinder chart became
`Purana — 1995: 120, ... 2000: 236` / `Naya — 1995: 0, ... 2000: 134`, and the series-to-year mapping
was **verified against the answer key before being trusted**: Q13 computes from it as
`124 = 80 + P − 6 ⇒ P = 50`, the key's stated option (2).

Charts whose plotted values do **not** survive are excluded rather than guessed — see "Excluded".

## Explanations

Not required: `src/core/csv.ts` no longer rejects a blank explanation, so a question with no stated
reasoning in the source ships blank instead of being dropped or invented.

CAT 2004's explanations were transcribed anyway, since they existed. The source stores them in two
shapes and both are carried across: computational sets get per-question reasoning, while
logic-puzzle sets get one shared worked solution headed `For questions 9 to 12:` plus bare answer
letters. A shared solution is stored on **each** member question, because `questions.explanation_md`
is per-question and passages carry no explanation field. Where the source flags a problem with its own
data that note is carried verbatim — CAT 2004 Q37-38 ship with the publisher's statement that the
round 4/5 data set "appears to be inconsistent", which is why both answers are "Cannot be determined".

CAT 2005 ships with blank explanations.

## Why 2006 and 2007 are not here

**CAT moved to five options in 2006, and this app's schema holds four.**
`questions.correct_option` is `CHECK (correct_option IN ('A','B','C','D'))` with columns
`option_a`–`option_d` only. Measured across the LRDI ranges:

| Paper | Options per question | Encodable |
|---|---|---|
| CAT 2004 | 4 | yes |
| CAT 2005 | 4 | yes |
| CAT 2006 | **5** | no |
| CAT 2007 | **5** | no |

This is the same wall that stranded 10 rows in the 2IIM import. The blocked content is real and
substantial — CAT 2006 has five clean 5-question sets (Q1-5, 6-10, 11-15, 16-20, 21-25) and CAT 2007
five more (Q26-29, 34-37, 38-41, 42-45, 46-50), about **46 questions** — so it is worth noting what
unblocking costs: SQLite cannot alter a `CHECK` constraint in place, so relaxing it needs a full table
drop/recreate on a 1,400-row table (migration `0004`'s own comment makes this point), plus `option_e`
through `csv.ts`, the contracts, grading, `chosenOption` validation in `unit-submission.ts`, and the
run UI.

## What shipped

**11 sets / 44 questions**, all `type=lr`, `format=mcq`, 4-option, single-letter answer, every set
exactly 4 questions, **0 images**.

| Paper | `passage_ref` | Topic | Source Qs |
|---|---|---|---|
| 2004 | `cat-2004-dilr1-scanned-grades` | Tables | 1-4 |
| 2004 | `cat-2004-dilr2-homepage-visitors` | Tables | 9-12 |
| 2004 | `cat-2004-dilr3-mixer-grinders` | Bar Graphs | 13-16 |
| 2004 | `cat-2004-dilr4-ceo-traits` | Tables | 17-20 |
| 2004 | `cat-2004-dilr5-un-conference` | Puzzles | 31-34 |
| 2004 | `cat-2004-dilr6-hockey-pool-a` | Games and Tournaments | 35-38 |
| 2005 | `cat-2005-dilr1-atp-seeds` | Games and Tournaments | 71-74 |
| 2005 | `cat-2005-dilr2-stockbroker-returns` | Caselets | 75-78 |
| 2005 | `cat-2005-dilr3-olympics-voting` | Caselets | 79-82 |
| 2005 | `cat-2005-dilr4-firm-revenue` | Tables | 83-86 |
| 2005 | `cat-2005-dilr5-ngo-volunteers` | Venn Diagrams | 87-90 |

`topic` reuses the DILR taxonomy already in production so admins filtering by topic see one
vocabulary. `subtopic` is `CAT <year>`, following the Verbal fixture's convention. `difficulty` is this
session's estimate, not sourced — no source PDF grades difficulty, same caveat as the Verbal fixture.

Two source typos were corrected in CAT 2005's seed table: `Al Sugiyama` → **Ai** Sugiyama and
`Anna-lena` → `Anna-Lena` Groenefeld. Both are real player names, neither affects any answer.

## Excluded

Sets held back, with the reason — none were padded, trimmed, or guessed:

| Set | Reason |
|---|---|
| 2005 Q61-64 | faculty-age bar chart: 16 values (4 areas × 4 years) overlap ambiguously in extraction; reconstructing them would be guesswork |
| 2004 Q5-8 | income/expenditure **scatter plot** — the data points *are* the data, and legend markers extract as empty `( )` |
| 2004 Q27-30 | three triangle diagrams carrying the runs scored |
| 2004 Q21-26, 2007 Q7-10 / Q30-33 | Data Sufficiency — standalone questions sharing only an instruction, not set material; out of this fixture's scope |
| 2006 + 2007 LRDI sets | 5-option (above) |

All five excluded figure/chart sets would need exactly one image each, so they remain shippable under
a one-image-per-set rule if the figures are ever rendered.

## Known scraping-bug checks performed

- **`<sup>`/`<sub>` / raw MathJax**: not applicable (plain-text PDF extraction, no HTML). Confirmed 0
  occurrences of `<sup>`, `<sub>`, `\(`, `\)`, `\[`, `\]` in both shipped CSVs.
- **Group completeness**: every shipped set has exactly the question count its
  `Directions for questions X to Y` block states. No question dropped to fit, no set padded — this is
  the failure mode that broke the 2IIM import three separate times while structural validation passed
  each time.
- **Grouping actually persisted**: verified in production, not just in the CSV — all 44 rows have a
  non-NULL `passage_id`, and all 11 sets have `group_position` exactly `1,2,3,4`. This is what makes a
  quiz draw pull whole sets instead of individual questions.
- **Options and answers**: 0 rows with a missing option, 0 rows with `correct_option` outside
  `{A,B,C,D}`, verified post-import in production.
- **Mangled operators**: `2001 Q147-150` renders `A ∩ B` as `A . B` in extraction and will need repair
  if 2000-2003 is ever resumed. Flagged, not shipped.

## Validation

Both CSVs were parsed with this repo's actual `parseBankCsv` (`src/core/csv.ts`) via a throwaway
Vitest test (not committed) using Vite's `?raw` loader, mirroring the Verbal fixture's pattern.
Result: **0 structural errors**, 11 passages, 44 questions, every set size 4, no standalone strays, all
options present, all answers in `{A,B,C,D}`, `group_position` contiguous `1..n` per set, 0 image
references.

This confirms structural validity and answer-key transcription — not independent answer-key
correctness beyond the Cracku checks above. Good-confidence single-primary-source transcription with
partial independent verification, same standing as the Verbal fixture.

## Pushed to production

Written directly to D1 by replicating `src/db/bank-import.ts`'s exact insert shape (no bank-import UI
exists in the deployed app), on 2026-10-07, tagged:

```
import_id = a7c3f1e8-5d24-4b69-9e03-2f8c61d47b05
```

Bank total went from 1,397 to **1,441** questions; drawable whole LRDI sets went from 79 to **90**.

Clean rollback for this entire import:

```sql
DELETE FROM questions WHERE import_id = 'a7c3f1e8-5d24-4b69-9e03-2f8c61d47b05';
DELETE FROM passages  WHERE import_id = 'a7c3f1e8-5d24-4b69-9e03-2f8c61d47b05';
```

Safe as long as none of these questions has been used in a quiz yet — check
`used_in_quiz_id IS NULL` before running it.
