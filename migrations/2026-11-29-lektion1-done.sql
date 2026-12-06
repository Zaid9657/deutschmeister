-- OWNER-APPLIED / NOT APPLIED. Admit the once-per-account Lektion 1 mail.
-- Prerequisites: lifecycle_emails with its unique (user_id, kind) key and
-- lifecycle_emails_kind_check; lifecycle_customer_state from 2026-09-28.
-- Preserve the LIVE CHECK, including welcome/reminders/approved late kinds.
-- Do not replay older CHECK replacements afterwards: they may remove this kind.
-- No view, policy or data change.
-- Verify: inspect pg_get_constraintdef for lifecycle_emails_kind_check;
-- confirm lektion1_done is admitted and previous restrictions are retained.
-- Then use the authenticated job's dry run and an allowlisted canary.
-- Rollback: LIFECYCLE_LEKTION1_DONE_ENABLED=false; retain CHECK and claims.

BEGIN;
LOCK TABLE public.lifecycle_emails IN ACCESS EXCLUSIVE MODE;
DO $migration$
DECLARE
  previous_check text;
BEGIN
  SELECT pg_get_expr(conbin, conrelid) INTO STRICT previous_check
    FROM pg_constraint
    WHERE conrelid = 'public.lifecycle_emails'::regclass
      AND conname = 'lifecycle_emails_kind_check' AND contype = 'c';
  IF position('''lektion1_done''' IN previous_check) = 0 THEN
    ALTER TABLE public.lifecycle_emails DROP CONSTRAINT lifecycle_emails_kind_check;
    EXECUTE format(
      'ALTER TABLE public.lifecycle_emails ADD CONSTRAINT lifecycle_emails_kind_check CHECK ((%s) OR kind = %L)',
      previous_check, 'lektion1_done'
    );
  END IF;
END;
$migration$;
COMMIT;