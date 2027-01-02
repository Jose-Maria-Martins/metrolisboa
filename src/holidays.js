// Portugal's public holidays, from https://calendas.pt: on those days the metro runs its weekend timetable.
const API = 'https://api.calendas.pt/v1/holidays', AHEAD = 30; // days
const plus = (date, days) => new Date(Date.parse(date) + days * 864e5).toISOString().slice(0, 10);

// one answer of theirs -> ['2027-01-01', ...]: the national ones only. The city's own and Carnival are not on Metro's weekend list
export function readHolidays(json) {
  const all = json?.data?.holidays;
  if (!Array.isArray(all)) throw new Error('holidays: not a list');
  return all.filter(h => h?.scope === 'national' && /^\d{4}-\d\d-\d\d$/.test(h.date)).map(h => h.date);
}

// today: '2026-12-29'. Returns the ones from yesterday (trains after midnight belong to it) to a month ahead, as ['20270101', ...].
// Usually one request, two in December. Their free plan only has this year and the next, so never ask for the last one
export async function askHolidays(key, today) {
  const end = plus(today, AHEAD), years = [...new Set([today.slice(0, 4), end.slice(0, 4)])];
  const found = await Promise.all(years.map(async year => {
    const r = await fetch(`${API}?year=${year}&municipality=lisboa`, { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`holidays ${year}: ${r.status}`);
    return readHolidays(await r.json());
  }));
  return [...new Set(found.flat())].filter(d => d >= plus(today, -1) && d <= end).sort().map(d => d.replaceAll('-', ''));
}
