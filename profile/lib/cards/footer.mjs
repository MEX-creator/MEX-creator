import { textWidth, n } from '../util.mjs';

/** Footer: `git push origin main`, a bar of squares filling up, then "Everything up-to-date". */
export function build(card) {
  const t = card.theme;
  const w = card.w;
  const h = card.h;
  card.frame(24);

  const cy = h / 2;
  const cmd = '$ git push origin main';
  const cmdSize = 20;
  const cmdX = 96;
  card.add(
    card.text(cmd, cmdX, cy + 7, { size: cmdSize, weight: 700, kind: 'fadeup', delay: 0.2 })
  );

  // Progress bar of squares.
  const count = 14;
  const sq = 14;
  const gap = 5;
  const barX = cmdX + textWidth(cmd, cmdSize) + 30;
  const barY = cy - sq / 2;
  for (let k = 0; k < count; k++) {
    const x = barX + k * (sq + gap);
    card.add(card.rect(x, barY, sq, sq, t.sq[0], 3));
    card.add(
      card.rect(x, barY, sq, sq, t.sq[3], 3, card.anim('pop', 0.95 + k * 0.115))
    );
  }

  const doneX = barX + count * (sq + gap) + 18;
  const done = 'Everything up-to-date';
  const doneSize = 18;
  const maxChars = Math.floor((w - 84 - doneX) / (0.6 * doneSize));
  card.add(
    card.text(done, doneX, cy + 6.5, {
      size: doneSize,
      weight: 700,
      fill: t.accent,
      kind: 'fadeup',
      delay: 2.85,
      attrs: `textLength="${n(Math.min(textWidth(done, doneSize), maxChars * 0.6 * doneSize))}" lengthAdjust="spacingAndGlyphs"`,
    })
  );
}
