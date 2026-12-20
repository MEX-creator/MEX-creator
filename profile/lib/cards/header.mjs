import fs from 'node:fs';
import sharp from 'sharp';
import { hash, truncate } from '../util.mjs';
import { MONO, textWidth } from '../card.mjs';

// 5x7 pixel font for the header name.
const GLYPHS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
};

const GRID = 40;

function lumOf([r, g, b]) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/**
 * Read the photo with sharp. Returns 40x40 cells: -1 for plain background, 0..6 for face shades.
 * Returns null when there is no photo; the card then draws a soft placeholder mosaic.
 */
export async function loadPhoto(file) {
  if (!file || !fs.existsSync(file)) return null;
  try {
    const { data } = await sharp(file)
      .rotate()
      .resize(GRID, GRID, { fit: 'cover', position: sharp.strategy.attention })
      .flatten({ background: '#ffffff' })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const px = (x, y) => {
      const i = (y * GRID + x) * 3;
      return [data[i], data[i + 1], data[i + 2]];
    };

    // Average the four corners to estimate the plain background colour.
    let bg = [0, 0, 0];
    let cnt = 0;
    for (const [cx, cy] of [
      [0, 0],
      [GRID - 1, 0],
      [0, GRID - 1],
      [GRID - 1, GRID - 1],
    ]) {
      for (let dy = 0; dy < 3; dy++) {
        for (let dx = 0; dx < 3; dx++) {
          const p = px(cx === 0 ? dx : cx - dx, cy === 0 ? dy : cy - dy);
          bg[0] += p[0];
          bg[1] += p[1];
          bg[2] += p[2];
          cnt++;
        }
      }
    }
    bg = bg.map((v) => v / cnt);
    const bgLum = Math.max(0.25, lumOf(bg));

    // Collect the subject (everything that is not the plain background).
    const cells = new Int8Array(GRID * GRID).fill(-1);
    const lums = [];
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const p = px(x, y);
        const dist = Math.abs(p[0] - bg[0]) + Math.abs(p[1] - bg[1]) + Math.abs(p[2] - bg[2]);
        const l = lumOf(p);
        if (dist < 46 || l > bgLum * 0.93) continue;
        cells[y * GRID + x] = 0;
        lums.push(l);
      }
    }
    if (!lums.length) return null;
    // Stretch the subject's own brightness range over the 7 shades, so face details stay visible.
    lums.sort((a, b) => a - b);
    const lo = lums[Math.floor(lums.length * 0.04)];
    const hi = lums[Math.floor(lums.length * 0.96)];
    const span = Math.max(hi - lo, 0.08);
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        if (cells[y * GRID + x] < 0) continue;
        const l = lumOf(px(x, y));
        const d = Math.max(0, Math.min(1, (hi - l) / span));
        cells[y * GRID + x] = Math.max(0, Math.min(6, Math.round(Math.pow(d, 0.85) * 6)));
      }
    }
    return { cells };
  } catch (err) {
    console.warn(`Could not read the photo: ${err.message}`);
    return null;
  }
}

function placeholderCells() {
  const cells = new Int8Array(GRID * GRID).fill(-1);
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const dx = (x - 19.5) / 12.5;
      const dy = (y - 21) / 15.5;
      const r = dx * dx + dy * dy;
      if (r < 1) cells[y * GRID + x] = Math.max(1, Math.min(6, Math.round((1 - r) * 7)));
    }
  }
  return { cells };
}

export function build(card, ctx) {
  const t = card.theme;
  const { config, avatar } = ctx;

  card.frame();

  // ---------- Left: photo as a 40x40 grid of squares ----------
  const cells = (avatar || placeholderCells()).cells;
  const pitch = 8.9;
  const sq = 7.4;
  const rx = 1.7;
  const px0 = 46;
  const py0 = (card.h - GRID * pitch) / 2;

  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const v = cells[y * GRID + x];
      const fill = v < 0 ? t.sq[0] : t.photo[v];
      const d = 0.12 + (x + y) * 0.009 + ((hash('p' + x + ',' + y) % 100) / 100) * 0.05;
      card.add(
        card.rect(px0 + x * pitch, py0 + y * pitch, sq, sq, fill, rx, card.anim('pop', d))
      );
    }
  }

  // ---------- Right: name in the 5x7 pixel font ----------
  const letters = String(config.headerName || config.name || 'YOU')
    .toUpperCase()
    .replace(/[^A-Z0-9.\- ]/g, '')
    .replace(/\s+/g, '')
    .slice(0, 8);
  const cols = Math.max(1, letters.length) * 6 - 1;
  const rows = 7;
  const regionX = 448;
  const regionW = card.w - regionX - 46;
  const p = Math.min(20, regionW / cols);
  const gx = regionX + (regionW - cols * p) / 2;
  const gy = 96;
  const gridH = rows * p;
  const cell = p - 2.4;
  const crx = Math.min(3.4, p * 0.2);

  // Soft light sweep (defined before use).
  card.def(
    `<linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">` +
      `<stop offset="0" stop-color="#ffffff" stop-opacity="0"/>` +
      `<stop offset="0.5" stop-color="#ffffff" stop-opacity="${t.dark ? 0.5 : 0.8}"/>` +
      `<stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>`
  );

  for (let c = 0; c < cols; c++) {
    const li = Math.floor(c / 6);
    const lc = c % 6;
    const glyph = GLYPHS[letters[li]] || GLYPHS.O;
    for (let r = 0; r < rows; r++) {
      const x = gx + c * p;
      const y = gy + r * p;
      const on = lc < 5 && glyph[r][lc] === '1';
      const key = c + ',' + r;
      if (on) {
        const shade = t.photo[3 + (hash('n' + key) % 4)]; // bright accent shades
        const d = 1.65 + c * 0.028 + r * 0.004;
        card.add(card.rect(x, y, cell, cell, shade, crx, card.anim('pop', d)));
      } else {
        // Contribution graph background: dim squares, a random graph that fades as the name lights.
        card.add(card.rect(x, y, cell, cell, t.sq[0], crx, 'opacity="0.85"'));
        const rv = hash('r' + key);
        if ((rv % 100) < (lc === 5 ? 30 : 58)) {
          const shade = t.sq[1 + ((rv >> 8) % 2)];
          const d = ((rv >> 16) % 100) / 100 * 0.05;
          card.add(card.rect(x, y, cell, cell, shade, crx, `opacity="0" ${card.anim('flick', d)}`));
        }
      }
    }
  }

  // Sweep bar travels across the name once per loop, right after the name is lit.
  card.add(
    `<rect x="${gx - 240}" y="${gy - 14}" width="180" height="${gridH + 28}" rx="24" fill="url(#sweep)" opacity="0" ${card.anim(
      'sweep',
      0.05
    )}/>`
  );

  // ---------- Role and location ----------
  const cx = gx + (cols * p) / 2;
  const role = truncate(config.role || '', Math.floor(regionW / (MONO * 21)));
  const roleY = gy + gridH + 60;
  if (role) {
    card.add(
      card.text(role, cx, roleY, { size: 21, weight: 700, anchor: 'middle', kind: 'fadeup', delay: 2.75 })
    );
  }
  const loc = String(config.location || '').toUpperCase();
  if (loc) {
    card.add(
      card.text(loc, cx, roleY + 36, {
        size: 15,
        anchor: 'middle',
        fill: t.sub,
        kind: 'fadeup',
        delay: 2.95,
        spacing: 2.5,
      })
    );
  }
}
