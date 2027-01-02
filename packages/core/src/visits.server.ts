/* Saving and reading the number of visits per site and day (see visits.ts). */
import { and, gte, inArray, min, sql, sum } from "drizzle-orm";

import { getDb } from "./db/client.server";
import { siteVisits } from "./db/schema";
import { fillVisits, periodPoints, visitDay, type VisitPeriod, type VisitPoint } from "./visits";

/** Counts one visit today. The caller checks that visitors can see the site. */
export async function addVisit(site: string): Promise<void> {
  await getDb()
    .insert(siteVisits)
    .values({ school: site, day: visitDay(new Date()), visits: 1 })
    .onConflictDoUpdate({
      target: [siteVisits.school, siteVisits.day],
      set: { visits: sql`${siteVisits.visits} + 1` },
    });
}

/** The chart's numbers for these sites, and which of them ever had a visit. */
export async function loadVisits(
  sites: string[],
  period: VisitPeriod,
): Promise<{ points: VisitPoint[]; visited: string[] }> {
  const points = periodPoints(period, visitDay(new Date()));
  const t = siteVisits;
  const point =
    period === "year" ? sql<string>`to_char(${t.day}, 'YYYY-MM-01')` : sql<string>`${t.day}::text`;
  const [rows, firsts] = await Promise.all([
    getDb()
      .select({ site: t.school, point, visits: sum(t.visits).mapWith(Number) })
      .from(t)
      .where(and(inArray(t.school, sites), gte(t.day, points[0]!)))
      // By position: the same expression twice would count as two different ones.
      .groupBy(sql`1, 2`),
    getDb()
      .select({ site: t.school, day: min(t.day) })
      .from(t)
      .where(inArray(t.school, sites))
      .groupBy(t.school),
  ]);
  const firstDays = new Map(firsts.flatMap((f) => (f.day ? [[f.site, f.day] as const] : [])));
  return {
    points: fillVisits(period, points, sites, rows, firstDays),
    visited: [...firstDays.keys()],
  };
}
