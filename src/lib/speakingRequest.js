// Includes auth-header acquisition, the HTTP request AND body decoding in the
// deadline. Abort the fetch too, but still settle if an API ignores its signal.
// Never retry automatically: a timed-out turn may already have reached the
// server. Only the learner's explicit retry resends the retained recording.
export async function boundedSpeakingRequest(operation, timeoutMs = 45000) {
  const controller = new AbortController();
  let timer;
  try {
    return await Promise.race([
      Promise.resolve().then(() => operation(controller.signal)),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          const error = new Error('Speaking request timed out');
          error.name = 'TimeoutError';
          reject(error);
          controller.abort();
        }, timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Why a conversation did not start, in the page's language (the server answers
 * in German). `refunded` is the server's word that nothing was charged in the end.
 */
export function startFailure(status, { stage, refunded } = {}) {
  if (status === 401) return 'Your sign-in has expired. Please sign in again and start once more.';
  // The money first, whatever went wrong: it is still on its way back.
  if (refunded === false) return "The teacher isn't available right now, so this paid conversation didn't start. Your credit comes back by itself within two hours. If it doesn't, please write to us.";
  if (stage === 'tts') return "The teacher's voice isn't available right now, so this paid conversation didn't start and you haven't been charged. Please try again later.";
  if (stage === 'llm') return "The teacher can't answer right now. Please try again in a few minutes.";
  if (status === 409) return 'Your free sessions have changed in the meantime. Please check the length and start again.';
  return 'The session could not be started. Please try again.';
}
