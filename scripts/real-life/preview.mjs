// Build an isolated, credential-free preview using the real dashboard component.
// Optionally pass a single provider draft as JSON. Drafts never enter the catalog.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import postcss from 'postcss';
import tailwind from 'tailwindcss';
import config from '../../tailwind.config.js';
import { parseLesson } from '../../src/lib/realLifeLesson.js';

const [, , file, sample, candidate] = process.argv;
function readDraft() {
  if (!file) return null;
  const input = JSON.parse(readFileSync(file, 'utf8'));
  if (sample === undefined) return parseLesson(input);
  const chosen = input.samples?.[Number(sample) - 1]?.candidates?.[Number(candidate) - 1];
  if (!chosen?.lesson) throw new Error('Select a successful sample and candidate, numbered from 1.');
  return parseLesson(chosen.lesson);
}
const draft = readDraft();
const entry = `
  import { createRoot } from 'react-dom/client';
  import { useEffect } from 'react';
  import { MemoryRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
  import Practice from './src/components/dashboard/RealLifePractice.jsx';
  import { realLifeTask } from './src/lib/realLifePractice.js';
  function Handoff() {
    const location = useLocation();
    const level = new URLSearchParams(location.search).get('level').toUpperCase();
    const task = realLifeTask(location.state?.realLifeTopic, level);
    return <div className="rounded-2xl border border-rule bg-white p-6">
      <p className="font-bold text-siegel">AI speaking · {level}</p>
      <h1 className="mt-3 font-display text-3xl">{task.lektion}</h1>
      <p lang="de" className="my-4 text-lg">{task.promptDe}</p>
      <p lang="de">{task.hintWords.join(' · ')}</p>
      <p className="mt-4 text-sm text-graphite">This is a preview of the handoff. A signed-in lesson opens the speaking setup here. No microphone or AI service is connected in this file.</p>
      <Link className="mt-5 inline-block font-bold text-siegel underline" to="/">Back to practice</Link>
    </div>
  }
  function Preview() {
    useEffect(() => {
      const open = document.querySelector('[aria-controls="real-life-practice"]');
      open.focus();
      open.click();
    }, []);
    return <MemoryRouter>
    <main className="mx-auto max-w-3xl px-5 py-12 font-body text-siegel-deep">
      <p className="mb-6 text-sm font-bold text-graphite">DeutschMeister · Local preview</p>
      <Routes>
        <Route path="/" element={<Practice userId="preview" level="A1.1" onAction={()=>{}} previewLesson={PREVIEW_DRAFT} />} />
        <Route path="/speaking/" element={<Handoff />} />
      </Routes>
    </main>
    </MemoryRouter>;
  }
  createRoot(document.getElementById('root')).render(<Preview />);
`;
const result = await build({
  stdin: { contents: entry, loader: 'jsx', resolveDir: process.cwd() },
  define: { 'process.env.NODE_ENV': '"production"', PREVIEW_DRAFT: JSON.stringify(draft) },
  bundle: true, minify: true, write: false, jsx: 'automatic',
});
const { css } = await postcss([tailwind({
  ...config, content: [{ raw: entry, extension: 'jsx' },
    './src/components/dashboard/RealLifePractice.jsx', './src/components/ui/Button.jsx'],
})]).process('@tailwind base; @tailwind components; @tailwind utilities;', { from: undefined });
const inline = css.replace(/url\(['"]?\/fonts\/([\w.-]+\.woff2)['"]?\)/g,
  (_, font) => 'url(data:font/woff2;base64,' + readFileSync('public/fonts/' + font).toString('base64') + ')');
const dir = resolve('.cache/real-life');
mkdirSync(dir, { recursive: true });
const output = resolve(dir, draft ? 'draft.html' : 'practice.html');
writeFileSync(output, '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>German for your life · DeutschMeister</title><style>' + inline +
  '</style><body class="bg-paper-sunk"><div id="root"></div><script>' + result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + '</script></body></html>');
console.log(output);
