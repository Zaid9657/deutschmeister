import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import sharp from 'sharp';
import { courseGuide } from '../src/data/courseGuide.js';

test('every catalogue scene has smaller phone candidates without changing desktop selection', async () => {
  const page = await readFile(new URL('../astro-site/src/pages/courses/index.astro', import.meta.url), 'utf8');
  assert.match(page, /<picture>\s*<source media="\(max-width: 480px\)" type="image\/webp"[\s\S]*?-480\.webp 480w, [\s\S]*?-720\.webp 720w[\s\S]*?<Scene[\s\S]*?<\/picture>/);
  for (const { scene } of Object.values(courseGuide)) {
    const original = (await stat(new URL(`../public/art/scenes/${scene}-800.webp`, import.meta.url))).size;
    for (const width of [480, 720]) {
      const candidate = await readFile(new URL(`../public/art/catalogue/${scene}-${width}.webp`, import.meta.url));
      assert.equal((await sharp(candidate).metadata()).width, width);
      assert.ok(candidate.length < original * 0.8, `${scene}-${width} should save at least 20% against the 800px fallback`);
    }
  }
});
