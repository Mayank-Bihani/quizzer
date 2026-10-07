# `fixtures/bank/cat-pyq-2000-2001-2003-2005/` provenance

This fixture extends the earlier CAT-2002-only RC fixture (`fixtures/bank/cat-pyq-rc/`) to five more
exam years — **CAT 2000, 2001, 2003, 2004, 2005** — and to **both** Verbal-section content types:
Reading Comprehension (RC) passages and standalone Verbal Ability (VA) questions (vocabulary,
sentence correction, sentence completion/cloze, sentence rearrangement, critical reasoning, word
usage, para summary, paragraph completion). Quant and DILR content was deliberately never touched —
this fixture is Verbal-only, same scope restriction as the 2002 fixture.

All five nominal years were paper-based, single national sitting exams (no slot concept, which only
started in 2009) — with one historical wrinkle noted below for 2003.

## Sourcing

All six question papers came from the same publisher family as the 2002 fixture:
**Bodhee Prep**, `https://bodheeprep.com/wp-content/uploads/2021/01/CAT-<id>-Question-Paper-with-
Solution.pdf`, fetched 2026-09-30/10-01. Each PDF presents itself as the actual CAT paper for that
year plus an answer key and per-question explanations. Every PDF was converted with `pdftotext
-layout` and read directly as text — no OCR/vision step, no re-typing, no paraphrasing of passage or
question text. Explanations are copied verbatim from each PDF's own answer-key section (reformatted
only to un-wrap the PDF's mid-sentence line-wraps into readable prose; left blank, never fabricated,
if a question's answer-key entry had no stated reasoning).

| Year | PDF URL | Notes |
|---|---|---|
| 2000 | `.../CAT-2000-Question-Paper-with-Solution.pdf` | — |
| 2001 | `.../CAT-2001-Question-Paper-with-Solution.pdf` | — |
| 2003 (Leaked) | `.../CAT-2003-L-Question-Paper-with-Solution.pdf` | See "CAT 2003's two papers" below |
| 2003 (Retest) | `.../CAT-2003-R-Question-Paper-with-Solution.pdf` | See "CAT 2003's two papers" below |
| 2004 | `.../CAT-2004-Question-Paper-with-Solution.pdf` | — |
| 2005 | `.../CAT-2005-Question-Paper-with-Solution.pdf` | — |

**CAT 2003's two papers.** CAT 2003's original question paper was leaked before the exam (a CBI
investigation later led to arrests); IIMs cancelled it nationally and conducted a full retest in
February 2004. Bodhee Prep hosts *both* as separate PDFs, labeled "CAT 2003 (Leaked) Actual Paper"
and "CAT 2003 Actual Paper" (the retest). This fixture ships **both** as genuinely distinct CAT-2003
PYQ content, distinguished by `passage_ref` prefix (`cat-2003l-...` / `cat-2003r-...`) and RC
`subtopic` (`CAT 2003 Leaked` / `CAT 2003 Retest`) — treat them as two separate papers under one
nominal year rather than a duplicate. The retest is the one that "counted" for admissions and is the
more widely-cited "CAT 2003" in retrospectives; the leaked paper is real exam content that was
withdrawn from use, not fabricated or practice material.

### Extraction method

Each PDF's plain-text extraction was handed to a dedicated extraction pass per paper (one per PDF:
2000, 2001, 2003-Leaked, 2003-Retest, 2004, 2005), each of which: located every `Directions for
questions X to Y...` block in the paper; read the paper's own section/sub-section structure to find
where Verbal content lives (it is **not** always contiguous or cleanly labeled "Verbal" — see
per-year notes below for surprises); mapped source option numbers `1-4` to `A-D` when the PDF used
numbers instead of letters; matched each question to its answer-key entry by question number; and
cross-checked a handful of questions per paper against an independent web source. Passage/question
text is copied verbatim; nothing was solved, re-derived, or "corrected" against an independent
answer key beyond what's noted under "Cross-checks" below.

## The VA self-containment rule (why this fixture exists as a follow-up)

CAT VA questions are grouped in the source papers under one shared `Directions for questions X to Y:
<task instruction>` header that is never repeated per-question. Per this task's explicit brief (and
the project's own memory of this exact failure mode), every VA row's `body` in this fixture has that
task instruction folded into it as a self-contained instruction sentence — e.g. "Choose the best pair
of words to fill the blanks..." or "The following paragraph has one italicized word that does not
make sense. Choose the most appropriate replacement..." — so each row is answerable without any
sibling row or external context. Where a source's per-question instruction genuinely couldn't be
pinned down, the question was excluded rather than shipped ambiguous (no such exclusions were
actually needed — every VA set in this fixture had a clear, foldable instruction).

## `subtopic` taxonomy normalization

The six per-paper extraction passes initially used slightly different VA subtopic spellings for the
same underlying skill (e.g. "Para Jumbles" vs. "Sentence Rearrangement", "Sentence Completion" vs.
"Text Completion"). Before merging, all VA `subtopic` values were normalized to match the taxonomy
**already established** in `fixtures/bank/2iim-practice/` (so admins filtering by subtopic see one
consistent label across the whole bank, not a fork): `Para Jumbles` → `Sentence Rearrangement`;
`Sentence Completion` → `Text Completion`. `Word Usage`, `Critical Reasoning`, `Para Summary`,
`Sentence Correction`, and `Paragraph Completion` already matched and were left as-is.
`Synonyms/Antonyms` is a new label not present in `2iim-practice` (CAT 2005's Q57-60 — a paragraph
with one contextually-wrong italicized word to replace with the correct synonym — is a genuinely
different mechanic from `2iim-practice`'s "word used 4 ways" `Word Usage` sets), kept as its own
label per the task brief's own example category list.

RC `subtopic` follows the 2002 fixture's own convention (`subtopic = "CAT <year>"`, since the source
doesn't sub-tag RC questions by skill), extended per-paper: `CAT 2001`, `CAT 2003 Leaked`, `CAT 2003
Retest`, `CAT 2004`, `CAT 2005`.

## Totals

- **23** RC passages, **106** RC questions (all `format=mcq`, 4-option, single-letter answer).
- **137** VA questions (all standalone `format=mcq`, `passage_ref` blank, 4-option, single-letter
  answer — no TITA anywhere in CAT VA/RC, consistent with the 2002 fixture).
- **266** total CSV rows (23 passage rows + 243 question rows).
- Every `difficulty` is this session's own reasonable easy/medium/hard estimate, not sourced (none
  of the source PDFs grade difficulty) — same convention as the 2002 fixture.
- Every `explanation` is the source PDF's own stated reasoning, verbatim (reformatted only to
  un-wrap PDF line-wraps); left `""` for the small number of answer-key entries that gave a bare
  answer letter with no reasoning text — nothing was fabricated.
- **0** images (RC/VA text content had no genuine diagrams; `images/` was not created).
- **0** `<sup>`/`<sub>`/raw-MathJax artifacts anywhere in the CSV (plain-text PDF extraction of prose,
  confirmed by direct grep against the shipped file).

### Per-year breakdown

| Year (paper) | RC passages | RC questions | VA questions | VA subtopics present |
|---|---:|---:|---:|---|
| CAT 2000 | **0** (all excluded — see below) | 0 | **25** | Sentence Rearrangement (10), Text Completion (5), Critical Reasoning (10) |
| CAT 2001 | **4** | 18 | **20** | Word Usage (10), Sentence Rearrangement (5), Text Completion (5) |
| CAT 2003 (Leaked) | **6** | 30 | **20** | Sentence Correction (5), Sentence Rearrangement (5), Word Usage (5), Text Completion (5) |
| CAT 2003 (Retest) | **5** | 25 | **25** | Sentence Rearrangement (8), Para Summary (4), Word Usage (5), Text Completion (8) |
| CAT 2004 | **5** | 21 | **29** | Text Completion (13), Sentence Correction (3), Word Usage (3), Sentence Rearrangement (5), Para Summary (5) |
| CAT 2005 | **3** | 12 | **18** | Sentence Rearrangement (3), Word Usage (3), Paragraph Completion (4), Sentence Correction (4), Synonyms/Antonyms (4) |
| **Total** | **23** | **106** | **137** | |

**All five nominal years were sourced with real, verifiable PYQ content.** None came up empty at the
year level — CAT 2000's RC total is genuinely 0 (every one of its 5 passages was excluded for a
group-size violation, not a sourcing failure; see below), but its VA content shipped in full, so
2000 is represented in this fixture via VA only.

## RC passages included

| `passage_ref` | Topic | Q range in source paper | Questions |
|---|---|---|---:|
| `cat-2001-rc1-caste-race` | Caste/race discrimination (UN conference framing) | 71-75 | 5 |
| `cat-2001-rc2-phonological-awareness` | Phonological awareness in reading development | 76-80 | 5 |
| `cat-2001-rc3-billie-holiday` | Billie Holiday obituary/retrospective | 81-84 | 4 |
| `cat-2001-rc6-dark-age-quasars` | Cosmology — the cosmic "Dark Age" and quasars | 97-100 | 4 |
| `cat-2003l-rc1-wine-consumption` | The modern wine-consumption boom | 1-5 | 5 |
| `cat-2003l-rc2-british-empire-india` | Imperial powers and India | 6-10 | 5 |
| `cat-2003l-rc3-genetically-modified-food` | GM food controversy | 11-15 | 5 |
| `cat-2003l-rc4-social-life` | Essay on social life and personality | 16-20 | 5 |
| `cat-2003l-rc5-modern-science` | History/philosophy of modern science | 21-25 | 5 |
| `cat-2003l-rc6-ithaka-poem` | C.P. Cavafy's poem "Ithaka" | 26-30 | 5 |
| `cat-2003r-rc1-aviation-technology` | Gas turbine invention / aerospace history | 1-5 | 5 |
| `cat-2003r-rc2-medieval-education` | 12th-century European education | 6-10 | 5 |
| `cat-2003r-rc3-panchayati-raj` | Indian panchayati raj / federalism | 11-15 | 5 |
| `cat-2003r-rc4-class-straddlers` | Blue-collar/white-collar "Straddlers" | 16-20 | 5 |
| `cat-2003r-rc5-greek-art` | Greek vs. Egyptian architecture and symbolism | 21-25 | 5 |
| `cat-2004-rc1-painter-subject-choice` | Why painters choose their subjects | 98-102 | 5 |
| `cat-2004-rc2-change-is-overrated` | Essay on the overrating of "change" | 103-106 | 4 |
| `cat-2004-rc3-multinational-corporate-system` | Viability of the multinational corporate system | 107-110 | 4 |
| `cat-2004-rc4-maneless-tsavo-lions` | Maneless Tsavo lions (natural history) | 111-114 | 4 |
| `cat-2004-rc5-micronutrient-repletion` | Micronutrient deficiency and public health | 115-118 | 4 |
| `cat-2005-rc1-game-theory-conflict` | Game theory and psychological conflict | 31-34 | 4 |
| `cat-2005-rc2-edwardian-summer-globalisation` | "Edwardian Summer" essay on globalization | 41-44 | 4 |
| `cat-2005-rc3-derrida-deconstruction` | Derrida and deconstruction | 45-48 | 4 |

## Excluded — needs attention

**CAT 2000: all 5 RC passages (Q1-40, 40 questions total) excluded.** Every one of CAT 2000's 5
passages has **exactly 8** sub-questions (the paper's own "Directions for questions 1 to 40: Each of
the five passages given below is followed by questions" divides evenly into 5×8), which is above this
app's `GROUP_MAX_SIZE = 5` in `src/core/csv.ts`. Per the same "do not force/pad/drop" rule the 2002
fixture applied to its own excluded 6-question passage, none of the 40 questions were dropped to fit
— all 5 groups (200 rows' worth of passage+question content) were excluded wholesale rather than
shipping a broken group. This is the single largest exclusion in this fixture. CAT 2000's VA content
(Q41-55, plus Q111-120 Critical Reasoning) was unaffected and shipped in full.

**CAT 2001: 2 of 6 RC passages excluded.** The paper's "Directions for questions 71 to 100: Each of
the six passages given below is followed by questions" produces uneven group sizes across its 6
passages. Passage 4 (Dersu Uzala film essay, Q85-90) and Passage 5 (democracy/leadership essay,
Q91-96) each have **6** questions — one over `GROUP_MAX_SIZE`. Both were excluded wholesale (not
padded/dropped-to-fit), leaving 4 of the original 6 passages (Q71-84, Q97-100) in the shipped CSV.

**CAT 2004: the 74-83 cloze set was kept but shipped as 10 standalone rows, not a 4-5 passage
group.** Questions 74-83 are 10 numbered blanks across **two** short passages (blanks 74-79 in the
first, 80-83 in the second) — a 6-blank passage and a 4-blank passage. Since the 6-blank passage
doesn't fit the 4-5 group rule on its own, and splitting one shared direction into "one grouped
passage + one standalone set" was judged more confusing than consistent, all 10 blanks were shipped
as standalone VA rows (`subtopic="Text Completion"`) with each row's own local passage text and the
specific bracket number to fill folded into its `body`, so each is independently self-contained. No
content was lost — this is a structural choice, not an exclusion.

**No other exclusions.** Every RC passage and VA set located in-scope across all six papers was
either shipped in full or excluded above with a stated reason; no partial/padded groups, no silently
dropped questions, and no question row points at a `passage_ref` without a matching passage row (nor
vice versa) anywhere in the shipped CSV — confirmed programmatically (see Validation below).

## Judgment calls on section boundaries

Old CAT papers do not cleanly separate "Verbal" into one labeled section the way modern CAT's
three-section VARC/DILR/QA structure does — Verbal content is sometimes interleaved with, or follows
after, Quant/DILR content within the same numbered "Section." Two calls worth flagging:

- **CAT 2000, Q111-120** ("There are ten short arguments given below... best inferred / best supports
  the conclusion / best summarises") sits inside what is nominally "Section III" (otherwise DI/LR/
  quant) but is genuinely Critical Reasoning — verbal argument passages with inference/support/
  summary questions, no numeric/table/puzzle content. Included as VA (`Critical Reasoning`, 10
  questions) after direct inspection of the content, not just the section label.
- **CAT 2001, Q51-55 and Q66-70** were flagged for manual verification rather than assumed verbal or
  non-verbal from directions text alone; both were read directly and confirmed genuinely verbal
  (dictionary-definition/usage matching → `Word Usage`), and included. Q137-139 ("Answer the
  questions based on the passage below," which could have been RC) was read directly and confirmed to
  be a constraint-satisfaction logic puzzle (7 people, like/dislike constraints) dressed as a
  "passage" — correctly excluded as DILR, not RC.

## Cross-checks against independent sources

Per the task brief's instruction not to blindly trust one site's answer key, each paper's extraction
pass ran 2-3 spot-check `WebSearch`/`WebFetch` queries against independent sources (mainly
`cracku.in`, which hosts its own separate transcriptions of these same historical papers, plus
scattered forum/coaching-site mirrors). Summary of what was checked and found:

- **2000**: 3 questions checked (Sentence Completion Q46, Critical Reasoning Q111, Sentence
  Rearrangement Q41) against doubtnut/interviewmania/iquanta/cracku — all 3 matched Bodhee's key.
- **2001**: 2 questions checked (Q61 Text Completion, Q81 Billie Holiday RC) against cracku.in — both
  matched.
- **2003 Leaked**: 3 questions checked (Q1 tone, Q26 poem theme, Q46 Text Completion) against
  cracku.in's own separate transcription of this specific leaked paper — all 3 matched, including
  matching reasoning. Note: cross-source mirrors are thinner for this cancelled/leaked paper than for
  a typical CAT year — Cracku and Bodhee appear to be the two main sources online.
- **2003 Retest**: 3 questions checked (Q43 Text Completion, Q26 Sentence Rearrangement, Q51 [quant,
  out of scope but checked for extraction-pipeline sanity]) — all 3 matched. The extraction pass also
  specifically hunted for a disputed-answer note it was asked to check (a "lines 1622-1625" flag from
  a prior grep) — this turned out to be an unrelated in-paper logic puzzle about a fictional "leaked
  answer key" investigation scenario (thematically ironic given CAT 2003's real leak, but not an
  actual editorial dispute flag). No real disputed-answer notes were found anywhere in this paper's
  RC/VA range.
- **2004**: 3 questions checked (Q90 Word Usage, Q99 and Q102 RC) against cracku.in — all 3 matched
  (one initial AI-search-summary mismatch on Q90 was resolved by fetching cracku's actual page
  directly, which confirmed Bodhee's answer).
- **2005**: 3 questions checked (Q35 Sentence Rearrangement, Q46 RC, Q57 Synonyms/Antonyms) against
  cracku.in — all 3 matched, including reasoning.

**No contested/disputed answers were found in any of the ~19 spot-checked questions across all six
papers.** This remains single-primary-source transcription (Bodhee) with partial independent spot-
checking (roughly 8% of the 243 shipped questions), not a full independent re-transcription — treat
the answer keys as good-confidence, consistent with the 2002 fixture's own stated confidence level,
and more so given these papers are 21-26 years old (the source PDFs for these years do not carry any
asterisked/flagged "disputed" markers in the ranges used, unlike some quant sections elsewhere in the
same papers that the 2002 fixture's README notes as a precedent for how this publisher flags
disputes when it has them).

## Known scraping-bug checks performed

- **`<sup>`/`<sub>` / raw MathJax**: not applicable (plain-text PDF extraction, no HTML/MathJax; RC/VA
  prose has no math). Confirmed **0** occurrences of `<sup>`, `<sub>`, `\(`, `\)` anywhere in the
  shipped CSV via direct grep.
- **Incomplete groups**: every "Directions for questions X to Y..." block in every paper was checked
  against its full stated question range; the one true gap found during extraction (CAT 2001's
  Q66-70) turned out to be a real, fully-present Word Usage set that a prior grep pass had simply
  missed indexing — verified and included, not a silent drop.
- **Orphaned passages**: confirmed programmatically (see Validation) — every passage row has a
  matching 4-5 question group, and no question row references a `passage_ref` without a passage row.
- **5-option or free-text-answer questions**: none encountered across any of the six papers' Verbal
  content — every kept question is a standard 4-option MCQ with a single-letter answer.
- **VA missing task instructions**: none shipped without one — see "The VA self-containment rule"
  above. Every VA row was checked for a foldable, self-contained instruction before being kept.

## Validation

`fixtures/bank/cat-pyq-2000-2001-2003-2005/cat-pyq-2000-2001-2003-2005.csv` was parsed with this
repo's actual `parseBankCsv` (`src/core/csv.ts`) via a throwaway Vitest test (not committed) using
Vite's `?raw` loader, mirroring the 2002 fixture's own validation pattern and `tests/csv.test.ts`'s
conventions. Result: **0 structural errors**, **23** passages, **243** questions (106 RC + 137 VA),
all 23 RC group sizes within `{4, 5}` (confirmed programmatically — sizes were `5,5,4,4,5,5,5,5,5,5,
5,5,5,5,5,5,4,4,4,4,4,4,4`), no orphaned passages, no dangling `passage_ref`s. A separate Python pass
independently cross-checked the same structural invariants (group sizes, orphan detection, no
`<sup>`/`<sub>`/MathJax residue, every `mcq` row's `correct` value in `{A,B,C,D}`) before the CSV was
finalized. This confirms structural validity only, not answer-key correctness — see "Cross-checks"
above for what was actually verified content-wise.

## Not touched

No D1/R2 writes, no `src/db/bank-import.ts` calls, no changes to production. This is a fixture-only
deliverable for review before any import.
