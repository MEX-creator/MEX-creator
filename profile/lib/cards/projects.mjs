import { truncate, textWidth, wrapText, n } from '../util.mjs';

/** Small heading card that sits above the four project cards. */
export function buildHeading(card) {
  const t = card.theme;
  card.frame(22);

  const sqCount = 8;
  const sqSize = 10;
  const sqGap = 6;
  const y = (card.h - sqSize) / 2;
  for (let k = 0; k < sqCount; k++) {
    const fill = k % 3 === 2 ? t.sq[3] : k % 3 === 1 ? t.sq[2] : t.sq[1];
    card.add(
      card.rect(46 + k * (sqSize + sqGap), y, sqSize, sqSize, fill, 2.5, card.anim('pop', 0.14 + k * 0.04))
    );
  }
  const titleX = 46 + sqCount * (sqSize + sqGap) + 16;
  card.add(card.text('Projects', titleX, card.h / 2 + 8, { size: 22, weight: 700, kind: 'fadeup', delay: 0.42 }));
  card.add(
    card.text('things I build and break', card.w - 46, card.h / 2 + 7, {
      size: 14,
      fill: t.sub,
      anchor: 'end',
      kind: 'fade',
      delay: 0.55,
    })
  );
}

/** One project card (half width, 630 wide). Wrapped in a link in README when `url` is set. */
export function buildProject(card, { config }, project, index) {
  const t = card.theme;
  const w = card.w;
  const pad = 38;
  card.frame(22);

  const lang = truncate(String(project.language || ''), 14);
  const langColor = /^#[0-9a-fA-F]{6}$/.test(project.color || '') ? project.color : t.sq[3];
  const lSize = 13;
  const langW = textWidth(lang, lSize);

  // Top-right: language dot + name.
  let nameMax = Math.floor((w - 2 * pad - 210 - langW - 16) / (0.6 * 20));
  const name = truncate(String(project.name || ''), Math.max(8, nameMax));
  card.add(card.text(name, pad, 54, { size: 20, weight: 700, kind: 'fadeup', delay: 0.16 }));
  if (lang) {
    card.add(
      `<circle cx="${n(w - pad - langW - 12)}" cy="49" r="5" fill="${langColor}" ${card.anim('pop', 0.34)}/>`
    );
    card.add(
      card.text(lang, w - pad, 53.5, {
        size: lSize,
        fill: t.sub,
        anchor: 'end',
        kind: 'fade',
        delay: 0.34,
      })
    );
  }

  // Description: up to two lines.
  const dSize = 15;
  const maxChars = Math.floor((w - 2 * pad) / (0.6 * dSize));
  const lines = wrapText(project.description || '', maxChars, 2);
  lines.forEach((line, li) => {
    card.add(
      card.text(line, pad, 88 + li * 23, {
        size: dSize,
        fill: t.sub,
        kind: 'fadeup',
        delay: 0.42 + li * 0.1,
      })
    );
  });

  // Tags as small pills along the bottom.
  const tags = (project.tags || []).slice(0, 4);
  let x = pad;
  const y = card.h - 48;
  tags.forEach((tagRaw, k) => {
    const tag = truncate(String(tagRaw), 16);
    const tw = textWidth(tag, 12) + 22;
    if (x + tw > w - pad) return;
    card.add(
      `<g><rect x="${n(x)}" y="${n(y)}" width="${n(tw)}" height="24" rx="12" fill="${
        t.panel
      }" stroke="${t.panelBorder}" stroke-width="1.2"/>${card.text(tag, x + 11, y + 16.5, {
        size: 12,
        fill: t.text,
        kind: 'fade',
        delay: 0.85 + index * 0.04 + k * 0.08,
      })}</g>`
    );
    x += tw + 8;
  });
}
