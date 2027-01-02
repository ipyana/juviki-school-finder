/*
 * Counting visits to the websites. A visit is one browser opening one site, however many pages it
 * reads; after VISIT_GAP_MINUTES without opening a page, the next page is a new visit. Only a number
 * per site and day is stored, nothing about the visitor.
 */
export const VISIT_GAP_MINUTES = 30;

export const VISIT_PERIODS = ["week", "month", "year"] as const;
export type VisitPeriod = (typeof VISIT_PERIODS)[number];

/** Programs that say what they are. "Cubot" is a make of phone, not one of them. */
const ROBOT =
  /(?<!cu)bot|crawl|spider|slurp|headless|lighthouse|inspectiontool|googleother|mediapartners|facebookexternalhit|facebookcatalog|pingdom|uptime|monitor|curl|wget|python|okhttp|axios|node-fetch/i;

export const isRobot = (userAgent: string | null | undefined): boolean =>
  !userAgent || ROBOT.test(userAgent);

/** The day in Tanzania, as "2027-01-31". */
export const visitDay = (now: Date): string =>
  now.toLocaleDateString("en-CA", { timeZone: "Africa/Dar_es_Salaam" });

/** The points of the chart, oldest first: each day of a week or month, or the first of each month of a year. */
export function periodPoints(period: VisitPeriod, today: string): string[] {
  const [year, month, day] = today.split("-").map(Number) as [number, number, number];
  const date = (m: number, d: number) => new Date(Date.UTC(year, m, d)).toISOString().slice(0, 10);
  const back = (count: number) => Array.from({ length: count }, (_, i) => count - 1 - i);
  if (period === "year") return back(12).map((i) => date(month - 1 - i, 1));
  return back(period === "week" ? 7 : 30).map((i) => date(month - 1, day - i));
}

export interface VisitRow {
  site: string;
  /** One of the period's points. */
  point: string;
  visits: number;
}

export interface VisitPoint {
  point: string;
  /** Per site; null before the site's first counted visit, when nobody was counting. */
  visits: Record<string, number | null>;
}

/** Every point for every site. `firstDays` is each site's first day with a visit. */
export function fillVisits(
  period: VisitPeriod,
  points: string[],
  sites: string[],
  rows: VisitRow[],
  firstDays: Map<string, string>,
): VisitPoint[] {
  const found = new Map(rows.map((row) => [`${row.site} ${row.point}`, row.visits]));
  return points.map((point) => ({
    point,
    visits: Object.fromEntries(
      sites.map((site) => {
        const first = firstDays.get(site);
        const counting =
          first !== undefined && point >= (period === "year" ? `${first.slice(0, 7)}-01` : first);
        return [site, counting ? (found.get(`${site} ${point}`) ?? 0) : null];
      }),
    ),
  }));
}

/** Adds sites up, leaving out the ones not counted yet; null when none was. */
export function addVisits(values: (number | null | undefined)[]): number | null {
  const counted = values.filter((v) => v != null);
  return counted.length ? counted.reduce((sum, v) => sum + v, 0) : null;
}
