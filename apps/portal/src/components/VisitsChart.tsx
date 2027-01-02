import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts";

import { addVisits, VISIT_PERIODS, type VisitPeriod } from "@juviki/core/visits";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLang, type Lang, type Text } from "@/lib/i18n";
import { visitsQuery } from "@/lib/queries";
import { useSchoolScope } from "@/lib/school-scope";
import { cn } from "@/lib/utils";

/**
 * Line colours by the site's place among all sites: the main site, Riverside, Juviki, then newer
 * schools. Chosen and ordered so that colour-blind people can tell neighbours apart.
 */
const COLORS = [
  "#008a17",
  "#257de0",
  "#ec4647",
  "#6a4ce2",
  "#ee7fac",
  "#f2a600",
  "#00b894",
  "#f47230",
];
const ALL = "all";
/** Ends the key of a line's last stretch, up to the day or month that isn't over. */
const NOW = "~now";

const PERIOD_NAMES: Record<VisitPeriod, Text> = {
  week: { en: "7 days", sw: "Siku 7" },
  month: { en: "30 days", sw: "Siku 30" },
  year: { en: "12 months", sw: "Miezi 12" },
};

interface Series {
  key: string;
  name: string;
  color: string;
  /** After the eighth site the colours start again, with dashed lines. */
  dashed: boolean;
}

type Row = { point: string } & Record<string, number | string | null>;

const count = (n: number) => n.toLocaleString("en-GB");

function pointName(point: string, period: VisitPeriod, lang: Lang, long = false) {
  return new Date(`${point}T00:00:00Z`).toLocaleDateString(lang === "sw" ? "sw-TZ" : "en-GB", {
    timeZone: "UTC",
    month: "short",
    ...(period === "year" ? {} : { day: "numeric" }),
    ...(period === "year" && long ? { year: "numeric" } : {}),
    ...(period !== "year" && long ? { weekday: "short" } : {}),
  });
}

function LineKey({ series }: { series: Series }) {
  return (
    <svg width="18" height="4" aria-hidden="true" className="shrink-0">
      <line
        x1="1"
        x2="17"
        y1="2"
        y2="2"
        stroke={series.color}
        strokeWidth={series.key === ALL ? 3 : 2}
        strokeLinecap="round"
        {...(series.dashed ? { strokeDasharray: "4 4" } : {})}
      />
    </svg>
  );
}

/** Visits to the websites: one line per site, and one for all of them together. */
export function VisitsChart() {
  const { tr, lang } = useLang();
  const { schools } = useSchoolScope();
  const [period, setPeriod] = useState<VisitPeriod>("month");
  const [hidden, setHidden] = useState<string[]>([]);
  const [asTable, setAsTable] = useState(false);
  const { data, isError, isPlaceholderData } = useQuery(visitsQuery(period));
  // While another period loads, the old one stays on screen with its own dates.
  const [shownPeriod, setShownPeriod] = useState(period);
  if (data && !isPlaceholderData && shownPeriod !== period) setShownPeriod(period);

  if (data && data.sites.length === 0) return null;

  const sites: Series[] = (data?.sites ?? []).map(({ slug, color }) => ({
    key: slug,
    name:
      slug === "group"
        ? tr({ en: "Main site", sw: "Tovuti kuu" })
        : (schools.find((s) => s.slug === slug)?.shortName ?? slug),
    color: COLORS[color % COLORS.length]!,
    dashed: color >= COLORS.length,
  }));
  const series: Series[] =
    sites.length > 1
      ? [
          {
            key: ALL,
            name: tr({ en: "All sites", sw: "Tovuti zote" }),
            color: "var(--foreground)",
            dashed: false,
          },
          ...sites,
        ]
      : sites;
  const rows: Row[] = (data?.points ?? []).map(({ point, visits }) => ({
    ...visits,
    [ALL]: addVisits(sites.map((s) => visits[s.key])),
    point,
  }));
  const total = (key: string) => addVisits(rows.map((row) => row[key] as number | null)) ?? 0;
  const shown = series.filter((s) => !hidden.includes(s.key));
  const nothingYet = rows.every((row) => series.every((s) => row[s.key] === null));

  const toggle = (key: string) =>
    setHidden((now) => {
      if (now.includes(key)) return now.filter((k) => k !== key);
      // The last line stays, or the chart would be empty.
      return shown.length > 1 ? [...now, key] : now;
    });

  return (
    <section
      aria-labelledby="visits-title"
      className="mt-6 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="visits-title" className="text-lg font-semibold">
          {tr({ en: "Website visits", sw: "Waliotembelea tovuti" })}
        </h2>
        <Tabs value={period} onValueChange={(value) => setPeriod(value as VisitPeriod)}>
          <TabsList aria-label={tr({ en: "Period", sw: "Kipindi" })}>
            {VISIT_PERIODS.map((p) => (
              <TabsTrigger key={p} value={p}>
                {tr(PERIOD_NAMES[p])}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {!data ? (
        <p
          role={isError ? "alert" : "status"}
          className="grid h-80 place-items-center text-sm text-muted-foreground"
        >
          {isError
            ? tr({
                en: "The visits could not be loaded. Refresh the page to try again.",
                sw: "Takwimu hazikupatikana. Fungua ukurasa upya kujaribu tena.",
              })
            : tr({ en: "Loading…", sw: "Inapakia…" })}
        </p>
      ) : (
        <div className={cn("transition-opacity", isPlaceholderData && "opacity-50")}>
          <div className="mt-4 flex flex-wrap gap-2">
            {series.map((s) => {
              const on = !hidden.includes(s.key);
              const content = (
                <>
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <LineKey series={s} />
                    {s.name}
                  </span>
                  <span className="mt-1 block text-2xl font-semibold">{count(total(s.key))}</span>
                </>
              );
              return series.length > 1 ? (
                <button
                  key={s.key}
                  type="button"
                  aria-pressed={on}
                  title={tr({ en: "Show or hide this line", sw: "Onyesha au ficha mstari huu" })}
                  onClick={() => toggle(s.key)}
                  className={cn(
                    "min-w-26 flex-1 cursor-pointer rounded-lg border border-border px-3 py-3 text-left sm:min-w-32 sm:px-4 transition-colors hover:border-primary sm:flex-none",
                    !on && "border-dashed opacity-50",
                  )}
                >
                  {content}
                </button>
              ) : (
                <div key={s.key}>{content}</div>
              );
            })}
          </div>

          {nothingYet ? (
            <p className="grid h-72 place-items-center text-center text-sm text-muted-foreground">
              {tr({
                en: "No visits in this period yet. The line starts with the first one.",
                sw: "Bado hakuna aliyetembelea katika kipindi hiki. Mstari utaanza na wa kwanza.",
              })}
            </p>
          ) : asTable ? (
            <VisitsTable series={shown} rows={rows} period={shownPeriod} />
          ) : (
            <div className="mt-5 h-72 text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="point"
                    tickFormatter={(point: string) => pointName(point, shownPeriod, lang)}
                    tickLine={false}
                    axisLine={{ stroke: "var(--input)" }}
                    tick={{ fill: "var(--muted-foreground)" }}
                    tickMargin={8}
                    minTickGap={24}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickFormatter={count}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "var(--muted-foreground)" }}
                    width={44}
                  />
                  <Tooltip
                    isAnimationActive={false}
                    cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1 }}
                    content={(props: TooltipProps<number, string>) => (
                      <PointDetails
                        {...props}
                        series={shown}
                        period={shownPeriod}
                        last={rows.at(-1)?.point}
                      />
                    )}
                  />
                  {shown.map((s) => (
                    <Line
                      key={s.key}
                      dataKey={(row: Row) => (row === rows.at(-1) ? null : row[s.key])}
                      stroke={s.color}
                      strokeWidth={s.key === ALL ? 3 : 2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      {...(s.dashed ? { strokeDasharray: "8 5" } : {})}
                      isAnimationActive={false}
                      activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }}
                      dot={false}
                    />
                  ))}
                  {shown.map((s) => (
                    <Line
                      key={s.key + NOW}
                      dataKey={(row: Row) =>
                        rows.indexOf(row) >= rows.length - 2 ? row[s.key] : null
                      }
                      stroke={s.color}
                      strokeWidth={s.key === ALL ? 3 : 2}
                      strokeDasharray="2 5"
                      strokeLinecap="round"
                      isAnimationActive={false}
                      activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }}
                      // Only the newest point, which is all there is on the first day.
                      dot={({ key, cx, cy, index, value }) =>
                        index === rows.length - 1 && value !== null ? (
                          <circle
                            key={key}
                            cx={cx}
                            cy={cy}
                            r={4}
                            fill={s.color}
                            stroke="var(--card)"
                            strokeWidth={2}
                          />
                        ) : (
                          <g key={key} />
                        )
                      }
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
            <p className="max-w-2xl text-xs text-muted-foreground">
              {tr({
                en: "One visit is one person opening a website, however many pages they read. Coming back after 30 minutes counts as a new visit.",
                sw: "Tembeleo moja ni mtu mmoja kufungua tovuti, hata akisoma kurasa nyingi. Akirudi baada ya dakika 30 anahesabiwa tena.",
              })}
              {series.length > 1
                ? ` ${tr({
                    en: "Someone who opens two sites counts once on each.",
                    sw: "Anayefungua tovuti mbili anahesabiwa mara moja kwa kila moja.",
                  })}`
                : ""}
              {nothingYet || asTable
                ? ""
                : ` ${
                    shownPeriod === "year"
                      ? tr({
                          en: "The dotted end is this month, which isn't over yet.",
                          sw: "Sehemu ya nukta mwishoni ni mwezi huu, ambao bado haujaisha.",
                        })
                      : tr({
                          en: "The dotted end is today, which isn't over yet.",
                          sw: "Sehemu ya nukta mwishoni ni leo, siku ambayo bado haijaisha.",
                        })
                  }`}
            </p>
            {nothingYet ? null : (
              <Button variant="outline" size="sm" onClick={() => setAsTable((now) => !now)}>
                {asTable
                  ? tr({ en: "Show as chart", sw: "Onyesha kama chati" })
                  : tr({ en: "Show as table", sw: "Onyesha kama jedwali" })}
              </Button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/** What the pointer is over: that day or month, with every line's number. */
function PointDetails({
  active,
  payload,
  series,
  period,
  last,
}: TooltipProps<number, string> & {
  series: Series[];
  period: VisitPeriod;
  last: string | undefined;
}) {
  const { tr, lang } = useLang();
  const row = payload?.[0]?.payload as Row | undefined;
  if (!active || !row) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-sm shadow-md">
      <p className="text-xs text-muted-foreground">
        {pointName(row.point, period, lang, true)}
        {row.point === last ? ` (${tr({ en: "so far", sw: "hadi sasa" })})` : ""}
      </p>
      <ul className="mt-1 space-y-0.5">
        {series.map((s) =>
          typeof row[s.key] === "number" ? (
            <li key={s.key} className="flex items-center gap-2">
              <LineKey series={s} />
              <span className="font-semibold tabular-nums">{count(row[s.key] as number)}</span>
              <span className="text-muted-foreground">{s.name}</span>
            </li>
          ) : null,
        )}
      </ul>
    </div>
  );
}

function VisitsTable({
  series,
  rows,
  period,
}: {
  series: Series[];
  rows: Row[];
  period: VisitPeriod;
}) {
  const { tr, lang } = useLang();
  return (
    <div className="mt-5 max-h-72 overflow-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              {period === "year" ? tr({ en: "Month", sw: "Mwezi" }) : tr({ en: "Day", sw: "Siku" })}
            </TableHead>
            {series.map((s) => (
              <TableHead key={s.key} className="text-right">
                {s.name}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {[...rows].reverse().map((row) => (
            <TableRow key={row.point}>
              <TableCell>{pointName(row.point, period, lang, true)}</TableCell>
              {series.map((s) => (
                <TableCell key={s.key} className="text-right tabular-nums">
                  {typeof row[s.key] === "number" ? count(row[s.key] as number) : "–"}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
