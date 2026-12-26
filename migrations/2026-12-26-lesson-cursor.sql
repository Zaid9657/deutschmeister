-- Review separately before deploying. Existing own-row policies and grants stay intact.
-- No backfill: old clients only update score/status. The timestamp also orders clears.
ALTER TABLE public.lesson_progress
  ADD COLUMN IF NOT EXISTS resume_cursor jsonb,
  ADD COLUMN IF NOT EXISTS resume_at bigint;
-- Application rollback: revert the client and leave these optional columns unused.
