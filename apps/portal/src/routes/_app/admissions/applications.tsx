import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Inbox } from "lucide-react";
import { useState } from "react";

import { EmptyState } from "@/components/data/EmptyState";
import { Detail } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
import { matches, SearchInput } from "@/components/data/SearchInput";
import { SidePanel } from "@/components/data/SidePanel";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatPhone } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { applicationsQuery } from "@/lib/queries";
import { useSchoolScope } from "@/lib/school-scope";

export const Route = createFileRoute("/_app/admissions/applications")({
  head: () => ({ meta: [{ title: "Applications | JUVIKI Portal" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(applicationsQuery),
  component: ApplicationsPage,
});

function ApplicationsPage() {
  const { tr } = useLang();
  const { school } = useSchoolScope();
  const { data } = useSuspenseQuery(applicationsQuery);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const forSchool = data.filter((a) => a.school === school);
  const rows = forSchool.filter((a) =>
    matches(
      query,
      a.child_name,
      a.parent_name,
      a.phone,
      a.email,
      a.class_applying,
      a.previous_school,
    ),
  );
  const open = forSchool.find((a) => a.id === openId) ?? null;
  const gender = (g: string) =>
    g === "girl" ? tr({ en: "Girl", sw: "Msichana" }) : tr({ en: "Boy", sw: "Mvulana" });

  return (
    <div>
      <PageHeader
        title={tr({ en: "Applications", sw: "Maombi ya nafasi" })}
        description={tr({
          en: `${forSchool.length} received from the website's application form (newest first).`,
          sw: `${forSchool.length} yamepokelewa kutoka fomu ya maombi ya tovuti (mapya kwanza).`,
        })}
      />
      {forSchool.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={tr({ en: "No applications yet", sw: "Hakuna maombi bado" })}
        />
      ) : (
        <>
          <div className="mb-3">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder={tr({
                en: "Search by child, parent or phone",
                sw: "Tafuta kwa mtoto, mzazi au simu",
              })}
            />
          </div>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-32">{tr({ en: "Received", sw: "Tarehe" })}</TableHead>
                  <TableHead>{tr({ en: "Child", sw: "Mtoto" })}</TableHead>
                  <TableHead>{tr({ en: "Class", sw: "Darasa" })}</TableHead>
                  <TableHead>{tr({ en: "Parent", sw: "Mzazi" })}</TableHead>
                  <TableHead>{tr({ en: "Phone", sw: "Simu" })}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((a) => (
                  <TableRow key={a.id} className="cursor-pointer" onClick={() => setOpenId(a.id)}>
                    <TableCell className="text-sm whitespace-nowrap">
                      {formatDate(a.created_at)}
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        className="text-left font-semibold hover:underline"
                        onClick={() => setOpenId(a.id)}
                      >
                        {a.child_name}
                      </button>
                      <span className="block text-xs text-muted-foreground">
                        {gender(a.gender)}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{a.class_applying}</TableCell>
                    <TableCell>{a.parent_name}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatPhone(a.phone)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <SidePanel
        open={open !== null}
        onOpenChange={(o) => !o && setOpenId(null)}
        title={open?.child_name ?? ""}
        description={
          open
            ? `${tr({ en: "Received", sw: "Imepokelewa" })} ${formatDate(open.created_at)}`
            : undefined
        }
      >
        {open ? (
          <>
            <div className="grid grid-cols-2 gap-4">
              <Detail label={tr({ en: "Class applying for", sw: "Darasa analoomba" })}>
                {open.class_applying}
              </Detail>
              <Detail label={tr({ en: "Gender", sw: "Jinsia" })}>{gender(open.gender)}</Detail>
              <Detail label={tr({ en: "Date of birth", sw: "Tarehe ya kuzaliwa" })}>
                {formatDate(open.date_of_birth)}
              </Detail>
              <Detail label={tr({ en: "Previous school", sw: "Shule aliyotoka" })}>
                {open.previous_school || "—"}
              </Detail>
            </div>
            <div className="grid grid-cols-2 gap-4 border-t border-border pt-5">
              <Detail label={tr({ en: "Parent or guardian", sw: "Mzazi au mlezi" })}>
                {open.parent_name}
              </Detail>
              <Detail label={tr({ en: "Relationship", sw: "Uhusiano" })}>
                {open.relationship}
              </Detail>
              <Detail label={tr({ en: "Phone", sw: "Simu" })}>
                <a
                  href={`tel:${open.phone}`}
                  className="font-semibold text-primary hover:underline"
                >
                  {formatPhone(open.phone)}
                </a>
              </Detail>
              <Detail label={tr({ en: "Email", sw: "Barua pepe" })}>
                {open.email ? (
                  <a href={`mailto:${open.email}`} className="text-primary hover:underline">
                    {open.email}
                  </a>
                ) : (
                  "—"
                )}
              </Detail>
            </div>
            <Detail label={tr({ en: "Address", sw: "Anwani" })}>{open.address}</Detail>
            <Detail label={tr({ en: "Notes", sw: "Maelezo" })}>
              <p className="whitespace-pre-wrap">{open.notes || "—"}</p>
            </Detail>
          </>
        ) : null}
      </SidePanel>
    </div>
  );
}
