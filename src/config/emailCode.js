// The one-time code next to the confirmation link. OFF until the owner has
// changed the e-mail text; while it is off, no page shows or mentions a code.
//
// Supabase already creates a code for every confirmation e-mail, but the text
// that is sent today does not contain it. Before setting this to true:
//   1. Supabase dashboard, Authentication, Emails, "Confirm sign up": add the
//      line  Your code: {{ .Token }}  and keep the link in the text.
//   2. Send yourself one confirmation e-mail and check that the code is in it.
//   3. Then set the constant below to true and publish.
// The link and the code belong together: whichever is used first ends the other.
export const EMAIL_CODE_ENABLED = false;
