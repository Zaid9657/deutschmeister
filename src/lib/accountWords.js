// The German wording of the sign-up and log-in pages, keyed by the English
// sentence in the page. The Arabic reading has its own catalogue for these
// (public/arabic.js), so only German is answered here; a sentence that is
// missing stays English.
const DE = {
  'Create your account to buy this course': 'Erstellen Sie Ihr Konto, um diesen Kurs zu kaufen',
  'Confirm your email to buy this course': 'Bestätigen Sie Ihre E-Mail, um diesen Kurs zu kaufen',
  'Check your inbox': 'Sehen Sie in Ihr Postfach',
  'Check your inbox to continue your purchase': 'Sehen Sie in Ihr Postfach, um den Kauf fortzusetzen',
  'We sent the confirmation link to this address:': 'Wir haben den Bestätigungslink an diese Adresse geschickt:',
  'Send it again': 'Noch einmal senden',
  'Sent again. Use the link in the newest email.': 'Noch einmal gesendet. Nehmen Sie den Link in der neuesten E-Mail.',
  'Wrong address?': 'Falsche Adresse?',
  'Use a different email': 'Andere E-Mail-Adresse verwenden',
  'Signed up with this address before?': 'Haben Sie mit dieser Adresse schon ein Konto?',
  'This address already has an account': 'Zu dieser Adresse gibt es schon ein Konto',
  'Reset your password': 'Passwort zurücksetzen',
  'At least 6 characters': 'Mindestens 6 Zeichen',
  'Your password': 'Ihr Passwort',
  'Show password': 'Passwort anzeigen',
  'Hide password': 'Passwort verbergen',
  'Creating account...': 'Konto wird erstellt …',
  'Loading...': 'Wird geladen …',
  'Create account and continue': 'Konto erstellen und weiter',
  'Your account is free. You pay for the course at checkout.': 'Ihr Konto ist kostenlos. Den Kurs bezahlen Sie auf der Bezahlseite.',
  'Free account · no credit card · no automatic charge when the trial ends': 'Kostenloses Konto · keine Kreditkarte · keine automatische Abbuchung am Ende der Testzeit',
  'Log in to buy this course': 'Melden Sie sich an, um diesen Kurs zu kaufen',
  'Welcome back': 'Willkommen zurück',
  'You were signed out because you were inactive.': 'Sie wurden abgemeldet, weil Sie länger nicht aktiv waren.',
  'Password must be at least 6 characters': 'Das Passwort braucht mindestens 6 Zeichen',
  'An unexpected error occurred': 'Ein unerwarteter Fehler ist aufgetreten',
};

export const accountWord = (lang, english) => (lang === 'de' && DE[english]) || english;
export const ACCOUNT_WORDS_DE = DE;
