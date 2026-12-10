import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { person, contact, beats, resume } from './src/content.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Static HTML of every beat and the résumé, injected into #root at build time so crawlers and
// ATS scrapers that don't run JavaScript still read the full content. React replaces it on load.
function prerenderContent() {
  const beatHtml = beats
    .map((b) => {
      const r = b.readout
        ? `<p>${esc(r_(b.readout))}</p>`
        : '';
      return `<section><h2>${esc(b.headline)}</h2>${b.lines.map((l) => `<p>${esc(l)}</p>`).join('')}${r}${(b.more || []).map((m) => `<p>${esc(m)}</p>`).join('')}${b.credit ? `<p>${esc(b.credit)}</p>` : ''}</section>`;
    })
    .join('');
  const exp = resume.experience
    .map((e) => `<h3>${esc(e.org)}</h3>${e.roles.map((r) => `<h4>${esc(r.title)} · ${esc(r.dates)}</h4><ul>${r.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>`).join('')}`)
    .join('');
  const skills = resume.skills.map((g) => `<li><strong>${esc(g.domain)}:</strong> ${esc(g.items.join(', '))}</li>`).join('');
  const pubs = resume.publications.map((p) => `<p>${esc(p.citation)} <a href="${p.href}">${p.href}</a></p>`).join('');
  const portrait = person.portrait
    ? `<img src="./${person.portrait.jpg}" alt="${esc(person.portrait.alt)}" width="240" height="300">`
    : '';
  return `<div class="prerender"><h1>${esc(person.name)}</h1>${portrait}<p>${esc(person.headline)}</p><p>${esc(person.shortBio)}</p>
<p><a href="mailto:${contact.email.value}">${esc(contact.email.value)}</a> · <a href="${contact.linkedin}">LinkedIn</a></p>
${beatHtml}<h2>Experience</h2>${exp}<h2>Publications</h2>${pubs}<h2>Skills</h2><ul>${skills}</ul><h2>Education</h2><ul>${resume.education.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>`;
}
// JSON-LD Person for search engines, from content.js so no fact is typed twice. No job title until
// the role is confirmed (content.js marks it TODO confirm).
function jsonLd() {
  const data = { '@context': 'https://schema.org', '@type': 'Person', name: person.name, sameAs: [contact.linkedin] };
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}
function r_(r) {
  return r.before ? `${r.label}: ${r.before} → ${r.after}` : `${r.value} ${r.unit || ''} ${r.label}`;
}

function staticExtras() {
  let outDir = 'dist';
  return {
    name: 'portfolio-static-extras',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    transformIndexHtml(html) {
      return html.replace('<!--prerender-->', prerenderContent()).replace('<!--jsonld-->', jsonLd());
    },
    closeBundle() {
      // /lab placeholder route for static hosting, plus a 404 that falls back to the app.
      const html = readFileSync(resolve(outDir, 'index.html'), 'utf8');
      mkdirSync(resolve(outDir, 'lab'), { recursive: true });
      writeFileSync(resolve(outDir, 'lab', 'index.html'), html.replaceAll('"./', '"../'));
      writeFileSync(resolve(outDir, '404.html'), html);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), staticExtras()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
    // Vendor code in its own chunks, so a change to the scene doesn't bust the cached three.js and
    // post-processing downloads. All three load only with the stage (behind the lazy import).
    rolldownOptions: {
      output: {
        codeSplitting: {
          // only the matched modules: by default a group also drags in their dependencies (React)
          includeDependenciesRecursively: false,
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 30 },
            { name: 'post', test: /node_modules[\\/](postprocessing|n8ao|@react-three[\\/]postprocessing)[\\/]/, priority: 20 },
          ],
        },
      },
    },
  },
});
