import { shortHash, truncate, textWidth } from '../util.mjs';

export function aboutHeight(config) {
  const n = Math.min(6, Math.max(1, (config.about || []).length));
  return 100 + n * 46 + 6;
}

/** About card: a `git log --graph` panel. Each line about you is a commit. */
export function build(card, { config }) {
  const t = card.theme;
  const w = card.w;
  const items = (config.about || []).slice(0, 6);
  card.frame();

  // Window dots: three small squares.
  const dotY = 34;
  [
    [44, t.sq[1], 0.1],
    [60, t.sq[2], 0.18],
    [76, t.sq[3], 0.26],
  ].forEach(([x, fill, d]) => {
    card.add(card.rect(x, dotY, 10, 10, fill, 2, card.anim('pop', d)));
  });
  card.add(
    card.text('git log --graph --oneline', 102, dotY + 10.5, {
      size: 14,
      fill: t.sub,
      kind: 'fade',
      delay: 0.3,
    })
  );

  const n = Math.max(1, items.length);
  const x0 = 66;
  const cy0 = 100;
  const step = 46;
  const lastCy = cy0 + (n - 1) * step;
  const pad = 46;

  // Branch line draws down as the commits appear.
  if (n > 1) {
    card.add(
      card.rect(x0 - 1.5, cy0, 3, lastCy - cy0, t.sq[2], 1.5, card.anim('grow', 0.15))
    );
  }

  items.forEach((item, i) => {
    const cy = cy0 + i * step;
    const base = 0.38 + i * 0.42;
    const msg = String(item.message || '');

    // Node (the newest commit gets a ring).
    if (i === 0) {
      card.add(
        `<circle cx="${x0}" cy="${cy}" r="11" fill="none" stroke="${t.accent}" stroke-width="2" opacity="0.4" ${card.anim(
          'pop',
          base
        )}/>`
      );
    }
    card.add(
      `<circle cx="${x0}" cy="${cy}" r="${i === 0 ? 6.5 : 5}" fill="${
        i === 0 ? t.accent : t.sq[2]
      }" ${card.anim('pop', base)}/>`
    );

    // Short hash made from the text and the date.
    const hash = shortHash(msg + '|' + (item.date || ''));
    const hSize = 17;
    const tx = 98;
    card.add(
      card.text(hash, tx, cy + 6, { size: hSize, fill: t.accent, kind: 'fadeup', delay: base + 0.05 })
    );
    let mx = tx + textWidth(hash, hSize) + 12;

    if (i === 0) {
      const ref = '(HEAD -> main)';
      card.add(
        card.text(ref, mx, cy + 6, {
          size: hSize,
          weight: 700,
          fill: t.accent,
          kind: 'fadeup',
          delay: base + 0.1,
        })
      );
      mx += textWidth(ref, hSize) + 14;
    }

    // Date on the right.
    const date = truncate(String(item.date || ''), 12);
    const dSize = 14;
    const dateW = textWidth(date, dSize);
    card.add(
      card.text(date, w - pad, cy + 5, {
        size: dSize,
        fill: t.sub,
        anchor: 'end',
        kind: 'fade',
        delay: base + 0.12,
      })
    );

    // Message.
    const maxChars = Math.floor((w - pad - dateW - 22 - mx) / (0.6 * hSize));
    card.add(
      card.text(truncate(msg, maxChars), mx, cy + 6, {
        size: hSize,
        kind: 'fadeup',
        delay: base + 0.08,
      })
    );
  });
}
