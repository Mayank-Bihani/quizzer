# `fixtures/bank/xat-pyq/` provenance

`xat-pyq.csv` is the XAT past-year QA and VALR papers, **2010–2026**, extracted from Cracku's
year-wise solved-paper pages (`https://cracku.in/xat-previous-papers/`) on 2026-12-20. Every
question body, option set and correct answer is the source's own — nothing was solved,
re-derived, re-worded or "corrected", and no explanation text was fetched or summarized.

This is the first bank set to use five-option MCQs (`option_e`), which XAT papers require —
`migrations/0007_five_option_mcq.sql`, BANK.md §3.

## Totals

- **981 questions** + **24 shared-passage rows** (`format=passage`).
- By section: **quant 515** (the QA/QADI papers), **verbal 466** (the VALR/English papers).
- **978** five-option questions, **3** four-option (XAT 2010 Q84, XAT 2019 Q64 and Q66 — genuinely
  four-option in the source, not a truncated scrape).
- **100** questions attached to a shared passage/set; **881** standalone.
- **69 images** (3.6 MB), referenced by 127 question rows and 24 passage rows.
- Answer spread A/B/C/D/E = 188/187/199/213/194 — the even spread is itself a check that the
  answer extraction is not defaulting to one letter.

Per-year question counts: 2010: 71, 2011: 76, 2012: 60, 2013: 65, 2014: 59, 2015: 61, 2016: 55,
2017: 51, 2018: 53, 2019: 53, 2020: 53, 2021: 54, 2022: 54, 2023: 54, 2024: 54, 2025: 54,
2026: 54.

## How the answers were obtained, and how they were checked

A paper page shows the answer for its **first** question only; the rest are login-gated. So every
one of the 983 questions' own canonical pages was fetched as well, and the answer read from the
two independent markers that page embeds inline. The checks, all of which came back clean:

| Check | Result |
|---|---|
| Both in-page answer markers agree | 983 / 983 |
| Agrees with the paper page where that also exposes the answer | 34 / 34 |
| Question body re-extracted from the question's own page matches the paper page's, byte for byte | 983 / 983 |
| Option list likewise | 983 / 983 |
| No question has a repeated option (the mis-pairing failure mode seen on other sources) | 0 found |
| Three answers verified by solving the question independently | all 3 correct |

The three solved by hand: XAT 2022 Q48 (LCM(2,6,8,4,3)=24 weeks → 2 occasions in the year → C),
XAT 2019 Q66 ($x$ is a primitive cube root of unity, so $x^{2018}+x^{2019}=x^2+1=-x$ → C), and
XAT 2010 Q67 (two poles, $h=ab/(a+b)=1.2$ → A).

## Completeness

Question numbers are contiguous within every one of the 34 paper pages, with one exception, so
nothing was lost between the source and this fixture:

- **XAT 2013 VALR Question 17 is absent from the source itself** — the page jumps 16 → 18, and the
  string `Question 17` appears zero times in its raw HTML. A source gap, not an extraction loss.

62 of the 149 instruction blocks state how many questions they carry ("the THREE questions that
follow", "the 3 associated questions", "questions 21 to 23"). **All 62 match** the number of
questions actually scraped under them — the group-completeness check that earlier imports learned
to run up front.

## Text fidelity

- `<sup>`/`<sub>` are converted to LaTeX `^{...}`/`_{...}`, never flattened. (This source happens
  to contain none, verified across all 34 pages — but the conversion is applied, not assumed.)
- Cracku writes maths as `$$...$$`; all of it is converted to this app's single-`$` convention.
  Zero `$$`, `\(`, `\)`, `\[`, `\]` survive into the CSV.
- `<p>`, `<br>` and `<li>` become real newlines. Nothing else is reflowed, and source typos are
  kept as-is (e.g. XAT 2026 QADI Q22 reads `respectively.Initially` in the source HTML too).

## Mapping decisions

| Column | Value | Why |
|---|---|---|
| `type` | QA paper → `quant`, VALR paper → `verbal` | the paper's own section. A kept group then forms an `lrdi` unit for quant and an `rc` unit for verbal, per the existing section→group-kind rule |
| `topic` | `XAT Quantitative Ability` / `XAT Verbal Ability` | the `XAT ` prefix convention (BANK.md §3). The source paper pages carry no per-question topic, so none is invented |
| `subtopic` | `XAT <year>` | same shape as the CAT 2004/2005 fixtures' subtopic; this is what identifies the paper |
| `difficulty` | `medium` on every row | **authored, not sourced** — XAT publishes no per-question rating and nothing here is guessed row by row. See the caveat below |
| `explanation` | blank | no solution text was fetched or summarized |
| `source` | `XAT <year> - <section> - Question <n> — <url>` | per-row provenance back to the exact page |

### Caveat on `difficulty`

Every row is `medium`. That is honest about what the source provides, but it has a real
consequence for auto-draw: a draw asking for `easy` or `hard` will never select an XAT question,
and a mixed draw will pull all of its XAT content through the `medium` bucket. If per-question
difficulty matters, it has to be authored in a later pass.

## Group handling

The importer requires a shared passage to carry **4–8** questions (`GROUP_MIN_SIZE`/
`GROUP_MAX_SIZE`). XAT sets are usually 2–3 questions, so:

- **24 sets of 4–8** are kept as real passage groups (sizes: 21×4, 2×5, 1×6), covering 100 questions.
- **Smaller sets are demoted**, not dropped: the shared material is folded into each member's own
  body (and the set's image attached to each member), so every question stays self-contained. This
  is the same demotion path the 2IIM fixture used. The cost is that a set's shared text is repeated
  across its 2–3 members.

Verified: no question refers to a passage, figure or table that is not either attached to it or
present in its own body — including the generic RC stems ("Which of the following can be BEST
inferred from the passage?"), all of which are grouped.

## Images, including stitched composites

9 of the 69 images are **vertical composites**: where a set publishes its shared data as several
panels (a chart plus its data table, or five linked exhibits), the panels are concatenated in
source order onto a white ground, so the set fits the one-image-per-row schema. No panel is
cropped, rescaled or redrawn. Without this, 26 questions would have had to be dropped — including
the XAT 2020 GDP set and XAT 2015's five-exhibit employee-effectiveness set.

Composites: `2011-qa-set21-xat-2011-qa-q96-combined.png` (2 panels),
`2013-qa-set36` (2), `2014-qa-set41` (2), `2014-qa-set42` (2), `2015-qa-set52` (5),
`2018-qa-set73` (4), `2019-qa-set79` (2), `2020-qa-set88` (2), `2023-qa-set113` (2).

## What was dropped (2 questions of 983)

| Question | Reason |
|---|---|
| XAT 2011 QUANT Q97 | its five options are themselves images (line diagrams); there is no per-option image support |
| XAT 2020 Quant Q49 | the source page has placeholder body text (`question text`) with the real question only inside the image, so `body` would be empty |

Both are genuinely unrepresentable rather than hard — flagged here rather than papered over with
authored stand-in text.

## Before importing: overlap with what is already in the bank

Three of these questions (XAT 2018 Quant Q73, XAT 2019 Quant Q70 and Q71) also appear in
`fixtures/bank/2iim-practice/`, which leaked a few XAT rows into a CAT scrape. Those rows were
**deleted from production** during the 2IIM DILR/Verbal cleanups, so this should be a clean import
— but it is worth re-checking production for a body-text collision before pushing, rather than
assuming.
