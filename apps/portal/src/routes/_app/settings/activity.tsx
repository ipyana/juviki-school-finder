import { ACTIVITY_KINDS, type ActivityKind } from "@juviki/core/activity";
import { infiniteQueryOptions, useInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { History } from "lucide-react";
import { useState } from "react";

import { EmptyState } from "@/components/data/EmptyState";
import { Detail } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
import { SidePanel } from "@/components/data/SidePanel";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ACTION_NAMES, KIND_NAMES, changeLabel, changeValue } from "@/lib/activity-labels";
import { formatDateTime } from "@/lib/format";
import { useLang, type Text } from "@/lib/i18n";
import { useSchoolName } from "@/lib/school-scope";
import { getActivity, type ActivityEntry } from "@/lib/portal.functions";

/** A school's slug, "group" for the main site, or "all-schools" for super admin roles. */
type Place = string;

const activityQuery = (place: Place | null, kind: ActivityKind | null) =>
  infiniteQueryOptions({
    queryKey: ["staff", "activity", place, kind],
    queryFn: ({ pageParam }) => getActivity({ data: { place, kind, before: pageParam } }),
    initialPageParam: null as number | null,
    getNextPageParam: (last) => last.next,
  });

export const Route = createFileRoute("/_app/settings/activity")({
  head: () => ({ meta: [{ title: "Activity log | JUVIKI Portal" }] }),
  beforeLoad: ({ context }) => {
    if (context.session.userAdminSchools.length === 0) throw redirect({ to: "/dashboard" });
  },
  loader: ({ context }) => context.queryClient.ensureInfiniteQueryData(activityQuery(null, null)),
  component: ActivityPage,
});

function usePlaceName() {
  const schoolName = useSchoolName();
  return (place: string | null): Text => {
    if (place === "group") return { en: "Main site", sw: "Tovuti kuu" };
    if (place === null || place === "all-schools") return { en: "All schools", sw: "Shule zote" };
    return { en: schoolName(place), sw: schoolName(place) };
  };
}

const selectClass = "h-9 rounded-md border border-input bg-background px-3 text-sm";

function ActivityPage() {
  const { tr } = useLang();
  const { session } = Route.useRouteContext();
  const [place, setPlace] = useState<Place | null>(null);
  const [kind, setKind] = useState<ActivityKind | null>(null);
  const [open, setOpen] = useState<ActivityEntry | null>(null);
  const { data, isPending, isError, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useInfiniteQuery(activityQuery(place, kind));
  const entries = data?.pages.flatMap((p) => p.entries) ?? [];
  const placeName = usePlaceName();
  const places = [
    ...session.userAdminSchools,
    ...(session.isSuperAdmin ? ["group", "all-schools"] : []),
  ];

  return (
    <div>
      <PageHeader
        title={tr({ en: "Activity log", sw: "Kumbukumbu ya shughuli" })}
        description={tr({
          en: "Who changed what and when, newest first. Times are Tanzania time. Nobody can edit or delete this list.",
          sw: "Nani amebadilisha nini na lini, mapya kwanza. Saa ni za Tanzania. Hakuna anayeweza kubadili au kufuta orodha hii.",
        })}
      />
      <div className="mb-3 flex flex-wrap gap-2">
        {places.length > 1 ? (
          <select
            className={selectClass}
            aria-label={tr({ en: "Site", sw: "Tovuti" })}
            value={place ?? ""}
            onChange={(e) => setPlace((e.currentTarget.value || null) as Place | null)}
          >
            <option value="">{tr({ en: "Every site", sw: "Tovuti zote" })}</option>
            {places.map((p) => (
              <option key={p} value={p}>
                {p === "all-schools"
                  ? tr({ en: "Super admin roles", sw: "Majukumu ya msimamizi mkuu" })
                  : tr(placeName(p))}
              </option>
            ))}
          </select>
        ) : null}
        <select
          className={selectClass}
          aria-label={tr({ en: "Type of change", sw: "Aina ya badiliko" })}
          value={kind ?? ""}
          onChange={(e) => setKind((e.currentTarget.value || null) as ActivityKind | null)}
        >
          <option value="">{tr({ en: "Every kind of change", sw: "Mabadiliko yote" })}</option>
          {ACTIVITY_KINDS.map((k) => (
            <option key={k} value={k}>
              {tr(KIND_NAMES[k])}
            </option>
          ))}
        </select>
      </div>

      {isError ? (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-card p-5">
          {tr({
            en: "The activity log could not be loaded. Try again shortly.",
            sw: "Kumbukumbu imeshindikana kupakiwa. Jaribu tena baadaye.",
          })}
        </p>
      ) : isPending ? (
        <p className="p-5 text-sm text-muted-foreground">
          {tr({ en: "Loading…", sw: "Inapakia…" })}
        </p>
      ) : entries.length === 0 ? (
        <EmptyState
          icon={History}
          title={tr({ en: "Nothing here yet", sw: "Hakuna kitu bado" })}
          body={tr({
            en: "Changes made in the portal from now on are listed here.",
            sw: "Mabadiliko yatakayofanywa kwenye portal kuanzia sasa yataonekana hapa.",
          })}
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tr({ en: "What", sw: "Nini" })}</TableHead>
                  <TableHead className="w-48">{tr({ en: "Who", sw: "Nani" })}</TableHead>
                  <TableHead className="w-44">{tr({ en: "When", sw: "Lini" })}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((e) => (
                  <TableRow key={e.id} className="cursor-pointer" onClick={() => setOpen(e)}>
                    <TableCell className="min-w-56">
                      <button
                        type="button"
                        className="text-left font-semibold hover:underline"
                        onClick={() => setOpen(e)}
                      >
                        {tr(ACTION_NAMES[e.action])}: {tr(e.label)}
                      </button>
                      <span className="block text-xs text-muted-foreground">
                        {tr(KIND_NAMES[e.kind])} · {tr(placeName(e.school))}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{e.actor_name}</TableCell>
                    <TableCell className="text-sm whitespace-nowrap">
                      {formatDateTime(e.created_at)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {hasNextPage ? (
            <div className="mt-4 flex justify-center">
              <Button
                variant="outline"
                onClick={() => void fetchNextPage()}
                disabled={isFetchingNextPage}
              >
                {tr({ en: "Show older changes", sw: "Onyesha ya zamani zaidi" })}
              </Button>
            </div>
          ) : null}
        </>
      )}

      <SidePanel
        open={open !== null}
        onOpenChange={(o) => !o && setOpen(null)}
        title={open ? `${tr(ACTION_NAMES[open.action])}: ${tr(open.label)}` : ""}
        description={
          open ? `${tr(KIND_NAMES[open.kind])} · ${tr(placeName(open.school))}` : undefined
        }
      >
        {open ? <EntryDetails entry={open} /> : null}
      </SidePanel>
    </div>
  );
}

function EntryDetails({ entry }: { entry: ActivityEntry }) {
  const { tr } = useLang();
  const empty = tr({ en: "(empty)", sw: "(tupu)" });
  return (
    <>
      <Detail label={tr({ en: "Who", sw: "Nani" })}>
        {entry.actor_name}
        {entry.actor_email && entry.actor_email !== entry.actor_name ? (
          <span className="block text-muted-foreground">{entry.actor_email}</span>
        ) : null}
      </Detail>
      <Detail label={tr({ en: "When", sw: "Lini" })}>{formatDateTime(entry.created_at)}</Detail>
      {entry.changes.length > 0 ? (
        <Detail label={tr({ en: "What changed", sw: "Kilichobadilika" })}>
          <ul className="mt-2 space-y-3">
            {entry.changes.map((c) => {
              const before = changeValue(c, c.before);
              const after = changeValue(c, c.after);
              return (
                <li key={c.path.join(".")} className="rounded-lg border border-border p-3">
                  <p className="font-semibold">{tr(changeLabel(entry.kind, entry.key, c))}</p>
                  <dl className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                    <dt className="text-muted-foreground">{tr({ en: "Before", sw: "Kabla" })}</dt>
                    <dd className="min-w-0 break-words whitespace-pre-line text-muted-foreground">
                      {before ? tr(before) : empty}
                    </dd>
                    <dt className="text-muted-foreground">{tr({ en: "After", sw: "Baada" })}</dt>
                    <dd className="min-w-0 break-words whitespace-pre-line">
                      {after ? tr(after) : empty}
                    </dd>
                  </dl>
                </li>
              );
            })}
          </ul>
        </Detail>
      ) : null}
    </>
  );
}
