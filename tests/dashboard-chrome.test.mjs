import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromeFor, isDashboard, resetDashboardScroll } from '../src/lib/chrome.js';
import { dashboardTabTarget } from '../src/lib/dashboardTab.js';

const source = (name) => readFileSync(new URL('../src/components/' + name + '.jsx', import.meta.url), 'utf8');

test('mobile navigation follows non-course plans instead of pointing to the free course', () => {
  const target = (keys, profile = {}) => dashboardTabTarget({
    purchases: keys.map((product_key) => ({ product_key, status: 'active' })),
    profile, hasLevelAccess: () => true,
  });
  assert.equal(target(['course_b1']), '/course/b1.1');
  assert.equal(target(['course_b2']), '/course/b2.1');
  assert.equal(target(['course_b2_2']), '/course/b2.2');
  assert.equal(target([], { current_level: 'B1.2' }), '#learning-path');
  assert.equal(target([], { exam_track: 'telc_b1' }), '#learning-path');
  assert.equal(target(['a1_exam_pack']), '/start-deutsch-1-kurs');
  assert.equal(target(['telc_b1_komplett']), '/telc-b1-kurs');
  assert.equal(target(['course_a1_2', 'a1_exam_pack'], { exam_track: 'goethe_a1' }), '/course/a1.2');
  assert.equal(target([], { exam_track: 'none' }), null);
});

test('the dashboard retains the site shell but owns its next action', () => {
  for (const path of ['/dashboard', '/dashboard/']) {
    assert.equal(isDashboard(path), true);
    assert.equal(chromeFor(path), 'full');
  }
  for (const path of ['/dashboard-tools', '/course/a1.1', '/intro', '/profile']) {
    assert.equal(isDashboard(path), false);
  }
  assert.match(source('TrialBanner'), /isDashboard\(location\.pathname\)/);
  // After the trial the card stays away from the course page: the free next step and the price already lead there.
  assert.match(source('TrialBanner'), /chromeFor\(location\.pathname\) === 'course' \? null : <TrialReturnCard key=\{user\.id\} banner \/>/);
  assert.match(source('CourseReturnBar'), /isDashboard\(pathname\)/);
  assert.match(source('FloatingIntroButton'), /SUPPRESSED_ROUTES = \[[^\]]*'\/dashboard'/);
});

test('desktop and mobile offer intro and practice without a second continue button', () => {
  const nav = source('Navbar');
  assert.equal(nav.match(/to="\/intro"/g)?.length, 2);
  assert.equal(nav.match(/href="#practice"/g)?.length, 2);
  assert.match(nav, /!dashboard && \(user \? <Link to=\{continueHref\}/);
  const bottom = source('BottomNav');
  assert.match(bottom, /COURSE_LEVELS\.includes\(selected\) && hasLevelAccess\(selected\)/);
  assert.match(bottom, /readDashboardLevel\(user\.id\)/);
  assert.match(bottom, /'dm-dashboard-level'/);
  // The top menu retains in-page practice. The bottom tab must reach the
  // same public library from every page, including the dashboard.
  assert.match(bottom, /key: 'library', [^}]*href: '\/library\/', [^}]*fullLoad: true/);
  assert.doesNotMatch(bottom, /dashboard && tab\.key === '(?:practice|library)'/);
  const page = readFileSync(new URL('../src/pages/DashboardPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /<a href=\{lang === 'ar' \? '\/ar\/library\/' : '\/library\/'\}/);
});

test('new dashboard journeys reset scroll while Back and explicit anchors keep their destinations', () => {
  for (const path of ['/listening/a1.2', '/reading/a1.2', '/analyze/', '/profile', '/speaking/']) {
    assert.equal(resetDashboardScroll('/dashboard', path, '', 'PUSH'), true);
    assert.equal(resetDashboardScroll(path, '/dashboard', '', 'PUSH'), true);
    assert.equal(resetDashboardScroll(path, '/dashboard', '', 'POP'), false);
    assert.equal(resetDashboardScroll('/dashboard', path, '#task', 'PUSH'), false);
  }
  assert.equal(resetDashboardScroll('/dashboard', '/dashboard', '#practice', 'PUSH'), false);
  assert.equal(resetDashboardScroll('/profile', '/vocabulary', '', 'PUSH'), false);
});

test('dashboard anchors and the speaking level follow the learner’s choice', () => {
  const bottom = source('BottomNav');
  assert.ok(bottom.includes("tab.key === 'home' ? '#main'"));
  assert.ok(bottom.includes("(hash || '#main') === anchor"));
  assert.ok(source('Navbar').includes("location.hash === '#practice'"));
  const page = readFileSync(new URL('../src/pages/DashboardPage.jsx', import.meta.url), 'utf8');
  assert.ok(page.includes('/speaking/?level=${level}'));
});
