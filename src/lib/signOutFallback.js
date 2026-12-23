async function signOutError(signOut, options) {
  try {
    const result = await signOut(options);
    return result?.error ?? null;
  } catch (error) {
    return error || new Error('Sign-out connection failed');
  }
}

export async function signOutWithLocalFallback(signOut) {
  const remoteError = await signOutError(signOut);
  if (!remoteError) return { remoteError: null, clearStoredSession: false };

  const localError = await signOutError(signOut, { scope: 'local' });
  return {
    remoteError,
    clearStoredSession: Boolean(localError),
  };
}
