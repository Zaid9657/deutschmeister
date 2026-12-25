-- Podcast titles and two grammar videos that do not match what one hears and sees.
--
-- NOT YET APPLIED — owner action. Apply by hand in the Supabase SQL editor (migrations/README.md).
-- Data only: no schema, no policy, no storage file is changed or deleted. Nothing needs a deploy.
--
-- Why: the titles and descriptions of all 14 published episodes were typed before the recordings
-- existed. On 2026-12-23 the title cards and subtitles inside the video files were compared with
-- them: no title described its episode, one file is published twice, and the stored lengths
-- (3:00 to 3:40) are far from the real ones (4:12 to 11:42). Ten of the German texts also had
-- no umlauts ("Zaehlen", "Begrussungen").
--   * 13 episodes get the title of what they are about, a one-line description and their length.
--   * "At the Cafe" (A1.1, third episode) is the same file as the first one: unpublished, not deleted.
-- Two grammar videos:
--   * "Mastering Der, Die, Das" played the video about personal pronouns in English. The right one
--     exists: it is stored under "German Pronoun Cases", whose files explain der/die/das in both languages.
--   * "German Pronoun Cases" has no video on its own topic in either language: unpublished.
--
-- Before applying: somebody who speaks German should listen to each episode for a minute. The new
-- titles come from the pictures and subtitles, not from the sound. The least certain one is
-- "Visits to Public Offices".
--
-- Apply it after the release that brings the Arabic titles (translations/media.json); before that, the
-- Arabic page would show the new titles in English.
--
-- Safe to run twice. If any of these rows was edited in the meantime, nothing at all is changed.
--
-- How to test after applying:
--   SELECT sub_level, podcast_order, title_en, duration_seconds FROM public.podcasts WHERE is_published ORDER BY 1, 2;  -- 13 rows
--   https://deutsch-meister.de/podcasts/ and /podcast-feed.xml show the new titles.
-- Rollback: the commented block at the end.

BEGIN;

CREATE TEMP TABLE podcast_facts (id text, old_title text, title_en text, title_de text, description_en text, description_de text, seconds integer) ON COMMIT DROP;
INSERT INTO podcast_facts VALUES
  ('1a288a96-c4cf-4710-8166-a24e79f3d2b4', 'Getting Started with German', 'Car or Tram?', 'Auto oder Straßenbahn?', 'Two people talk about how they get around: by car or by tram.', 'Zwei Personen sprechen über die Frage, womit sie fahren: Auto oder Straßenbahn.', 303),
  ('debafa30-2f4e-4c5a-9584-ed222a347162', 'Numbers and Counting', 'Grocery Shopping', 'Lebensmittel einkaufen', 'Two people talk about buying food.', 'Zwei Personen sprechen über den Einkauf von Lebensmitteln.', 318),
  ('390e56b2-d134-488a-893e-de4e8c71261b', 'My Daily Routine', 'A Visit to the Doctor', 'Ein Arztbesuch', 'Two people talk about a visit to the doctor.', 'Zwei Personen sprechen über einen Arztbesuch.', 352),
  ('64d3c60f-e831-4b6c-a347-cceef272d235', 'Shopping at the Supermarket', 'Hobbies', 'Hobbys', 'Two people talk about their hobbies.', 'Zwei Personen sprechen über ihre Hobbys.', 327),
  ('cabdd016-4e75-4ba5-860d-c6a0d2d8ddfa', 'Family and Friends', 'House and Apartment', 'Haus und Wohnung', 'Two people talk about houses and apartments.', 'Zwei Personen sprechen über Häuser und Wohnungen.', 322),
  ('bd572618-82b4-4d8f-871f-546ba0e8ef7e', 'At the Restaurant', 'Being Sick', 'Krank sein', 'Two people talk about being sick.', 'Zwei Personen sprechen über das Kranksein.', 313),
  ('ca2adb00-4ab6-45af-90be-514caf9a8c5b', 'Getting Around Town', 'Eating at a Restaurant', 'Im Restaurant essen', 'Two people talk about eating at a restaurant.', 'Zwei Personen sprechen über das Essen im Restaurant.', 252),
  ('5759a707-3543-46bc-8c8b-c9becf7869b0', 'Hobbies and Free Time', 'Moving House', 'Der Umzug', 'Two people talk about moving house.', 'Zwei Personen sprechen über einen Umzug.', 341),
  ('47e4631a-c783-476e-b711-bd53445f0647', 'At the Doctor''s Office', 'Friendships', 'Freundschaften', 'Two people talk about friendships.', 'Zwei Personen sprechen über Freundschaften.', 486),
  ('cf04c936-a02c-41f0-9491-2eab172f750f', 'Planning a Trip', 'Neighbors', 'Nachbarn', 'Two people talk about neighbors.', 'Zwei Personen sprechen über Nachbarn.', 336),
  ('fec3edb4-7a6b-4723-8c24-d56b8b043707', 'Job and Workplace', 'Visits to Public Offices', 'Termine beim Amt', 'Two people talk about visits to public offices.', 'Zwei Personen sprechen über Termine beim Amt.', 359),
  ('23efff85-b943-4011-b19d-7ec1fcb8b261', 'Discussing the News', 'Stress and Work-Life Balance', 'Stress und Work-Life-Balance', 'Two people talk about stress and work-life balance.', 'Zwei Personen sprechen über Stress und Work-Life-Balance.', 557),
  ('ca78738c-68e3-49d2-991f-97bcf176dac0', 'Expressing Opinions', 'Social Media', 'Soziale Medien', 'Two people talk about social media.', 'Zwei Personen sprechen über soziale Medien.', 702);

UPDATE public.podcasts AS p
   SET title_en = f.title_en, title_de = f.title_de, description_en = f.description_en, description_de = f.description_de, duration_seconds = f.seconds
  FROM podcast_facts AS f
 WHERE p.id::text = f.id AND p.title_en IN (f.old_title, f.title_en);

UPDATE public.podcasts SET is_published = false
 WHERE id::text = '3e9f4d4a-37fe-4cc7-b106-8e2234bbd850' AND title_en = 'At the Cafe';

UPDATE public.video_library SET audio_url = 'german-pronoun-cases-nominative-accusative-dative/video-en.mp4'
 WHERE id::text = '55353665-adb7-4222-a82d-cf5fb7b712d7' AND audio_url IN ('mastering-der-die-das-german-articles-explained/video-en.mp4', 'german-pronoun-cases-nominative-accusative-dative/video-en.mp4');

UPDATE public.video_library SET published = false
 WHERE id::text = 'a2c76a90-e9f7-43f5-be97-64e5f93b4ece' AND title = 'German Pronoun Cases: Nominative, Accusative & Dative';

DO $$
BEGIN
  IF (SELECT count(*) FROM public.podcasts p JOIN podcast_facts f ON p.id::text = f.id AND p.title_en = f.title_en AND p.duration_seconds = f.seconds) <> 13
     OR (SELECT count(*) FROM public.podcasts WHERE id::text = '3e9f4d4a-37fe-4cc7-b106-8e2234bbd850' AND NOT is_published) <> 1
     OR (SELECT count(*) FROM public.video_library WHERE id::text = '55353665-adb7-4222-a82d-cf5fb7b712d7' AND audio_url = 'german-pronoun-cases-nominative-accusative-dative/video-en.mp4') <> 1
     OR (SELECT count(*) FROM public.video_library WHERE id::text = 'a2c76a90-e9f7-43f5-be97-64e5f93b4ece' AND NOT published) <> 1 THEN
    RAISE EXCEPTION 'A podcast or video row is missing or was edited since 2026-12-23. Nothing was changed.';
  END IF;
END $$;

COMMIT;

-- Rollback (the texts of 2026-12-23):
-- UPDATE public.podcasts SET title_en = 'Getting Started with German', title_de = 'Erste Schritte auf Deutsch', description_en = 'Your first steps in German! Learn basic greetings and introductions.', description_de = 'Deine ersten Schritte auf Deutsch! Lerne Begrussungen und Vorstellungen.', duration_seconds = 180 WHERE id::text = '1a288a96-c4cf-4710-8166-a24e79f3d2b4';
-- UPDATE public.podcasts SET title_en = 'Numbers and Counting', title_de = 'Zahlen und Zaehlen', description_en = 'Master German numbers from 1 to 100.', description_de = 'Lerne die deutschen Zahlen von 1 bis 100.', duration_seconds = 180 WHERE id::text = 'debafa30-2f4e-4c5a-9584-ed222a347162';
-- UPDATE public.podcasts SET title_en = 'My Daily Routine', title_de = 'Mein Tagesablauf', description_en = 'Describe your daily activities from morning to night.', description_de = 'Beschreibe deinen Tag von morgens bis abends.', duration_seconds = 200 WHERE id::text = '390e56b2-d134-488a-893e-de4e8c71261b';
-- UPDATE public.podcasts SET title_en = 'Shopping at the Supermarket', title_de = 'Einkaufen im Supermarkt', description_en = 'Navigate a German supermarket with confidence.', description_de = 'Finde dich im deutschen Supermarkt zurecht.', duration_seconds = 200 WHERE id::text = '64d3c60f-e831-4b6c-a347-cceef272d235';
-- UPDATE public.podcasts SET title_en = 'Family and Friends', title_de = 'Familie und Freunde', description_en = 'Talk about your family and describe people.', description_de = 'Erzaehle von deiner Familie und beschreibe Menschen.', duration_seconds = 200 WHERE id::text = 'cabdd016-4e75-4ba5-860d-c6a0d2d8ddfa';
-- UPDATE public.podcasts SET title_en = 'At the Restaurant', title_de = 'Im Restaurant', description_en = 'Order a full meal in German.', description_de = 'Bestelle ein komplettes Essen auf Deutsch.', duration_seconds = 220 WHERE id::text = 'bd572618-82b4-4d8f-871f-546ba0e8ef7e';
-- UPDATE public.podcasts SET title_en = 'Getting Around Town', title_de = 'Unterwegs in der Stadt', description_en = 'Use public transportation and ask for directions.', description_de = 'Nutze oeffentliche Verkehrsmittel und frage nach dem Weg.', duration_seconds = 220 WHERE id::text = 'ca2adb00-4ab6-45af-90be-514caf9a8c5b';
-- UPDATE public.podcasts SET title_en = 'Hobbies and Free Time', title_de = 'Hobbys und Freizeit', description_en = 'Discuss your hobbies and weekend activities.', description_de = 'Erzaehle von deinen Hobbys und Wochenendaktivitaeten.', duration_seconds = 220 WHERE id::text = '5759a707-3543-46bc-8c8b-c9becf7869b0';
-- UPDATE public.podcasts SET title_en = 'At the Doctor''s Office', title_de = 'Beim Arzt', description_en = 'Learn how to describe symptoms and understand a doctor''s instructions in German.', description_de = 'Lerne, Symptome zu beschreiben und die Anweisungen eines Arztes auf Deutsch zu verstehen.', duration_seconds = 180 WHERE id::text = '47e4631a-c783-476e-b711-bd53445f0647';
-- UPDATE public.podcasts SET title_en = 'Planning a Trip', title_de = 'Einen Ausflug planen', description_en = 'Book hotels, ask for directions, and plan activities in German.', description_de = 'Hotels buchen, nach dem Weg fragen und Aktivitaeten auf Deutsch planen.', duration_seconds = 180 WHERE id::text = 'cf04c936-a02c-41f0-9491-2eab172f750f';
-- UPDATE public.podcasts SET title_en = 'Job and Workplace', title_de = 'Beruf und Arbeitsplatz', description_en = 'Talk about your job, daily tasks, and workplace conversations.', description_de = 'Ueber deinen Beruf, taegliche Aufgaben und Gespraeche am Arbeitsplatz sprechen.', duration_seconds = 180 WHERE id::text = 'fec3edb4-7a6b-4723-8c24-d56b8b043707';
-- UPDATE public.podcasts SET title_en = 'Discussing the News', title_de = 'Ueber Nachrichten sprechen', description_en = 'Understand and discuss current events and news topics in German.', description_de = 'Aktuelle Ereignisse und Nachrichtenthemen auf Deutsch verstehen und besprechen.', duration_seconds = 180 WHERE id::text = '23efff85-b943-4011-b19d-7ec1fcb8b261';
-- UPDATE public.podcasts SET title_en = 'Expressing Opinions', title_de = 'Meinungen ausdruecken', description_en = 'Learn to agree, disagree, and express your views on different topics.', description_de = 'Lerne zuzustimmen, zu widersprechen und deine Ansichten zu verschiedenen Themen auszudruecken.', duration_seconds = 180 WHERE id::text = 'ca78738c-68e3-49d2-991f-97bcf176dac0';
-- UPDATE public.podcasts SET is_published = true WHERE id::text = '3e9f4d4a-37fe-4cc7-b106-8e2234bbd850';
-- UPDATE public.video_library SET audio_url = 'mastering-der-die-das-german-articles-explained/video-en.mp4' WHERE id::text = '55353665-adb7-4222-a82d-cf5fb7b712d7';
-- UPDATE public.video_library SET published = true WHERE id::text = 'a2c76a90-e9f7-43f5-be97-64e5f93b4ece';
