import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { MessageSquare } from "lucide-react";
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
import { enquiriesQuery } from "@/lib/queries";
import { useSchoolScope } from "@/lib/school-scope";

export const Route = createFileRoute("/_app/admissions/enquiries")({
  head: () => ({ meta: [{ title: "Enquiries | JUVIKI Portal" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(enquiriesQuery),
  component: EnquiriesPage,
});

function EnquiriesPage() {
  const { tr } = useLang();
  const { school } = useSchoolScope();
  const { data } = useSuspenseQuery(enquiriesQuery);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const forSchool = data.filter((q) => q.school === school);
  const rows = forSchool.filter((q) => matches(query, q.parent_name, q.phone, q.email, q.message));
  const open = forSchool.find((q) => q.id === openId) ?? null;

  return (
    <div>
      <PageHeader
        title={tr({ en: "Enquiries", sw: "Maswali" })}
        description={tr({
          en: `${forSchool.length} questions sent from the website's contact form (newest first).`,
          sw: `Maswali ${forSchool.length} kutoka fomu ya mawasiliano ya tovuti (mapya kwanza).`,
        })}
      />
      {forSchool.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title={tr({ en: "No enquiries yet", sw: "Hakuna maswali bado" })}
        />
      ) : (
        <>
          <div className="mb-3">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder={tr({ en: "Search enquiries", sw: "Tafuta maswali" })}
            />
          </div>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-32">{tr({ en: "Received", sw: "Tarehe" })}</TableHead>
                  <TableHead className="w-48">{tr({ en: "Parent", sw: "Mzazi" })}</TableHead>
                  <TableHead>{tr({ en: "Question", sw: "Swali" })}</TableHead>
                  <TableHead className="w-40">{tr({ en: "Phone", sw: "Simu" })}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((q) => (
                  <TableRow key={q.id} className="cursor-pointer" onClick={() => setOpenId(q.id)}>
                    <TableCell className="text-sm whitespace-nowrap">
                      {formatDate(q.created_at)}
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        className="text-left font-semibold hover:underline"
                        onClick={() => setOpenId(q.id)}
                      >
                        {q.parent_name}
                      </button>
                    </TableCell>
                    <TableCell className="max-w-md">
                      <span className="line-clamp-1 text-sm">{q.message}</span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatPhone(q.phone)}</TableCell>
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
        title={open?.parent_name ?? ""}
        description={
          open
            ? `${tr({ en: "Received", sw: "Imepokelewa" })} ${formatDate(open.created_at)}`
            : undefined
        }
      >
        {open ? (
          <>
            <div className="grid grid-cols-2 gap-4">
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
            <Detail label={tr({ en: "Question", sw: "Swali" })}>
              <p className="whitespace-pre-wrap">{open.message}</p>
            </Detail>
          </>
        ) : null}
      </SidePanel>
    </div>
  );
}
