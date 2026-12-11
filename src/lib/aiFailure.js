// Who owns an AI failure decides whether the screen offers "Something wrong? Tell us".
// Ours: the request threw, the server answered 5xx, or the evaluation itself failed.
// Never ours: any 4xx (a limit, an ended trial, text too short or long, unknown task).
export function writingFailureIsOurs({ thrown = false, status = 0, data = null } = {}) {
  return Boolean(thrown) || status >= 500 || Boolean(data?.evaluation_failed);
}

// X-Ray: ours = 5xx, an upstream_ code, 401, or the server not recognising a signed-in
// learner's session (it then asks for an anonymousId, which only an anonymous visitor has).
export function xrayFailureIsOurs(status, data) {
  return status >= 500
    || Boolean(data?.code?.startsWith('upstream_'))
    || status === 401
    || (status === 400 && /anonymousId/i.test(data?.error || ''));
}
