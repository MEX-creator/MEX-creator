import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../fonts');
const files = {
  400: path.join(dir, 'JetBrainsMono-Regular.ttf'),
  700: path.join(dir, 'JetBrainsMono-Bold.ttf'),
};
const fonts = {};
for (const [w, f] of Object.entries(files)) {
  if (fs.existsSync(f)) fonts[w] = fs.readFileSync(f);
}

const cache = new Map();

/** Build @font-face CSS with JetBrains Mono cut down to the letters this card uses. */
export async function fontFaceCss(chars) {
  const text = [...new Set([...chars])].filter((c) => c >= ' ').sort().join('') || ' ';
  let css = '';
  for (const w of [400, 700]) {
    if (!fonts[w]) continue;
    const key = w + '|' + text;
    let b64 = cache.get(key);
    if (!b64) {
      const out = await subsetFont(fonts[w], text, { targetFormat: 'woff2' });
      b64 = out.toString('base64');
      cache.set(key, b64);
    }
    css += `@font-face{font-family:'JBM';font-style:normal;font-weight:${w};src:url(data:font/woff2;base64,${b64}) format('woff2')}`;
  }
  return css;
}
