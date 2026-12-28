// The sign-up page (src/pages/SignupPage.jsx) with the real purchase, task and wording modules and
// fake browser, router and Supabase around it. Not a suite itself.
import { loadJsxModule } from './renderJsx.mjs';
import { memoryStorage, pageHooks } from './screenText.mjs';
import * as marketing from '../../src/data/marketing.js';
import * as pricing from '../../src/data/pricing.js';
import * as buyIntent from '../../src/lib/buyIntent.js';
import * as confirmation from '../../src/lib/signupConfirmation.js';
import { authEntryPath, confirmationEmailRedirect, confirmationDestinationLabel } from '../../src/lib/confirmationContinuity.js';
import { accountWord } from '../../src/lib/accountWords.js';
import { packWords } from '../../src/lib/purchaseContents.js';
import { signupTask } from '../../src/lib/taskSignupCopy.js';
import { letterDoorFrom } from '../../src/lib/taskReturn.js';
import { FIRST_LESSON_HREF } from '../../src/lib/firstRun.js';
import { sayIn } from '../../src/lib/uiLanguage.js';

const NOW = Date.parse('2026-12-25T10:00:00Z');
export const EMAIL = 'learner@example.com';
export const SESSION = { user: { id: 'u1', email: EMAIL } };

/** Fresh browser storage, as the registries' modules read it. */
export function freshBrowser(search = '') {
  globalThis.window = { localStorage: memoryStorage(), sessionStorage: memoryStorage(), location: { search, origin: 'https://example.test' } };
  globalThis.localStorage = globalThis.window.localStorage;
  globalThis.sessionStorage = globalThis.window.sessionStorage;
}

export async function signupPage({ lang = 'en', from = null, purchase = null, search = '' } = {}) {
  if (purchase) buyIntent.setBuyIntent(purchase);
  const moves = [];
  const listeners = [];
  const hooks = pageHooks();
  const t = (key) => ({ 'auth.email': 'Email', 'auth.password': 'Password', 'auth.signup': 'Create account', 'auth.login': 'Log in', 'auth.hasAccount': 'Already have an account?' }[key] || key);
  const { default: Page } = await loadJsxModule('src/pages/SignupPage.jsx', {
    react: hooks.react,
    'react-router-dom': { Link: 'Link', useLocation: () => ({ pathname: '/signup', search, state: from ? { from } : null }), useNavigate: () => navigate },
    'react-i18next': { useTranslation: () => ({ t, i18n: { language: lang } }) },
    'framer-motion': { motion: { div: 'div' } },
    'lucide-react': new Proxy({}, { has: () => true, ownKeys: () => ICONS, getOwnPropertyDescriptor: (_t, key) => ({ value: key, enumerable: true, configurable: true }), get: (_t, key) => key }),
    '../lib/authContinuityFlag.js': { AUTH_CONTINUITY_ENABLED: false },
    '../lib/confirmationContinuity.js': { authEntryPath, confirmationEmailRedirect, confirmationDestinationLabel },
    '../lib/funnelTracking': { trackSignupStarted: () => {}, trackVerificationPageViewed: () => {}, trackVerificationEmailResent: () => {} },
    '../contexts/AuthContext': { useAuth: () => ({ signUp: async () => ({ data: { user: { ...SESSION.user, identities: [{}] }, session: null }, error: null }) }) },
    '../utils/supabase': { supabase: { auth: { onAuthStateChange: (fn) => { listeners.push(fn); return { data: { subscription: { unsubscribe: () => { listeners.splice(listeners.indexOf(fn), 1); } } } }; } } } },
    '../components/SEO': { default: 'SEO' }, '../components/ui/Button': { default: 'Button' }, '../components/ui/GoogleButton.jsx': { default: 'GoogleButton' },
    '../components/ui/Card.jsx': { default: 'Card' }, '../components/ui/AccountPreview.jsx': { default: 'AccountPreview' }, '../components/Logo': { default: 'Logo' },
    '../data/marketing.js': marketing, '../data/offers.js': { FREE_COURSE_HREF: '/course/a1.1' }, '../lib/placement.js': { pendingPlacement: () => null },
    '../lib/buyIntent': buyIntent, '../lib/buyIntent.js': buyIntent, '../data/pricing.js': pricing,
    '../components/CheckoutChoice.jsx': { CourseQuestions: 'CourseQuestions', CourseReviewStyle: 'CourseReviewStyle', CourseSummaryFrame: 'CourseSummaryFrame', SaveCourseButton: 'SaveCourseButton', useCourseChoice: () => ({}) },
    '../components/CoursePrice.jsx': { usePriceNow: () => NOW },
    '../components/PurchaseSummary.jsx': { default: 'PurchaseSummary', PurchaseNotes: 'PurchaseNotes', RefundLink: 'RefundLink' },
    '../components/EmailCodeForm.jsx': { default: 'EmailCodeForm' },
    '../hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) },
    '../lib/accountWords.js': { accountWord }, '../lib/purchaseContents.js': { packWords }, '../lib/firstRun.js': { FIRST_LESSON_HREF }, '../lib/taskSignupCopy.js': { signupTask }, '../lib/taskReturn.js': { letterDoorFrom },
    '../lib/signupConfirmation.js': confirmation,
  }, { window: globalThis.window, setTimeout: () => 0, clearTimeout: () => {} });
  const navigate = (to, options) => { moves.push([to, options]); };
  const render = () => hooks.render(Page);
  return { render, moves, signIn: () => [...listeners].forEach((fn) => fn('SIGNED_IN', SESSION)) };
}
const ICONS = ['Mail', 'Lock', 'Eye', 'EyeOff', 'AlertCircle', 'Loader2', 'Check', 'RefreshCw', 'CheckCircle2'];
