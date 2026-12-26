// Two decisions of the owner, each prepared as one switch and OFF (2026-12-26). `true` takes the thing off the site
// without deleting a file or a database row; `false` puts it back. Nothing else has to change.

/**
 * The introduction video on /intro shows another product's mark in its first frame. `true`: the page keeps its
 * text and its buttons and shows no video, and the floating "Watch Intro" button disappears everywhere.
 */
export const HIDE_INTRO_VIDEO = false;

/**
 * The first free podcast episode, A1.1 "Getting Started with German", is a video whose own title picture has a
 * spelling mistake ("Evreyone"). `true`: the episode leaves the podcast page and the level page.
 */
export const HIDE_MISSPELLED_PODCAST = false;

const isMisspelled = (episode) => String(episode?.sub_level || '').toUpperCase() === 'A1.1'
  && String(episode?.title_en || '').trim().toLowerCase() === 'getting started with german';

/** The podcast rows a page shows. */
export const shownPodcasts = (rows, hide = HIDE_MISSPELLED_PODCAST) => (hide ? (rows || []).filter((row) => !isMisspelled(row)) : rows || []);
