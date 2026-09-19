-- CAT 2018 answer corrections verified against 2IIM on 2026-09-19.
-- These IDs are the imported records present in the production bank.
-- Only unused questions are changed; historical quiz grading is not rewritten.

UPDATE questions
SET correct_option = 'D',
    explanation_md = 'The constraints force both Jatin''s composite score to exceed Danish''s and Indu''s DI score to be below Chetna''s; statement 3 is not forced, so Both 1 and 2 is correct.'
WHERE id = '8d33413b-66f3-4a6c-90d1-db8bb766c62d' AND used_in_quiz_id IS NULL;

UPDATE questions
SET correct_option = 'A',
    explanation_md = 'Deriving the candidates'' constrained marks shows Bala cannot have the same DI score as Jatin, so the Bala/Jatin statement is the one that must be false.'
WHERE id = '9cd8da8e-36fa-4c39-8f1d-b52560887e2f' AND used_in_quiz_id IS NULL;

UPDATE questions
SET correct_option = 'D',
    explanation_md = 'The passage argues that natural selection and genetic inheritance alone do not fully explain evolution; epigenetic, developmental, ecological, and cultural inheritance also shape adaptation.'
WHERE id = '4816f18b-8ca1-4252-ad44-edaaf2cfe220' AND used_in_quiz_id IS NULL;

UPDATE questions
SET correct_option = 'B',
    explanation_md = 'The candidate is 68% below the pass mark, so 36 is 32% of the pass mark. Thus 36 = 0.32 × 0.45N, which gives N = 250; therefore 243 ≤ N ≤ 252.'
WHERE id = 'c6225cbc-a956-445b-9451-44573792ff0d' AND used_in_quiz_id IS NULL;

UPDATE questions
SET option_d = '23',
    explanation_md = 'Let the overall mean be A. Comparing the two means gives A = a_1 + 51. Since the other 51 distinct terms cannot exceed 50 through 100, their maximum sum bounds a_1 by 23; that bound is attainable, so the largest possible value is 23.'
WHERE id = '3e361076-59b9-47b6-b235-5bbf6e2c0d0f' AND used_in_quiz_id IS NULL AND option_d = '24';

UPDATE questions
SET correct_option = 'B',
    explanation_md = 'Let the strengths of A, B, C, and D be a, b, c, and d. The two mixtures give a + 2b + 3c = 1.2 and 3a + 2b + c = 1.8, so a - c = 0.3. Since 9d = 2b + 7c, substitution gives 9d = 3a, hence d:a = 1:3.'
WHERE id = '625e5b4e-776b-4975-bb24-67006d262058' AND used_in_quiz_id IS NULL;
