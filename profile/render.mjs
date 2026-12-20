import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Card } from './lib/card.mjs';
import { finalizeSvg, validateSvg } from './lib/svg.mjs';
import { makeTheme } from './lib/theme.mjs';
import { sampleData, isValidData } from './lib/sample.mjs';
import { escAttr, fmtNum } from './lib/util.mjs';
import * as header from './lib/cards/header.mjs';
import * as about from './lib/cards/about.mjs';
import * as stack from './lib/cards/stack.mjs';
import * as stats from './lib/cards/stats.mjs';
import * as languages from './lib/cards/languages.mjs';
import * as streak from './lib/cards/streak.mjs';
import * as projects from './lib/cards/projects.mjs';
import * as links from './lib/cards/links.mjs';
import * as footer from './lib/cards/footer.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const cardsDir = path.join(here, 'cards');
const dataFile = path.join(here, 'data', 'github.json');

const config = JSON.parse(fs.readFileSync(path.join(here, 'config.json'), 'utf8'));

// ---------- Data: real numbers if fetched, sample data otherwise ----------
let data = null;
let sample = true;
if (fs.existsSync(dataFile)) {
  try {
    const d = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    if (isValidData(d)) {
      data = d;
      sample = false;
    } else {
      console.warn('profile/data/github.json is incomplete. Using sample data.');
    }
  } catch (err) {
    console.warn(`Could not read profile/data/github.json (${err.message}). Using sample data.`);
  }
}
if (!data) {
  data = sampleData();
  sample = true;
}

// ---------- Photo ----------
const avatarFile = ['avatar.jpg', 'avatar.jpeg', 'avatar.png', 'avatar.webp']
  .map((f) => path.join(here, f))
  .find((f) => fs.existsSync(f));
const avatar = await header.loadPhoto(avatarFile);
if (!avatar) {
  console.warn('No profile/avatar.jpg found. The header uses a placeholder mosaic.');
}

const ctx = { config, data, sample, avatar };
const displayName = config.name || config.headerName || 'Profile';

// ---------- Card list ----------
const entries = [];
const add = (e) => entries.push(e);

add({
  name: 'header',
  w: 1280,
  h: 420,
  T: 13,
  layout: 'full',
  alt: `${displayName} — ${config.role || 'developer'}${config.location ? ', ' + config.location : ''}`,
  build: header.build,
});

add({
  name: 'about',
  w: 1280,
  h: about.aboutHeight(config),
  T: 12,
  layout: 'full',
  alt: `About ${displayName}: a git log of what I am building`,
  build: about.build,
});

add({
  name: 'stack',
  w: 1280,
  h: stack.stackHeight(config),
  T: 12,
  layout: 'full',
  alt: `Tech stack: ${(config.stack || []).map((s) => (typeof s === 'string' ? s : s.name)).join(', ')}`,
  build: stack.build,
});

add({
  name: 'stats',
  w: 630,
  h: 420,
  T: 12,
  layout: 'half',
  alt: `GitHub stats: ${fmtNum(data.stats.commits)} commits, ${fmtNum(data.stats.prs)} pull requests, ${fmtNum(
    data.stats.issues
  )} issues, ${fmtNum(data.stats.stars)} stars, ${fmtNum(data.stats.repos)} repos`,
  build: stats.build,
});

add({
  name: 'languages',
  w: 630,
  h: 420,
  T: 12,
  layout: 'half',
  alt: `Most used languages: ${languages
    .visibleLanguages(data, config)
    .map((l) => `${l.name}`)
    .join(', ')}`,
  build: languages.build,
});

add({
  name: 'streak',
  w: 1280,
  h: 320,
  T: 12,
  layout: 'full',
  alt: `Contribution graph for the last year: ${fmtNum(data.totalContributions)} contributions, longest streak ${
    data.longestStreak?.days || 0
  } days`,
  build: streak.build,
});

add({
  name: 'projects-heading',
  w: 1280,
  h: 88,
  T: 12,
  layout: 'full',
  alt: 'Projects',
  build: projects.buildHeading,
});

(config.projects || []).slice(0, 4).forEach((p, i) => {
  add({
    name: `project-${i + 1}`,
    w: 630,
    h: 176,
    T: 12,
    layout: 'half',
    href: p.url || null,
    alt: `${p.name} — ${p.description || ''}`.trim(),
    build: (card, c) => projects.buildProject(card, c, p, i),
  });
});

(config.links || []).forEach((l, i) => {
  add({
    name: `link-${i + 1}`,
    w: 290,
    h: 92,
    T: 12,
    layout: 'button',
    href: l.url || null,
    alt: `${l.label || 'Link'}${l.url ? ' — ' + l.url : ''}`,
    build: (card, c) => links.build(card, c, l, i),
  });
});

add({
  name: 'footer',
  w: 1280,
  h: 128,
  T: 12,
  layout: 'full',
  alt: 'git push origin main — everything up-to-date',
  build: footer.build,
});

// ---------- Render every card in light and dark ----------
fs.mkdirSync(cardsDir, { recursive: true });
const keep = new Set();
const problems = [];
let totalBytes = 0;

for (const e of entries) {
  for (const mode of ['light', 'dark']) {
    const theme = makeTheme(mode);
    const card = new Card({ w: e.w, h: e.h, theme, T: e.T });
    e.build(card, ctx);
    const svg = await finalizeSvg(card, { title: e.alt });
    const issues = validateSvg(svg);
    for (const issue of issues) problems.push(`${e.name}-${mode}.svg: ${issue}`);
    const file = `${e.name}-${mode}.svg`;
    fs.writeFileSync(path.join(cardsDir, file), svg);
    keep.add(file);
    totalBytes += Buffer.byteLength(svg);
  }
}

// Remove stale card files from earlier runs.
for (const f of fs.readdirSync(cardsDir)) {
  if (f.endsWith('.svg') && !keep.has(f)) fs.unlinkSync(path.join(cardsDir, f));
}

// ---------- README.md ----------
const WIDTH = { full: 100, half: 49, button: 23 };

function picture(e) {
  return (
    `<picture>\n` +
    `<source media="(prefers-color-scheme: dark)" srcset="profile/cards/${e.name}-dark.svg">\n` +
    `<source media="(prefers-color-scheme: light)" srcset="profile/cards/${e.name}-light.svg">\n` +
    `<img alt="${escAttr(e.alt)}" src="profile/cards/${e.name}-light.svg" width="${WIDTH[e.layout]}%">\n` +
    `</picture>`
  );
}

function item(e) {
  const pic = picture(e);
  return e.href ? `<a href="${escAttr(e.href)}">${pic}</a>` : pic;
}

const rows = [];
for (let i = 0; i < entries.length; ) {
  const e = entries[i];
  if (e.layout === 'full') {
    rows.push([e]);
    i++;
  } else if (e.layout === 'half') {
    const row = [e];
    if (entries[i + 1] && entries[i + 1].layout === 'half') row.push(entries[i + 1]);
    rows.push(row);
    i += row.length;
  } else {
    const row = [];
    while (entries[i] && entries[i].layout === 'button') row.push(entries[i++]);
    rows.push(row);
  }
}

const readme =
  `<!-- Generated by profile/render.mjs. Edit profile/config.json, then run: npm run render -->\n\n` +
  `<div align="center">\n` +
  rows.map((row) => row.map(item).join(' ')).join('\n') +
  `\n</div>\n`;
fs.writeFileSync(path.join(root, 'README.md'), readme);

// ---------- Manifest for the local preview ----------
const manifest = {
  generatedAt: new Date().toISOString(),
  sample,
  rows: rows.map((row) => row.map((e) => ({ name: e.name, alt: e.alt, layout: e.layout, href: e.href || null }))),
};
fs.writeFileSync(path.join(cardsDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

// ---------- Report ----------
console.log(`Rendered ${entries.length} cards x 2 themes (${keep.size} SVG files, ${(totalBytes / 1024).toFixed(0)} KB).`);
console.log(`Data: ${sample ? 'SAMPLE data (run fetch.mjs with GITHUB_TOKEN for real numbers)' : 'real GitHub data from ' + (data.fetchedAt || 'github.json')}`);
console.log(`Photo: ${avatar ? path.basename(avatarFile) : 'placeholder mosaic (add profile/avatar.jpg)'}`);
if (problems.length) {
  console.error(`\n${problems.length} problem(s) found:`);
  for (const p of problems) console.error(' - ' + p);
  process.exit(1);
}
console.log('All SVGs are valid.');
