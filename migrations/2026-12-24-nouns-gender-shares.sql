-- 2026-12-24 — Nouns & Gender (A1.1): the gender shares follow the Duden.
--
-- The rule "Quick Gender Reference" taught that masculine is the most common
-- gender (~40 / 35 / 25 %) and to guess "der". No source was ever recorded
-- (docs/course-factory/a11-rebuild/REVIEW-daf-2-2026-09-12.md §D flagged it),
-- and the Duden's own count says the opposite: of the nouns in the
-- Rechtschreibduden that take exactly one article, 45.2 % take "die", 11.6
-- percentage points more than "der" (so 33.6 %); the rest, 21.2 %, take "das".
-- Source, read 2026-12-24:
-- https://www.duden.de/sprachwissen/sprachratgeber/Die-Verteilung-der-Artikel-Genusangabe-im-Rechtschreibduden
--
-- Text only, one row. grammar-content-cache.json carries the same text.
-- To undo, run the UPDATE with the old values kept at the bottom of this file.

update grammar_rules
set content = jsonb_set(jsonb_set(jsonb_set(content,
      '{rows,0,3}', '"~34%"'),
      '{rows,1,3}', '"~45%"'),
      '{rows,2,3}', '"~21%"'),
    memory_trick_en = 'When in doubt with an unknown noun, guess "die" — in the Duden dictionary you''ll be right about 45% of the time, with "der" only about 34%.',
    memory_trick_de = 'Im Zweifel "die" raten — im Duden in rund 45% der Fälle richtig, "der" nur in rund 34%.',
    key_insight_en = 'Feminine is the most common gender: about 45% of the nouns in the Duden dictionary take "die". It also has the most reliable endings.',
    key_insight_de = 'Feminin ist das häufigste Genus: Rund 45% der Substantive im Duden haben den Artikel "die".'
where id = 'ec014dc7-80d2-417d-8e64-9aca0921d8ac'
  and content #>> '{rows,0,3}' = '~40%';

-- Old values (before 2026-12-24):
--   rows 0..2, column 3: "~40%", "~35%", "~25%"
--   memory_trick_en: When in doubt with an unknown noun, guess "der" — you'll be right about 40% of the time!
--   memory_trick_de: Im Zweifel "der" raten — in 40% der Fälle richtig!
--   key_insight_en:  Masculine is the most common gender (~40%), but feminine has the most reliable endings.
--   key_insight_de:  Maskulinum ist das häufigste Genus (~40%).
