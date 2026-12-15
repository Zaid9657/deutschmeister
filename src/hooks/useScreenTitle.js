import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { restoreScreenTitle, screenTitleOf } from '../lib/screenTitle.js';

/**
 * The tab title and the document language of a course screen (2026-11-25): the course screens sit behind sign-in or
 * preview and carry no head tags of their own, so every Lektion, checkpoint and review had the site's generic title,
 * and `<html lang>` stayed English in Deutsch-Modus. Not for public pages: those use components/SEO.jsx.
 *
 * The title effect also re-runs when the pathname changes: the shell resets the tab title on every navigation
 * (CMP-006), so a screen that stays mounted across a route change with an unchanged title must set it again.
 * On cleanup the earlier title comes back only if this screen's title is still the one in the tab.
 */
export function useScreenTitle(title, lang) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!title) return undefined;
    const before = document.title;
    const set = screenTitleOf(title);
    document.title = set;
    return () => { restoreScreenTitle(document, set, before); };
  }, [title, pathname]);
  useEffect(() => {
    if (!lang) return undefined;
    const before = document.documentElement.lang;
    document.documentElement.lang = lang;
    return () => { document.documentElement.lang = before; };
  }, [lang]);
}
