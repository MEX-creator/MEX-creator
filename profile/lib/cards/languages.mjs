import { contrast, mix, truncate } from '../util.mjs';

export function visibleLanguages(data, config) {
  const hide = new Set(((config && config.hideLanguages) || []).map((n) => String(n).toLowerCase()));
  return (data.languages || []).filter((l) => l && l.name && !hide.has(String(l.name).toLowerCase()));
}

export function languageColors(data, theme, config) {
  const langs = visibleLanguages(data, config).map((l) => ({ ...l }));
  if (!langs.length) return { langs: [], counts: [], colors: [] };
  const totalPct = langs.reduce((s, l) => s + (Number(l.percent) || 0), 0) || 100;
  const norm = langs.map((l) => ((Number(l.percent) || 0) / totalPct) * 100);
  const counts = norm.map((p) => Math.floor(p));
  let rem = 100 - counts.reduce((a, b) => a + b, 0);
  const order = norm
    .map((p, i) => ({ i, frac: p - Math.floor(p) }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < order.length && rem > 0; k++, rem--) counts[order[k].i]++;
  // Any remainder beyond the language count goes to the biggest language.
  if (counts.length) counts[0] += Math.max(0, rem);

  const colors = langs.map((l) => {
    let c = /^#[0-9a-fA-F]{6}$/.test(l.color || '') ? l.color : '#A98F8B';
    // Keep very low-contrast colours readable on the card.
    if (contrast(c, theme.card) < 1.35) c = mix(c, theme.text, theme.dark ? 0.45 : 0.35);
    return c;
  });

  return { langs, counts, colors };
}

export function build(card, { data, sample, config }) {
  const t = card.theme;
  const w = card.w;
  card.frame();

  card.add(card.text('Languages', 38, 54, { size: 22, weight: 700, kind: 'fadeup', delay: 0.12 }));
  card.add(
    card.text('one square is 1% of my code', 38, 76, { size: 13, fill: t.sub, kind: 'fade', delay: 0.25 })
  );
  if (sample) card.samplePill(0.6);

  const { langs, counts, colors } = languageColors(data, t, config);

  // 10x10 grid: 100 squares, each square is 1%.
  const sqSize = 26;
  const gap = 6;
  const pitch = sqSize + gap;
  const gx = 38;
  const gy = 92;

  if (langs.length) {
    const owner = [];
    counts.forEach((c, li) => {
      for (let k = 0; k < c; k++) owner.push(li);
    });
    while (owner.length < 100) owner.push(0);
    for (let idx = 0; idx < 100; idx++) {
      const li = owner[idx] ?? 0;
      const col = idx % 10;
      const row = Math.floor(idx / 10);
      card.add(
        card.rect(
          gx + col * pitch,
          gy + row * pitch,
          sqSize,
          sqSize,
          colors[li] || t.sq[2],
          5,
          card.anim('pop', 0.25 + idx * 0.027)
        )
      );
    }
  } else {
    for (let idx = 0; idx < 100; idx++) {
      card.add(
        card.rect(gx + (idx % 10) * pitch, gy + Math.floor(idx / 10) * pitch, sqSize, sqSize, t.sq[0], 5)
      );
    }
  }

  // Legend on the right (top 6 languages, the rest grouped as Other).
  const lx = gx + 10 * pitch + 34;
  const labelX = lx + 24;
  const rightX = w - 38;
  const rows = [];
  const top = langs.slice(0, 6);
  top.forEach((l, i) => rows.push({ name: l.name, color: colors[i], pct: counts[i] }));
  const restCount = counts.slice(6).reduce((a, b) => a + b, 0);
  if (restCount > 0) rows.push({ name: 'Other', color: t.sub, pct: restCount });

  const startY = 104;
  const step = 34;
  rows.forEach((r, i) => {
    const y = startY + i * step;
    card.add(
      card.rect(lx, y - 12, 14, 14, r.color, 3.5, card.anim('pop', 2.05 + i * 0.07))
    );
    const name = truncate(r.name, Math.floor((rightX - 38 - labelX) / (0.6 * 15)));
    card.add(
      card.text(name, labelX, y, {
        size: 15,
        kind: 'fadeup',
        delay: 2.12 + i * 0.07,
      })
    );
    card.add(
      card.text(`${r.pct}%`, rightX, y, {
        size: 15,
        weight: 700,
        anchor: 'end',
        kind: 'fadeup',
        delay: 2.16 + i * 0.07,
      })
    );
  });
}
