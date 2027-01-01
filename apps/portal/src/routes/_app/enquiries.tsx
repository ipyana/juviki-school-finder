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
import { enquiriesQuery } from "@/lib/queries";

export const Route = createFileRoute("/_app/enquiries")({
  head: () => ({ meta: [{ title: "Enquiries | JUVIKI Portal" }] }),
  beforeLoad: ({ context }) => {
    if (context.session.admissionsSchools.length === 0) throw redirect({ to: "/dashboard" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(enquiriesQuery),
  component: Enquiries,
});

function Enquiries() {
  const { tr } = useLang();
  const { data: enquiries } = useSuspenseQuery(enquiriesQuery);
  return (
    <div>
      <h1 className="text-3xl font-semibold">
        {tr({ en: "Enquiries", sw: "Maswali" })} ({enquiries.length})
      </h1>
      <div className="mt-6 overflow-x-auto rounded-xl border border-border bg-card">
        {enquiries.length === 0 ? (
          <p className="p-6 text-muted-foreground">
            {tr({ en: "No enquiries yet.", sw: "Hakuna maswali bado." })}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tr({ en: "Date", sw: "Tarehe" })}</TableHead>
                <TableHead>{tr({ en: "School", sw: "Shule" })}</TableHead>
                <TableHead>{tr({ en: "Parent", sw: "Mzazi" })}</TableHead>
                <TableHead>{tr({ en: "Contact", sw: "Mawasiliano" })}</TableHead>
                <TableHead>{tr({ en: "Question", sw: "Swali" })}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {enquiries.map((q) => (
                <TableRow key={q.id} className="align-top">
                  <TableCell className="whitespace-nowrap">{formatDate(q.created_at)}</TableCell>
                  <TableCell>{schoolName(q.school)}</TableCell>
                  <TableCell>{q.parent_name}</TableCell>
                  <TableCell>
                    <a
                      href={`tel:${q.phone}`}
                      className="whitespace-nowrap font-semibold text-primary hover:underline"
                    >
                      {formatPhone(q.phone)}
                    </a>
                    {q.email ? <span className="block text-xs">{q.email}</span> : null}
                  </TableCell>
                  <TableCell className="max-w-md whitespace-pre-wrap text-sm">
                    {q.message}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
