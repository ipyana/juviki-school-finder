import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatPhone, schoolName } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { applicationsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_app/applications")({
  head: () => ({ meta: [{ title: "Applications | JUVIKI Portal" }] }),
  beforeLoad: ({ context }) => {
    if (context.session.admissionsSchools.length === 0) throw redirect({ to: "/dashboard" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(applicationsQuery),
  component: Applications,
});

function Applications() {
  const { tr } = useLang();
  const { data: applications } = useSuspenseQuery(applicationsQuery);
  return (
    <div>
      <h1 className="text-3xl font-semibold">
        {tr({ en: "Applications", sw: "Maombi ya nafasi" })} ({applications.length})
      </h1>
      <div className="mt-6 overflow-x-auto rounded-xl border border-border bg-card">
        {applications.length === 0 ? (
          <p className="p-6 text-muted-foreground">
            {tr({ en: "No applications yet.", sw: "Hakuna maombi bado." })}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tr({ en: "Date", sw: "Tarehe" })}</TableHead>
                <TableHead>{tr({ en: "School", sw: "Shule" })}</TableHead>
                <TableHead>{tr({ en: "Child", sw: "Mtoto" })}</TableHead>
                <TableHead>{tr({ en: "Class", sw: "Darasa" })}</TableHead>
                <TableHead>{tr({ en: "Parent", sw: "Mzazi" })}</TableHead>
                <TableHead>{tr({ en: "Contact", sw: "Mawasiliano" })}</TableHead>
                <TableHead>{tr({ en: "Notes", sw: "Maelezo" })}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {applications.map((a) => (
                <TableRow key={a.id} className="align-top">
                  <TableCell className="whitespace-nowrap">{formatDate(a.created_at)}</TableCell>
                  <TableCell>{schoolName(a.school)}</TableCell>
                  <TableCell>
                    <span className="font-semibold">{a.child_name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {a.gender === "girl"
                        ? tr({ en: "Girl", sw: "Msichana" })
                        : tr({ en: "Boy", sw: "Mvulana" })}{" "}
                      · {formatDate(a.date_of_birth)}
                    </span>
                    {a.previous_school ? (
                      <span className="block text-xs text-muted-foreground">
                        {a.previous_school}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{a.class_applying}</TableCell>
                  <TableCell>
                    {a.parent_name}
                    <span className="block text-xs text-muted-foreground">{a.relationship}</span>
                  </TableCell>
                  <TableCell>
                    <a
                      href={`tel:${a.phone}`}
                      className="whitespace-nowrap font-semibold text-primary hover:underline"
                    >
                      {formatPhone(a.phone)}
                    </a>
                    {a.email ? <span className="block text-xs">{a.email}</span> : null}
                    <span className="block text-xs text-muted-foreground">{a.address}</span>
                  </TableCell>
                  <TableCell className="max-w-xs whitespace-pre-wrap text-sm">{a.notes}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
