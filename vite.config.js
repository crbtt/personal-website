import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { person, contact, beats, resume, press } from './src/content.js';

const txt = (l) => (typeof l === 'string' ? l : l.text);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Static HTML of every beat and the résumé, injected into #root at build time so crawlers and
// ATS scrapers that don't run JavaScript still read the full content. React replaces it on load.
function prerenderContent() {
  const beatHtml = beats
    .map((b) => {
      const r = b.readout
        ? `<p>${esc(r_(b.readout))}</p>`
        : '';
      return `<section><h2>${esc(b.headline)}</h2>${b.lines.map((l) => `<p>${esc(txt(l))}</p>`).join('')}${b.recent ? `<p>${esc(b.recent.label)}</p><ul>${b.recent.items.map((x) => `<li>${esc(txt(x))}</li>`).join('')}</ul>` : ''}${r}${(b.more || []).map((m) => `<p>${esc(txt(m))}</p>`).join('')}${(b.about || []).map((m) => `<p>${esc(txt(m))}</p>`).join('')}${b.credit ? `<p>${esc(b.credit)}</p>` : ''}</section>`;
    })
    .join('');
  const exp = resume.experience
    .map((e) => `<h3>${esc(e.org)}</h3>${e.roles.map((r) => `<h4>${esc(r.title)} · ${esc(r.dates)}</h4><ul>${r.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>`).join('')}`)
    .join('');
  const skills = resume.skills.map((g) => `<li><strong>${esc(g.domain)}:</strong> ${esc(g.items.join(', '))}</li>`).join('');
  const pubs = resume.publications.map((p) => `<p>${esc(p.citation)} <a href="${p.href}">${p.href}</a></p>`).join('');
  const portrait = person.portrait
    ? `<img src="./${person.portrait.webp}" alt="${esc(person.portrait.alt)}" width="240" height="300">`
    : '';
  const featured = press.map((p) => `<li><a href="${p.href}">${esc(p.title)}</a> (${esc(p.source)}): ${esc(p.note)}</li>`).join('');
  return `<div class="prerender"><h1>${esc(person.name)}</h1>${portrait}<p>${esc(person.headline)}</p><p>${esc(person.currentRole.title)} · ${esc(person.currentRole.org)} · ${esc(person.location)}</p><p>${esc(person.expertise)}</p><p>${esc(person.shortBio)}</p>
<p><a href="mailto:${contact.email.value}">${esc(contact.email.value)}</a> · <a href="${contact.linkedin}">LinkedIn</a> · <a href="${contact.github.value}">GitHub</a> · <a href="./${contact.resumePdf.value}">Résumé (PDF)</a></p>
${beatHtml}<h2>Experience</h2>${exp}<h2>Publications</h2>${pubs}<h2>Featured in</h2><ul>${featured}</ul><h2>Skills</h2><ul>${skills}</ul><h2>Education</h2><ul>${resume.education.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>`;
}
// JSON-LD Person for search engines, from content.js so no fact is typed twice.
function jsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: person.name,
    jobTitle: person.currentRole.title,
    worksFor: { '@type': 'Organization', name: person.currentRole.org },
    email: `mailto:${contact.email.value}`,
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'Westmont College' },
    sameAs: [contact.linkedin, contact.github.value],
  };
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}
function r_(r) {
  return r.before ? `${r.label}: ${r.before} → ${r.after}` : `${r.value} ${r.unit || ''} ${r.label}`;
}

// Starts the 3D download with the page instead of after the main script has run. Only for visits that will
// show the 3D: the checks are App.jsx's (reduced motion, readStills, saveData). Low priority, so it doesn't
// hold up the page's own script and styles.
function preload3d(bundle) {
  const stage = Object.values(bundle || {}).find((c) => c.type === 'chunk' && c.isDynamicEntry && c.facadeModuleId?.endsWith('Stage.jsx'));
  if (!stage) return ''; // the dev server
  const files = [stage.fileName, ...stage.imports.filter((f) => !bundle[f]?.isEntry)].map((f) => `./${f}`);
  return `<script>
      (function () {
        try {
          if (/\\/lab\\/?$/.test(location.pathname) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
          var s = new URLSearchParams(location.search).has('3d') ? '3d' : sessionStorage.getItem('jc-stills');
          var touch = matchMedia('(pointer: coarse)').matches, c = navigator.connection;
          if (s !== '3d' && touch && (s === 'slow' || (c && (c.saveData === true || /^(slow-2g|2g|3g)$/.test(c.effectiveType))))) return;
          ${JSON.stringify(files)}.forEach(function (href) {
            var l = document.createElement('link');
            l.rel = 'modulepreload';
            l.crossOrigin = '';
            l.fetchPriority = 'low';
            l.href = href;
            document.head.appendChild(l);
          });
        } catch (e) {}
      })();
    </script>`;
}

function staticExtras() {
  let outDir = 'dist';
  return {
    name: 'portfolio-static-extras',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    transformIndexHtml(html, ctx) {
      return html.replace('<!--prerender-->', prerenderContent()).replace('<!--jsonld-->', jsonLd()).replace('<!--preload3d-->', preload3d(ctx.bundle));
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
