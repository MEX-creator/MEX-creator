import { fmtNum, fmtRange, n } from '../util.mjs';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function build(card, { data, sample }) {
  const t = card.theme;
  const w = card.w;
  card.frame();

  card.add(card.text('Streak', 44, 54, { size: 22, weight: 700, kind: 'fadeup', delay: 0.12 }));
  card.add(
    card.text('my year in contributions', 44, 76, { size: 13, fill: t.sub, kind: 'fade', delay: 0.25 })
  );
  if (sample) card.samplePill(0.6);

  const days = (data.calendar || []).slice().sort((a, b) => (a.date < b.date ? -1 : 1));
  const size = 13;
  const gap = 4;
  const pitch = size + gap;
  const gx = 44;
  const gy = 112;

  const first = new Date((days[0]?.date || '2026-01-01') + 'T00:00:00Z');
  const offset = first.getUTCDay(); // 0 = Sunday
  const cols = Math.ceil((days.length + offset) / 7);

  const longest = data.longestStreak || { days: 0, start: null, end: null };
  const lsStart = longest.start || null;
  const lsEnd = longest.end || null;
  const sIdx = t.streakIndex;
  const maxCount = Math.max(1, ...days.map((d) => d.count || 0));

  // Month labels above the graph.
  let lastMonth = -1;
  for (let c = 0; c < cols; c++) {
    const dayIdx = c * 7 - offset;
    const refIdx = Math.max(0, dayIdx);
    if (refIdx >= days.length) break;
    const d = new Date(days[refIdx].date + 'T00:00:00Z');
    const m = d.getUTCMonth();
    const firstDayInCol = dayIdx < 0 || dayIdx >= days.length ? days[Math.max(0, refIdx)] : days[refIdx];
    const dom = new Date(firstDayInCol.date + 'T00:00:00Z').getUTCDate();
    if (m !== lastMonth && dom <= 7) {
      lastMonth = m;
      card.add(
        card.text(MONTHS[m], gx + c * pitch, gy - 12, {
          size: 12,
          fill: t.sub,
          kind: 'fade',
          delay: 0.2 + c * 0.01,
        })
      );
    }
  }

  let streakIdx = 0;
  days.forEach((d, i) => {
    const col = Math.floor((offset + i) / 7);
    const row = (offset + i) % 7;
    const x = gx + col * pitch;
    const y = gy + row * pitch;
    const count = d.count || 0;
    const inStreak = d.date >= (lsStart || '') && d.date <= (lsEnd || '') && count > 0;

    if (inStreak) {
      card.add(
        card.rect(x, y, size, size, t.sq[sIdx], 3, card.anim('pop', 1.55 + streakIdx * 0.045))
      );
      streakIdx++;
    } else {
      let shade = 0;
      if (count > 0) shade = Math.min(3, Math.ceil((count / maxCount) * 3));
      card.add(
        card.rect(
          x,
          y,
          size,
          size,
          t.sq[shade],
          shade === 0 ? 2.5 : 3,
          card.anim('pop', 0.12 + col * 0.016 + row * 0.006)
        )
      );
    }
  });

  // Right panel with the three numbers.
  const panelX = Math.max(gx + cols * pitch + 26, 968);
  const panelW = w - 40 - panelX;
  card.add(
    card.rect(panelX - 18, 100, 1.5, 196, t.border, 0, 'opacity="0.9"')
  );

  const cur = data.currentStreak || { days: 0, start: null, end: null };
  const blocks = [
    {
      label: 'TOTAL CONTRIBUTIONS',
      value: fmtNum(data.totalContributions ?? 0),
      sub: 'in the last year',
    },
    {
      label: 'CURRENT STREAK',
      value: `${cur.days} ${cur.days === 1 ? 'day' : 'days'}`,
      sub: cur.days > 0 ? fmtRange(cur.start, cur.end) : 'no active streak',
    },
    {
      label: 'LONGEST STREAK',
      value: `${longest.days} ${longest.days === 1 ? 'day' : 'days'}`,
      sub: longest.days > 0 ? fmtRange(longest.start, longest.end) : '—',
    },
  ];

  blocks.forEach((b, i) => {
    const y = 110 + i * 72;
    const delay = 2.3 + i * 0.16;
    const maxLabel = Math.floor(panelW / (0.6 * 12 + 1.5));
    const maxSub = Math.floor(panelW / (0.6 * 12));
    card.add(
      `<g transform="translate(${n(panelX)},0)">` +
        card.text(String(b.label).slice(0, maxLabel), 0, y, {
          size: 12,
          fill: t.sub,
          spacing: 1.5,
          kind: 'fade',
          delay,
        }) +
        card.text(b.value, 0, y + 27, {
          size: 24,
          weight: 700,
          kind: 'fadeup',
          delay: delay + 0.08,
        }) +
        card.text(String(b.sub).slice(0, maxSub), 0, y + 46, {
          size: 12,
          fill: t.sub,
          kind: 'fade',
          delay: delay + 0.14,
        }) +
        `</g>`
    );
  });
}
