import { rng } from './util.mjs';
import { computeStreaks } from './streaks.mjs';

/**
 * Sample data. Used when profile/data/github.json is missing (for example before the first
 * fetch run). Cards that show these numbers carry a "Sample data" label.
 */
export function sampleData() {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const N = 371; // 53 weeks
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - (N - 1));

  const rnd = rng('profile-cards-sample-v1');
  const longestStart = N - 168; // 43-day run
  const longestLen = 43;
  const currentStart = N - 6; // 7-day run ending today

  const days = [];
  for (let i = 0; i < N; i++) {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    const date = d.toISOString().slice(0, 10);
    const dow = d.getUTCDay();
    let count;
    if (i >= longestStart && i < longestStart + longestLen) {
      count = 1 + Math.floor(rnd() * 7);
    } else if (i >= currentStart) {
      count = 1 + Math.floor(rnd() * 4);
    } else {
      const p = dow === 0 || dow === 6 ? 0.4 : 0.72;
      count = rnd() < p ? 1 + Math.floor(Math.pow(rnd(), 1.6) * 9) : 0;
    }
    days.push({ date, count });
  }

  const streaks = computeStreaks(days, today.toISOString().slice(0, 10));

  const rawLangs = [
    { name: 'Python', color: '#3572A5', percent: 34 },
    { name: 'GDScript', color: '#355570', percent: 22 },
    { name: 'JavaScript', color: '#F7DF1E', percent: 18 },
    { name: 'HTML', color: '#E34F26', percent: 10 },
    { name: 'CSS', color: '#663399', percent: 8 },
    { name: 'C', color: '#555555', percent: 5 },
    { name: 'Shell', color: '#89E051', percent: 3 },
  ];
  const totalPct = rawLangs.reduce((s, l) => s + l.percent, 0);
  const languages = rawLangs.map((l) => ({
    name: l.name,
    color: l.color,
    size: l.percent,
    percent: +((l.percent / totalPct) * 100).toFixed(2),
  }));

  return {
    fetchedAt: null,
    login: null,
    sample: true,
    stats: { commits: 1284, prs: 47, issues: 38, stars: 326, repos: 23, followers: 61 },
    languages,
    calendar: days,
    ...streaks,
  };
}

export function isValidData(d) {
  return !!(
    d &&
    Array.isArray(d.calendar) &&
    d.calendar.length > 300 &&
    d.calendar.every((x) => typeof x.date === 'string' && typeof x.count === 'number') &&
    d.stats &&
    ['commits', 'prs', 'issues', 'stars', 'repos'].every((k) => typeof d.stats[k] === 'number') &&
    Array.isArray(d.languages) &&
    d.longestStreak &&
    d.currentStreak
  );
}
