import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escAttr } from './lib/util.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const cardsDir = path.join(here, 'cards');
const manifestFile = path.join(cardsDir, 'manifest.json');
const port = Number(process.env.PORT || 3000);

if (!fs.existsSync(manifestFile)) {
  console.error('profile/cards/manifest.json is missing. Run "npm run render" first.');
  process.exit(1);
}
const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));

const WIDTH = { full: 100, half: 49, button: 23 };

function readmeHtml(mode) {
  return manifest.rows
    .map((row) => {
      const items = row
        .map((e) => {
          const img = `<img src="/cards/${e.name}-${mode}.svg" alt="${escAttr(e.alt)}" style="width:${
            WIDTH[e.layout]
          }%">`;
          return e.href ? `<a href="${escAttr(e.href)}" target="_blank" rel="noopener">${img}</a>` : img;
        })
        .join(' ');
      return `<div class="row">${items}</div>`;
    })
    .join('\n');
}

function page() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Profile cards — preview</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #0b0d10; color: #e6edf3; font: 14px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; }
  header { position: sticky; top: 0; z-index: 5; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; padding: 12px 20px; background: #161b22; border-bottom: 1px solid #30363d; }
  header h1 { margin: 0; font-size: 15px; font-weight: 700; }
  header .meta { color: #8b949e; font-size: 12px; }
  .btns { display: flex; gap: 6px; }
  .btns button { font: inherit; font-size: 12px; padding: 6px 12px; border-radius: 6px; border: 1px solid #30363d; background: #21262d; color: #e6edf3; cursor: pointer; }
  .btns button.on { background: #E1141A; border-color: #E1141A; color: #fff; }
  main { display: flex; gap: 24px; padding: 24px 20px 60px; overflow-x: auto; align-items: flex-start; }
  body.only-light .pane.dark, body.only-dark .pane.light { display: none; }
  .pane { flex: 0 0 auto; border-radius: 12px; overflow: hidden; border: 1px solid #30363d; }
  .pane .label { padding: 8px 14px; font-size: 12px; background: #161b22; color: #8b949e; border-bottom: 1px solid #30363d; }
  .pane .canvas { width: 900px; padding: 20px; }
  .pane.light .canvas { background: #ffffff; }
  .pane.dark .canvas { background: #0d1117; }
  .readme { width: 860px; margin: 0 auto; text-align: center; }
  .row { font-size: 0; line-height: 0; }
  .row img { display: inline-block; height: auto; vertical-align: middle; }
  .row a { display: inline-block; }
  .note { padding: 0 20px 30px; color: #8b949e; font-size: 12px; }
</style>
</head>
<body>
<header>
  <div>
    <h1>Profile cards preview</h1>
    <div class="meta">GitHub README width: 860px · ${manifest.sample ? 'sample data' : 'real GitHub data'} · rendered ${escAttr(
      manifest.generatedAt
    )}</div>
  </div>
  <div class="btns">
    <button data-mode="both" class="on">Side by side</button>
    <button data-mode="light">Light</button>
    <button data-mode="dark">Dark</button>
  </div>
</header>
<main>
  <section class="pane light">
    <div class="label">GitHub light</div>
    <div class="canvas"><div class="readme">
${readmeHtml('light')}
    </div></div>
  </section>
  <section class="pane dark">
    <div class="label">GitHub dark</div>
    <div class="canvas"><div class="readme">
${readmeHtml('dark')}
    </div></div>
  </section>
</main>
<div class="note">Each card loops: build, hold, clear, build again. With reduced motion on, the cards show the finished state and do not move.</div>
<script>
  const btns = [...document.querySelectorAll('.btns button')];
  btns.forEach((b) => b.addEventListener('click', () => {
    btns.forEach((x) => x.classList.toggle('on', x === b));
    document.body.classList.toggle('only-light', b.dataset.mode === 'light');
    document.body.classList.toggle('only-dark', b.dataset.mode === 'dark');
  }));
</script>
</body>
</html>`;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/' || url.pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(page());
    return;
  }
  if (url.pathname.startsWith('/cards/')) {
    const file = path.basename(url.pathname);
    const full = path.join(cardsDir, file);
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(fs.readFileSync(full));
      return;
    }
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Preview running at http://localhost:${port}`);
});
