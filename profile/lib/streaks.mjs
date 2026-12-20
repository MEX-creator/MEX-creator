/** Streak helpers shared by fetch.mjs, the sample data and the streak card. */

export function computeStreaks(days, todayIso) {
  const list = [...days].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const total = list.reduce((sum, d) => sum + (d.count || 0), 0);

  let longest = { days: 0, start: null, end: null };
  let runStart = null;
  let runLen = 0;
  for (const d of list) {
    if (d.count > 0) {
      if (runLen === 0) runStart = d.date;
      runLen++;
      if (runLen > longest.days) longest = { days: runLen, start: runStart, end: d.date };
    } else {
      runLen = 0;
      runStart = null;
    }
  }

  // Current streak: count back from today (or the last day in the data).
  const last = todayIso || list[list.length - 1]?.date;
  const byDate = new Map(list.map((d) => [d.date, d.count || 0]));
  let current = { days: 0, start: null, end: null };
  if (last) {
    const cursor = new Date(last + 'T00:00:00Z');
    if ((byDate.get(last) || 0) === 0) cursor.setUTCDate(cursor.getUTCDate() - 1);
    const end = cursor.toISOString().slice(0, 10);
    let len = 0;
    let start = null;
    while ((byDate.get(cursor.toISOString().slice(0, 10)) || 0) > 0) {
      len++;
      start = cursor.toISOString().slice(0, 10);
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    if (len > 0) current = { days: len, start, end };
  }

  return {
    totalContributions: total,
    currentStreak: current,
    longestStreak: longest,
    from: list[0]?.date || null,
    to: list[list.length - 1]?.date || null,
  };
}
