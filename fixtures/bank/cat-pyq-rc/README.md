# `fixtures/bank/cat-pyq-rc/` provenance

**Scope note:** this fixture was originally scoped as "real CAT RC PYQs spanning 2002 to the
present," but the task was narrowed mid-session to **CAT 2002 only** — a single exam year, since
CAT 2002 was paper-based with one national sitting (no slot concept). Everything below concerns
CAT 2002 exclusively; no other years were researched or scraped for this fixture.

## Source

`https://bodheeprep.com/wp-content/uploads/2021/01/CAT-2002-Question-Paper-with-Solution.pdf`
(fetched 2026-09-29), a freely hosted PDF that presents itself as the actual CAT 2002 question
paper (labeled "CAT 2002 Actual Paper" immediately after the last question) together with an
official-style answer key and per-question explanations. Text was extracted with `pdftotext -layout`
and read directly — no OCR/vision step, no re-typing, no paraphrasing. Passage bodies, question
text, option text, correct answers, and explanations are all copied verbatim from this extraction
(explanations lightly reformatted only to expand the PDF's mid-sentence ellipses/line-wraps into
readable prose; no content was added, removed, or re-derived).

CAT 2002's Verbal Ability & Reading Comprehension section runs questions 111–150 of the paper's
Section III; questions 126–150 ("Directions for questions 126 to 150: Each of the five passages
given below is followed by questions.") are the five RC passages this fixture is built from.

## Cross-check against an independent source

Per the task brief's instruction not to blindly trust one site's answer key, two of this fixture's
questions (the two analogy/statement-selection questions on the "molecular engines" passage,
originally CAT-paper Q142 and Q143) were independently checked against
`questions.collegedunia.com`, which hosts the same passage tagged `"CAT 2002"` in its own metadata
(a second, independent transcription/answer-key source, not affiliated with Bodhee Prep). Both
answers matched exactly (Q142 → "A and B", Q143 → "A, B and C"). Collegedunia's own passage-text
transcription was also compared against Bodhee's for the first (history) passage and found to
contain OCR-quality errors ("wrote of empires. To them a fresh turn was lent from the rise of the
Mutiny" — a garbled, barely-parseable sentence) exactly where Bodhee's reads as clean, grammatical
prose ("were content with the glamour and drama of political history from Plassey to the Mutiny,
from Dupleix to the Sikhs"). This increased confidence that Bodhee's transcription, used verbatim
throughout this fixture, is the higher-fidelity of the two rather than the reverse — but it also
means the cross-check is answer-key corroboration (2 of 19 questions checked, 2/2 matched), not a
full independent re-transcription of all five passages. No disputed/contested answers were found
for any of the 19 included questions (the source PDF does mark one answer elsewhere in the same
paper, Q87 in the DI/QA section, as ambiguous with an asterisk — a signal the source is willing to
flag disputes rather than paper over them — but nothing in the 126–150 RC range carries that mark).

Given this is a single-source primary transcription with only a partial independent spot-check, and
the paper is 24 years old, treat the answer key as good-confidence rather than certain — consistent
with the task brief's guidance that pre-2010 papers carry more transcription risk than recent
official papers.

## Totals

- **4** passages, **19** questions (all `format=mcq`, 4 options, single-letter answer — CAT RC has
  always been non-TITA, and none of the 19 kept questions had a 5th option or free-text answer).
- Group sizes: 5, 4, 5, 5 — all within the importer's `GROUP_MIN_SIZE`/`GROUP_MAX_SIZE` (4–5) rule
  in `src/core/csv.ts`.
- Every `difficulty` value is this session's own reasonable estimate (easy/medium/hard), not
  sourced from the PDF, which does not grade question difficulty.
- Every question's `explanation` is the PDF's own stated reasoning, verbatim (compacted from its
  layout line-wraps); nothing was fabricated or re-derived independently.
- `subtopic` is set to `CAT 2002` for all 19 questions per the task brief's "reasonable RC
  sub-label" guidance — the source doesn't tag individual questions with a finer RC sub-category
  (Main Idea / Inference / etc.), and inventing one would be a fabricated attribute the source
  never asserted.

## Passages included

| `passage_ref` | Topic | Q range in source paper | Questions | Notes |
|---|---|---|---:|---|
| `cat-2002-rc1-indian-historiography` | Historiography of India (why Indian history keeps being rewritten) | 126–130 | 5 | Q130 is a matching-table question (historians ↔ approaches); represented as plain-text option strings (e.g. `"A-F, B-G, C-E, D-H"`) since the schema has no table type — the legend (which letter = which historian/approach) is folded into the question body so the row is self-contained. |
| `cat-2002-rc3-philosophy` | Bertrand Russell–style essay on what philosophy is (recognizable as the opening of Russell's *A History of Western Philosophy*, though the source PDF doesn't attribute it) | 137–140 | 4 | — |
| `cat-2002-rc4-molecular-engines` | Popular-science piece on molecular motor proteins (myosin/kinesin/dynein) inside cells | 141–145 | 5 | 2 of 5 answers independently cross-checked (see above). |
| `cat-2002-rc5-economics-rhetoric` | Excerpt on the rhetoric of economic scholarship (recognizable as adapted from Deirdre McCloskey's *The Rhetoric of Economics*, not attributed in the source) | 146–150 | 5 | — |

## Excluded — needs attention

**`PASSAGE – 2` in the source paper (an abortion-law/pro-choice-vs-pro-life passage citing Kristin
Luker's *Abortion and the Politics of Motherhood*), questions 131–136, was found and fully
extracted but excluded from the CSV.** The source paper attaches **6** sub-questions to this
passage (131, 132, 133, 134, 135, 136) — one more than the importer's `GROUP_MAX_SIZE = 5` in
`src/core/csv.ts` allows. Per the task brief's explicit instruction ("do NOT force/pad/drop
questions to hit the range... flag it explicitly... rather than being discarded outright" was the
pattern for the analogous DILR case in `dilr-grouping-fix-report.md`), no question was dropped to
force this passage to fit — the whole group (passage + all 6 questions) was left out of the shipped
CSV rather than shipping a group that the importer would reject. This is a real, correctly-scraped
CAT 2002 RC passage; it just doesn't fit this app's current schema constraint. If a future session
wants to recover it, the source (verified once, not independently cross-checked) is the same
Bodhee Prep PDF, and the answer key for 131–136 is: 131→A (option 1), 132→D (option 4), 133→D
(option 4), 134→D (option 4), 135→B (option 2), 136→D (option 4).

No other exclusions: every question 126–150 in the source paper was captured and accounted for
(either shipped or excluded above) — none were silently dropped, and no group in the shipped CSV
has a missing sibling question relative to the source's own "questions 126 to 150" framing.

## Known scraping-bug checks performed

- **`<sup>`/`<sub>` / raw MathJax delimiters**: not applicable to this source (plain-text PDF
  extraction, no HTML/MathJax at all, and RC prose has no math). Confirmed zero `<sup>`, `<sub>`,
  `\(`, or `\)` occurrences in the shipped CSV.
- **Incomplete groups / missing sibling questions**: the source page states "Directions for
  questions 126 to 150" (25 questions across 5 passages); all 25 were located and accounted for —
  19 shipped in groups of 5/4/5/5, 6 excluded as one complete, documented group (see above). No
  passage in the shipped CSV is missing a question the source paper attached to it.
- **Orphaned passages**: all 4 shipped passage rows have their full complement of question rows
  referencing them; the excluded 6-question passage's row was not written to the CSV at all (rather
  than being written with a dangling/incomplete question set).
- **5-option or free-text-answer questions**: none encountered in the 126–150 range; all 25 source
  questions (19 shipped + 6 excluded) are standard 4-option MCQ with a single-letter answer.

## Validation

`fixtures/bank/cat-pyq-rc/cat-pyq-rc.csv` was parsed with this repo's actual `parseBankCsv`
(`src/core/csv.ts`) via a throwaway Vitest test (not committed) that imported the CSV with Vite's
`?raw` loader, mirroring `tests/csv.test.ts`'s own pattern. Result: **0 structural errors**, 4
passages, 19 questions, group sizes `{5, 4, 5, 5}` — all within `GROUP_MIN_SIZE`/`GROUP_MAX_SIZE`.
This confirms structural validity only; it does not and cannot confirm answer-key correctness (see
the cross-check section above for what was actually verified content-wise).

## Not touched

No D1/R2 writes, no `src/db/bank-import.ts` calls, no changes to production. This is a
fixture-only deliverable for review before any import.
