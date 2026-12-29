import { lazy, Suspense, useLayoutEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigationType } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ProgressProvider } from './contexts/ProgressContext';
import { SubscriptionProvider } from './contexts/SubscriptionContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CourseReturnBar from './components/CourseReturnBar';
import BottomNav from './components/BottomNav';
import LemonSqueezyProvider from './components/LemonSqueezyProvider';
import ProtectedRoute from './components/ProtectedRoute';
import TaskSignupDoor from './components/TaskSignupDoor.jsx';
import WritingRoute from './components/WritingRoute.jsx';
import SubscriptionGuard from './components/SubscriptionGuard';
import ExamSubscriptionGuard from './components/ExamSubscriptionGuard';
import PurchaseGuard from './components/PurchaseGuard';
import LevelSubscriptionGuard from './components/LevelSubscriptionGuard';
import EmailVerificationGate from './components/EmailVerificationGate';
import OnboardingGate from './components/onboarding/OnboardingGate';
import TrialBanner from './components/TrialBanner';
import FloatingIntroButton from './components/FloatingIntroButton';
import SessionTimeoutModal from './components/SessionTimeoutModal';
import { useSessionTimeout } from './hooks/useSessionTimeout';
import { chromeFor, resetDashboardScroll } from './lib/chrome.js';
import { useLessonLang } from './lib/lesson/lessonLang.js';
import { Loader2 } from 'lucide-react';

// Lazy-loaded page components for code splitting
const LoginPage = lazy(() => import('./pages/LoginPage'));
const SignupPage = lazy(() => import('./pages/SignupPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const UpdatePasswordPage = lazy(() => import('./pages/UpdatePasswordPage'));
const EditionPage = lazy(() => import('./pages/EditionPage'));
const FirstPartPage = lazy(() => import('./pages/FirstPartPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const LevelPage = lazy(() => import('./pages/LevelPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const ReadingLessonPage = lazy(() => import('./pages/ReadingLessonPage'));
const SubscriptionPage = lazy(() => import('./pages/SubscriptionPage'));
const SubscriptionSuccessPage = lazy(() => import('./pages/SubscriptionSuccessPage'));
const AppLauncher = lazy(() => import('./pages/AppLauncher'));
const ExercisePlayer = lazy(() => import('./pages/Listening/ExercisePlayer'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const ReadingSectionPage = lazy(() => import('./pages/ReadingSectionPage'));
const ReadingLessonsPage = lazy(() => import('./pages/ReadingLessonsPage'));
const ListeningHome = lazy(() => import('./pages/Listening/ListeningHome'));
const LevelExercises = lazy(() => import('./pages/Listening/LevelExercises'));
const SpeakingPage = lazy(() => import('./pages/SpeakingPage'));
const LevelTest = lazy(() => import('./pages/LevelTest'));
const VideoLibraryPage = lazy(() => import('./pages/VideoLibraryPage'));
const VideoDetailPage = lazy(() => import('./pages/VideoDetailPage'));
const IntroPage = lazy(() => import('./pages/IntroPage'));
const AdminApp = lazy(() => import('./pages/admin/AdminApp.jsx'));
const PodcastsPage = lazy(() => import('./pages/PodcastsPage'));
const VocabularySectionPage = lazy(() => import('./pages/VocabularySectionPage'));
const SentenceXRay = lazy(() => import('./pages/SentenceXRay'));
const FAQPage = lazy(() => import('./pages/FAQPage'));
const UeberUnsPage = lazy(() => import('./pages/UeberUnsPage'));
const SupportPage = lazy(() => import('./pages/SupportPage'));
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage'));
const IntroSlides = lazy(() => import('./components/onboarding/IntroSlides'));
const TelcB1KursPage = lazy(() => import('./pages/TelcB1KursPage'));
const StartDeutsch1KursPage = lazy(() => import('./pages/StartDeutsch1KursPage'));
const GoetheA2KursPage = lazy(() => import('./pages/GoetheA2KursPage'));
const A11PhasePage = lazy(() => import('./pages/A11PhasePage'));
const A12PhasePage = lazy(() => import('./pages/A12PhasePage'));
const A21PhasePage = lazy(() => import('./pages/A21PhasePage'));
const A22PhasePage = lazy(() => import('./pages/A22PhasePage'));
const CourseHomePage = lazy(() => import('./pages/CourseHomePage'));
const CourseLessonPage = lazy(() => import('./pages/CourseLessonPage'));
const GuidePracticePage = lazy(() => import('./pages/GuidePracticePage.jsx'));
const LessonPlayerPage = lazy(() => import('./pages/lesson/LessonPlayerPage'));
const CheckpointPage = lazy(() => import('./pages/lesson/CheckpointPage'));
const ReviewPage = lazy(() => import('./pages/lesson/ReviewPage'));
const CourseCompletePage = lazy(() => import('./pages/CourseCompletePage'));
const CourseCertificatePage = lazy(() => import('./pages/CourseCertificatePage'));
const ModelltestHub = lazy(() => import('./pages/Modelltest/ModelltestHub'));
const ModelltestOverview = lazy(() => import('./pages/Modelltest/ModelltestOverview'));
const ModelltestRun = lazy(() => import('./pages/Modelltest/ModelltestRun'));
const ModelltestResult = lazy(() => import('./pages/Modelltest/ModelltestResult'));
const SchreibenPage = lazy(() => import('./pages/SchreibenPage'));

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <Loader2 className="w-8 h-8 animate-spin text-graphite" />
    </div>
  );
}

function SessionTimeoutWrapper() {
  const { showWarning, stayLoggedIn } = useSessionTimeout();
  return <SessionTimeoutModal show={showWarning} onStay={stayLoggedIn} />;
}

/**
 * App chrome that must NOT render inside the admin panel: the panel owns its
 * own shell (sidebar, banner, filter bar) and the learner-facing floating
 * elements (intro button, trial banner, course return bar, footer, bottom
 * nav) would overlap its rail.
 */
function OutsideAdmin({ children }) {
  const { pathname } = useLocation();
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return null;
  return children;
}

/**
 * The app shell: which chrome wraps the routed page is decided per route by
 * src/lib/chrome.js. The lesson player, checkpoints and the review deck get
 * NO navbar, footer or bottom tabs (a focused stage with the page's own
 * "← A1.1" exit); the course home keeps the navbar and tabs but drops the
 * marketing footer; everything else gets the full chrome. Hook order is
 * stable: the shell always renders, only its children vary.
 */
function Shell() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef(pathname);
  useLayoutEffect(() => {
    const from = previousPath.current;
    previousPath.current = pathname;
    // A pushed dashboard link starts a new task. Leave Back, in-page links
    // and task-specific focus (e.g. Speaking) to their own restoration.
    if (resetDashboardScroll(from, pathname, hash, navigationType)) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [pathname, hash, navigationType]);
  const [lessonLang] = useLessonLang();
  const chrome = ['/course/edition', '/course/first'].includes(pathname) ? 'player' : chromeFor(pathname);
  const focused = chrome === 'player';
  // Only the course speaks German on request (Deutsch-Modus); every other page of the app is English.
  const de = lessonLang === 'de' && pathname.startsWith('/course/');
  return (
              <div className="min-h-screen bg-paper print:min-h-0 print:bg-white">
                {/* Keyboard users land here first and can jump the nav. The SPA
                    had no skip link and no <main> landmark at all. */}
                <a
                  href="#main"
                  className="sr-only focus:not-sr-only focus:absolute focus:z-[200] focus:top-3 focus:left-3 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-white focus:text-ink focus:shadow-overlay focus:ring-2 focus:ring-siegel"
                >
                  {de ? 'Zum Inhalt springen' : 'Skip to content'}
                </a>
                {!focused && <Navbar />}
                {!focused && <OutsideAdmin><TrialBanner /></OutsideAdmin>}
                {/* Course home (chrome === 'course') also hides this: the course
                    home is a focused screen (it first went for overlapping the
                    removed FirstRunTour, docs/evaluation/screenshots/a11-w1-home.jpg). */}
                {!focused && chrome !== 'course' && <OutsideAdmin><FloatingIntroButton /></OutsideAdmin>}
                <SessionTimeoutWrapper />
                {/* min-h-screen reserves the page's height across route swaps. A
                    guard that redirects (ProtectedRoute's <Navigate>) commits an
                    EMPTY main for a frame; without the floor the footer jumped
                    from below the fold to 80px under the navbar and back — two
                    full-viewport shifts, CLS 2.0 on /dashboard → /login. */}
                <main id="main" tabIndex={-1} className="min-h-screen">
                <Suspense fallback={<PageLoader />}>
                  {/* Only for a visitor without a session on a writing task or the
                      practice-test overview: the sign-up page that names the task.
                      Every route below keeps its own guard. */}
                  <TaskSignupDoor>
                  <Routes>
                    {/* Public routes */}
                    {/* No "/" route on purpose. In production netlify.toml serves the
                        Astro-built homepage (astro-site/src/pages/index.astro) at "/", and
                        the SPA only ever handles the allow-listed routes below. The SPA
                        used to carry its own divergent LandingPage here, which no link
                        could reach after the August remediation made every in-app "/"
                        link a full page load — two homepages, one of them dead. On the
                        Vite dev server "/" now falls through to NotFoundPage; open
                        astro-site to work on the real homepage. */}
                    <Route path="/germany-practice" element={<GuidePracticePage />} />
                    <Route path="/intro" element={<IntroPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/signup" element={<SignupPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />
                    <Route path="/update-password" element={<UpdatePasswordPage />} />
                    <Route path="/verify-email" element={<VerifyEmailPage />} />
                    <Route
                      path="/onboarding"
                      element={
                        <ProtectedRoute>
                          <EmailVerificationGate>
                            <IntroSlides />
                          </EmailVerificationGate>
                        </ProtectedRoute>
                      }
                    />

                    {/* Subscription/pricing pages (require auth only, not subscription).
                        No OnboardingGate on /subscription or /subscription/success: a
                        signed-out Buy resumes here after signup (postAuthPath →
                        /subscription?buy=<key>) on an account whose onboarding is not
                        done yet, and the gate rendered IntroSlides instead, whose exits
                        dropped the checkout. The intro still runs on /dashboard and the
                        other OnboardingGate routes (/course/** has none).
                        tests/purchase-route-gates.test.mjs */}
                    <Route
                      path="/subscription"
                      element={
                        <ProtectedRoute>
                          <EmailVerificationGate>
                            <SubscriptionPage />
                          </EmailVerificationGate>
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/faq" element={<FAQPage />} />
                    <Route path="/ueber-uns" element={<UeberUnsPage />} />
                    {/* Help & feedback — deliberately NO guard. The ticket form lived only
                        on /profile behind SubscriptionGuard, unreachable for every account
                        without a live trial or subscription (0 tickets from 1,685 accounts).
                        The page handles signed-out itself. Not crawlable: noindex, no
                        prerender, no sitemap; netlify.toml rewrites /support. */}
                    <Route path="/support" element={<SupportPage />} />
                    {/* No /vergleich routes — the Astro-built comparison pages
                        (astro-site/src/pages/vergleich/) win in production and the
                        SPA rewrites were deliberately removed; the SPA twins were
                        dead code and got deleted in the renovation. */}
                    {/* No /leitfaden routes on purpose, for the same reason as "/" above.
                        A guide is data in astro-site/src/data/guides/ rendered by
                        pages/leitfaden/[slug].astro, and Netlify serves those real static
                        files before the non-forced /leitfaden/* rewrite below them. The SPA
                        carried a hand-written TelcB1Page twin that nothing could reach —
                        the second "two copies, one dead" pair in this file — so it was
                        deleted. Add a guide in astro-site, never here. */}
                    <Route path="/video-library" element={<VideoLibraryPage />} />
                    <Route path="/video-library/:id" element={<VideoDetailPage />} />
                    <Route path="/podcasts" element={<PodcastsPage />} />
                    <Route path="/level-test" element={<LevelTest />} />
                    {/* Course areas — one-time product entitlements, gated by
                        PurchaseGuard (purchases table), not the subscription:
                        a bought course stays reachable after its included AI Practice
                        window expires. Also in netlify.toml's SPA allow-list. */}
                    <Route
                      path="/telc-b1-kurs"
                      element={
                        <PurchaseGuard productKey="telc_b1_komplett">
                          <EmailVerificationGate>
                            <TelcB1KursPage />
                          </EmailVerificationGate>
                        </PurchaseGuard>
                      }
                    />
                    {/* Same course-area posture, but the A1 band has no
                        standalone one-time product — the plan is included
                        with AI Practice/trial or the A1 course, so this gates on
                        LevelSubscriptionGuard's band-top-sublevel access
                        (a1.2), not PurchaseGuard. */}
                    <Route
                      path="/start-deutsch-1-kurs"
                      element={
                        <LevelSubscriptionGuard level="a1.2" programme="start-deutsch-1">
                          <EmailVerificationGate>
                            <StartDeutsch1KursPage />
                          </EmailVerificationGate>
                        </LevelSubscriptionGuard>
                      }
                    />
                    {/* The A2 band's twin of /start-deutsch-1-kurs: the
                        Goethe-A2 30-day exam plan (Course Factory Wave 6
                        PR B), included with AI Practice/trial or the A2 course, so
                        gated on the band's top sublevel (a2.2). */}
                    <Route
                      path="/goethe-a2-kurs"
                      element={
                        <LevelSubscriptionGuard level="a2.2">
                          <EmailVerificationGate>
                            <GoetheA2KursPage />
                          </EmailVerificationGate>
                        </LevelSubscriptionGuard>
                      }
                    />
                    {/* The A1.1-Phase 28-day plan (Course Factory Wave 2 PR D) —
                        a1.1 is a free level, so this gates on
                        LevelSubscriptionGuard's a1.1 branch, which is open to
                        every logged-in user (isLevelFree short-circuits the
                        subscription check but the route still sits below
                        EmailVerificationGate like every other course area). */}
                    <Route
                      path="/a1-1-phase"
                      element={
                        <LevelSubscriptionGuard level="a1.1">
                          <EmailVerificationGate>
                            <A11PhasePage />
                          </EmailVerificationGate>
                        </LevelSubscriptionGuard>
                      }
                    />
                    {/* The A1.2-Phase 28-day plan (Course Factory Wave 3 PR D) —
                        a1.2 is NOT free, so LevelSubscriptionGuard here is the
                        real paid gate (AI Practice/trial or the A1 course), the same
                        one /level/a1.2 and the Abschlusstest A1.2 sit behind. */}
                    <Route
                      path="/a1-2-phase"
                      element={
                        <LevelSubscriptionGuard level="a1.2">
                          <EmailVerificationGate>
                            <A12PhasePage />
                          </EmailVerificationGate>
                        </LevelSubscriptionGuard>
                      }
                    />
                    {/* The A2.1-Phase 28-day plan (Course Factory Wave 4 PR D2) —
                        a2.1 is a paid level, so LevelSubscriptionGuard is the
                        real gate (AI Practice/trial or the A2 course), the same one
                        /level/a2.1 and the Abschlusstest A2.1 sit behind. */}
                    <Route
                      path="/a2-1-phase"
                      element={
                        <LevelSubscriptionGuard level="a2.1">
                          <EmailVerificationGate>
                            <A21PhasePage />
                          </EmailVerificationGate>
                        </LevelSubscriptionGuard>
                      }
                    />
                    {/* The A2.2-Phase 28-day plan (Course Factory Wave 5 PR D2) —
                        the second paid half of the A2 band; same gate shape,
                        level="a2.2", ending at the Abschlusstest A2.2 and the
                        Goethe-A2 Übungstest. */}
                    <Route
                      path="/a2-2-phase"
                      element={
                        <LevelSubscriptionGuard level="a2.2">
                          <EmailVerificationGate>
                            <A22PhasePage />
                          </EmailVerificationGate>
                        </LevelSubscriptionGuard>
                      }
                    />
                    <Route
                      path="/subscription/success"
                      element={
                        <ProtectedRoute>
                          <EmailVerificationGate>
                            <SubscriptionSuccessPage />
                          </EmailVerificationGate>
                        </ProtectedRoute>
                      }
                    />

                    {/* Dashboard (auth + email verification + subscription/trial or a
                        bought product). freeFallback: a signed-in learner without
                        that access lands on the course they can open, never the
                        paywall: login, the confirmation link and every "Zum
                        Dashboard" button land here. tests/dashboard-free-fallback.test.mjs */}
                    <Route
                      path="/dashboard"
                      element={
                        <SubscriptionGuard freeFallback>
                          <EmailVerificationGate>
                            <OnboardingGate>
                              <DashboardPage />
                            </OnboardingGate>
                          </EmailVerificationGate>
                        </SubscriptionGuard>
                      }
                    />
                    {/* Profile is account management, not paid content: the only
                        self-service account deletion (Art. 17), the exam goal and
                        the settings. Behind SubscriptionGuard it was unreachable for
                        every expired-trial, free and refunded account. Paid-only
                        parts inside check access themselves (profilePlanAction
                        answers "Upgrade" without paid access).
                        tests/account-access.test.mjs */}
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute>
                          <EmailVerificationGate>
                            <OnboardingGate>
                              <ProfilePage />
                            </OnboardingGate>
                          </EmailVerificationGate>
                        </ProtectedRoute>
                      }
                    />
                    {/* The home-screen app's start_url (public/manifest.webmanifest):
                        a launcher that goes where this learner can learn. Not
                        crawlable: not prerendered, not in the sitemap; netlify.toml
                        rewrites /start. tests/app-launcher.test.mjs */}
                    <Route path="/start" element={<AppLauncher />} />

                    {/* The guided courses (decision 2026-09-08): /course/:level is
                        the course home (unit path), /course/:level/:itemId one
                        lesson, plus completion and certificate. Same gate as
                        /level/:level — the guard reads :level from the route. */}
                    <Route path="/course/edition" element={<ProtectedRoute><EmailVerificationGate><EditionPage /></EmailVerificationGate></ProtectedRoute>} />
                    {/* The free first part of A2.1 to B2.2: open to everybody, no account (src/data/firstParts.js). */}
                    <Route path="/course/first" element={<FirstPartPage />} />
                    <Route path="/course/:level" element={<LevelSubscriptionGuard><EmailVerificationGate><CourseHomePage /></EmailVerificationGate></LevelSubscriptionGuard>} />
                    <Route path="/course/:level/complete" element={<LevelSubscriptionGuard><EmailVerificationGate><CourseCompletePage /></EmailVerificationGate></LevelSubscriptionGuard>} />
                    <Route path="/course/:level/certificate" element={<LevelSubscriptionGuard><EmailVerificationGate><CourseCertificatePage /></EmailVerificationGate></LevelSubscriptionGuard>} />
                    <Route path="/course/:level/l/:nr" element={<LevelSubscriptionGuard><EmailVerificationGate><LessonPlayerPage /></EmailVerificationGate></LevelSubscriptionGuard>} />
                    <Route path="/course/:level/checkpoint/:nr" element={<LevelSubscriptionGuard><EmailVerificationGate><CheckpointPage /></EmailVerificationGate></LevelSubscriptionGuard>} />
                    <Route path="/course/:level/review" element={<LevelSubscriptionGuard><EmailVerificationGate><ReviewPage /></EmailVerificationGate></LevelSubscriptionGuard>} />
                    <Route path="/course/:level/:itemId" element={<LevelSubscriptionGuard><EmailVerificationGate><CourseLessonPage /></EmailVerificationGate></LevelSubscriptionGuard>} />

                    {/* Level-aware routes — A1.1 is free, others require auth + email verification + subscription */}
                    <Route
                      path="/level/:level"
                      element={
                        <LevelSubscriptionGuard>
                          <EmailVerificationGate>
                            <OnboardingGate>
                              <LevelPage />
                            </OnboardingGate>
                          </EmailVerificationGate>
                        </LevelSubscriptionGuard>
                      }
                    />

                    {/* No /grammar routes — grammar is served ENTIRELY by the Astro
                        build (hub, level lists, and the full interactive lesson with
                        its user_grammar_progress write via
                        astro-site/src/lib/grammarProgress.js). The SPA used to carry a
                        second 1,500-line lesson implementation reachable only via
                        in-app <Link>s — two different lessons on one URL, decided by
                        how you arrived. All in-app grammar links are full-load <a>
                        tags now (trailing-slash class). Deleted in the renovation. */}

                    {/* Reading — section overview is public, level pages are level-gated */}
                    <Route path="/reading" element={<ReadingSectionPage />} />
                    <Route
                      path="/reading/:level"
                      element={
                        <LevelSubscriptionGuard>
                          <EmailVerificationGate>
                            <OnboardingGate>
                              <ReadingLessonsPage />
                            </OnboardingGate>
                          </EmailVerificationGate>
                        </LevelSubscriptionGuard>
                      }
                    />
                    <Route
                      path="/reading/:level/:lessonId"
                      element={
                        <LevelSubscriptionGuard>
                          <EmailVerificationGate>
                            <OnboardingGate>
                              <ReadingLessonPage />
                            </OnboardingGate>
                          </EmailVerificationGate>
                        </LevelSubscriptionGuard>
                      }
                    />

                    {/* Vocabulary — section overview is public */}
                    <Route path="/vocabulary" element={<VocabularySectionPage />} />

                    {/* Listening — section overview is public, level pages are level-gated */}
                    <Route path="/listening" element={<ListeningHome />} />
                    <Route
                      path="/listening/:level"
                      element={
                        <LevelSubscriptionGuard>
                          <EmailVerificationGate>
                            <OnboardingGate>
                              <LevelExercises />
                            </OnboardingGate>
                          </EmailVerificationGate>
                        </LevelSubscriptionGuard>
                      }
                    />
                    <Route
                      path="/listening/:level/:exerciseNumber"
                      element={
                        <LevelSubscriptionGuard>
                          <EmailVerificationGate>
                            <OnboardingGate>
                              <ExercisePlayer />
                            </OnboardingGate>
                          </EmailVerificationGate>
                        </LevelSubscriptionGuard>
                      }
                    />

                    {/* Mock exams — timed practice tests behind the subscription
                        (part of the paid value; A1.1-free stays free elsewhere).
                        The hub stays AI Practice/trial-only (SubscriptionGuard, unchanged);
                        the three exam-specific routes below use
                        ExamSubscriptionGuard, which additionally admits a
                        band-course buyer for their own band's mock (gated on
                        the band's top sublevel — see that component's header).
                        Also in netlify.toml's SPA allow-list; noindex via the
                        app shell like /telc-b1-kurs. */}
                    <Route
                      path="/modelltest"
                      element={
                        <SubscriptionGuard>
                          <EmailVerificationGate>
                            <OnboardingGate>
                              <ModelltestHub />
                            </OnboardingGate>
                          </EmailVerificationGate>
                        </SubscriptionGuard>
                      }
                    />
                    <Route
                      path="/modelltest/:examSlug"
                      element={
                        <ExamSubscriptionGuard>
                          <EmailVerificationGate>
                            <OnboardingGate>
                              <ModelltestOverview />
                            </OnboardingGate>
                          </EmailVerificationGate>
                        </ExamSubscriptionGuard>
                      }
                    />
                    <Route
                      path="/modelltest/:examSlug/run"
                      element={
                        <ExamSubscriptionGuard>
                          <EmailVerificationGate>
                            <OnboardingGate>
                              <ModelltestRun />
                            </OnboardingGate>
                          </EmailVerificationGate>
                        </ExamSubscriptionGuard>
                      }
                    />
                    <Route
                      path="/modelltest/:examSlug/result/:attemptId"
                      element={
                        <ExamSubscriptionGuard>
                          <EmailVerificationGate>
                            <OnboardingGate>
                              <ModelltestResult />
                            </OnboardingGate>
                          </EmailVerificationGate>
                        </ExamSubscriptionGuard>
                      }
                    />

                    {/* Writing: the page opens for everybody, a guest's text stays on
                        the device (WritingRoute). The AI cost is gated server-side
                        in evaluate-writing.mjs (JWT identity + per-tier limits). */}
                    <Route
                      path="/schreiben"
                      element={
                        <WritingRoute>
                          <EmailVerificationGate>
                            <OnboardingGate>
                              <SchreibenPage />
                            </OnboardingGate>
                          </EmailVerificationGate>
                        </WritingRoute>
                      }
                    />
                    <Route
                      path="/schreiben/:examSlug"
                      element={
                        <WritingRoute>
                          <EmailVerificationGate>
                            <OnboardingGate>
                              <SchreibenPage />
                            </OnboardingGate>
                          </EmailVerificationGate>
                        </WritingRoute>
                      }
                    />

                    {/* Speaking — fully gated (AI costs) */}
                    <Route
                      path="/speaking"
                      element={
                        <EmailVerificationGate>
                          <OnboardingGate>
                            <SpeakingPage />
                          </OnboardingGate>
                        </EmailVerificationGate>
                      }
                    />

                    {/* Sentence X-Ray — public tool */}
                    <Route path="/analyze" element={<SentenceXRay />} />

                    {/* Admin panel — every /admin/* route lives in src/pages/admin/AdminApp.jsx.
                        The role check is server-side (admin-session); ProtectedRoute only
                        guarantees a signed-in user. netlify.toml rewrites /admin and /admin/*. */}
                    <Route
                      path="/admin/*"
                      element={
                        <ProtectedRoute>
                          <EmailVerificationGate>
                            <AdminApp />
                          </EmailVerificationGate>
                        </ProtectedRoute>
                      }
                    />

                    {/* 404 page */}
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                  </TaskSignupDoor>
                </Suspense>
                </main>
                <OutsideAdmin><CourseReturnBar /></OutsideAdmin>
                {chrome === 'full' && <OutsideAdmin><Footer /></OutsideAdmin>}
                {/* Mobile app tabs (signed-in only); pb clearance lives on the
                    wrapper so the fixed bar never covers page-end content. Not
                    in the player: its bottom primary button is the only thing
                    a thumb should find there. */}
                {!focused && <OutsideAdmin><BottomNav /></OutsideAdmin>}
              </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SubscriptionProvider>
          <LemonSqueezyProvider>
          <ThemeProvider>
            <ProgressProvider>
              <Shell />
            </ProgressProvider>
          </ThemeProvider>
          </LemonSqueezyProvider>
        </SubscriptionProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
