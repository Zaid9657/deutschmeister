export function createVerificationCheck(getUser, onVerified) {
  let active = true;
  let inFlight = false;

  const check = async () => {
    if (!active || inFlight) return false;

    inFlight = true;
    try {
      const result = await getUser();
      if (!active || !result?.data?.user?.email_confirmed_at) return false;

      active = false;
      onVerified(result.data.user);
      return true;
    } catch {
      // Confirmation polling is best-effort. A later interval retries after a
      // transient connection failure without surfacing an unhandled promise.
      return false;
    } finally {
      inFlight = false;
    }
  };

  check.stop = () => {
    active = false;
  };

  return check;
}
