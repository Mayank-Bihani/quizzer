# CAT 2018 answer audit

Audited on 2026-09-19 against 2IIM's section-wide CAT 2018 question and solution pages:

- [Slot 1 VARC](https://online.2iim.com/CAT-question-paper/CAT-2018-Question-Paper-Slot-1-VARC/)
- [Slot 1 DILR](https://online.2iim.com/CAT-question-paper/CAT-2018-Question-Paper-Slot-1-DILR/index-amp.shtml)
- [Slot 1 Quant](https://online.2iim.com/CAT-question-paper/CAT-2018-Question-Paper-Slot-1-Quant/)
- [Slot 2 VARC](https://online.2iim.com/CAT-question-paper/CAT-2018-Question-Paper-Slot-2-VARC/)
- [Slot 2 DILR](https://online.2iim.com/CAT-question-paper/CAT-2018-Question-Paper-Slot-2-DILR/index-amp.shtml)
- [Slot 2 Quant](https://online.2iim.com/CAT-question-paper/CAT-2018-Question-Paper-Slot-2-Quant/)

The audit matched question text first and then matched the published answer text to Quizzer's
option text. Matching by answer text is necessary because several imported questions have their
options in a different order from the source page. It covered all 203 CAT-derived rows currently
in the local D1 bank (200 source questions plus three duplicate imports). Formula-heavy matches
with weak text-normalization scores were reviewed manually.

## Corrections

| Question | Before | Verified answer | Notes |
|---|---|---|---|
| Slot 1 DILR, Written Test, MUST be true | A — Only 2 | D — Both 1 and 2 | Fixture and local D1 corrected |
| Slot 1 DILR, Written Test, MUST be false | D — Harini/Falak | A — Bala/Jatin | Fixture and local D1 corrected |
| Slot 1 VARC, evolution passage, author's argument | A — Darwin and Mendel together | D — Darwin's natural selection is insufficient | Local options were reordered without remapping the key |
| Slot 1 Quant, pass-mark range | D — 201–242 | B — 243–252 | $36 = 0.32 \times 0.45N$, so $N=250$ |
| Slot 2 Quant, increasing integers ending at 100 | D — 24 | D — 23 | The key letter was right, but option D and its explanation were wrong |
| Slot 2 Quant, salt-solution ratio | A — 3:10 | B — 1:3 | The equations give $9D=3A$ |

All six affected local records were unused (`used_in_quiz_id IS NULL`) before correction, so no
historical quiz result or score required recomputation. The pre-change local D1 backup is
`/tmp/quizzer-before-cat-answer-fix-2026-09-19.sqlite` for short-term rollback during this work
session. If a later correction affects an already-used question, prefer a forward repair with an
explicit score-recalculation review rather than restoring a known-wrong answer.

The checked archive under `fixtures/bank/cat-2018/` is retained as originally downloaded. In
particular, its Slot 1 Quant Q19 and Slot 2 Quant Q2/Q33 solution text contains the stale answers
identified above; use this web audit as the correction layer when deriving future imports.
