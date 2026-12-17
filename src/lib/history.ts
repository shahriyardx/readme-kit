export type StarWeek = { week: number; total: number };
export function starSeries(pages: StarWeek[][]) {
  const weeks = new Map<number, number>();
  for (const page of pages)
    for (const { week, total } of page) {
      if (
        !Number.isSafeInteger(week) ||
        !Number.isSafeInteger(total) ||
        total < 0
      )
        throw Error("Invalid GitHub star data");
      weeks.set(week, total);
    }
  let sum = 0;
  return [...weeks.keys()]
    .sort((a, b) => a - b)
    .map((ts, index, times) => {
      if (index && ts - times[index - 1] > 8 * 86400)
        throw Error("Missing GitHub star weeks");
      sum += weeks.get(ts)!;
      return {
        date: new Date(ts * 1000).toISOString().slice(0, 10),
        value: sum,
      };
    });
}
export async function starHistory(
  fetchPage: (page: number) => Promise<StarWeek[]>,
) {
  const pages: StarWeek[][] = [];
  for (let page = 1; page <= 100; page++) {
    const weeks = await fetchPage(page);
    if (!Array.isArray(weeks)) throw Error("Invalid GitHub response");
    pages.push(weeks);
    if (weeks.length < 30) return starSeries(pages);
  }
  throw Error("GitHub page limit reached");
}
