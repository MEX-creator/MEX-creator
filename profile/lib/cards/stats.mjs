import { fmtNum, n } from '../util.mjs';

export function build(card, { data, sample }) {
  const t = card.theme;
  const w = card.w;
  const h = card.h;
  card.frame();

  card.add(card.text('Stats', 38, 54, { size: 22, weight: 700, kind: 'fadeup', delay: 0.12 }));
  card.add(
    card.text('public GitHub numbers', 38, 76, { size: 13, fill: t.sub, kind: 'fade', delay: 0.25 })
  );
  if (sample) card.samplePill(0.6);

  const s = data.stats || {};
  const towers = [
    { label: 'Commits', value: s.commits || 0 },
    { label: 'PRs', value: s.prs || 0 },
    { label: 'Issues', value: s.issues || 0 },
    { label: 'Stars', value: s.stars || 0 },
    { label: 'Repos', value: s.repos || 0 },
  ];
  const max = Math.max(1, ...towers.map((x) => x.value));
  const maxBlocks = 11;
  const blockH = 14;
  const blockGap = 4;
  const baseline = 348;
  const padX = 38;
  const slotW = (w - 2 * padX) / towers.length;
  const towerW = 56;

  // Floor: a row of small empty squares under the towers.
  const floorCount = Math.floor((w - 2 * padX + 4) / 12);
  for (let j = 0; j < floorCount; j++) {
    card.add(
      card.rect(padX + j * 12, baseline + 6, 8, 8, t.sq[0], 2, card.anim('pop', 0.1 + j * 0.008))
    );
  }

  towers.forEach((tw, i) => {
    const cx = padX + slotW * (i + 0.5);
    const bx = cx - towerW / 2;
    const blocks =
      tw.value <= 0
        ? 1
        : Math.max(1, Math.min(maxBlocks, Math.ceil((Math.log10(tw.value + 1) / Math.log10(max + 1)) * maxBlocks)));
    const start = 0.32 + i * 0.24;

    for (let k = 0; k < blocks; k++) {
      const frac = blocks === 1 ? 1 : k / (blocks - 1);
      const shadeIdx = frac < 0.34 ? t.tower[0] : frac < 0.7 ? t.tower[1] : t.tower[2];
      const y = baseline - blockH - k * (blockH + blockGap);
      card.add(
        card.rect(bx, y, towerW, blockH, t.sq[shadeIdx], 3.5, card.anim('drop', start + k * 0.075))
      );
    }

    const topY = baseline - blocks * (blockH + blockGap);
    card.add(
      card.text(fmtNum(tw.value), cx, topY - 12, {
        size: 22,
        weight: 700,
        anchor: 'middle',
        kind: 'fadeup',
        delay: start + blocks * 0.075 + 0.05,
      })
    );
    card.add(
      card.text(tw.label, cx, baseline + 32, {
        size: 14,
        fill: t.sub,
        anchor: 'middle',
        kind: 'fade',
        delay: 0.25 + i * 0.08,
      })
    );
  });

  // Keep `n` referenced to avoid unused import lint noise in some setups.
  void n;
  void h;
}
