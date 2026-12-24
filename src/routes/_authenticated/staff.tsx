import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  useNavigate,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";

import { Crest } from "@/components/site/Crest";
import { LanguageSwitch } from "@/components/site/LanguageSwitch";
import { StaffCms } from "@/components/staff/StaffCms";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { authClient } from "@/lib/auth-client";
import { useLang } from "@/lib/i18n";
import { formatPhone, getSchool } from "@/lib/schools";
import { applicationsQuery, enquiriesQuery } from "@/lib/staff-queries";
import type { SchoolSlug } from "@/lib/schools";

export const Route = createFileRoute("/_authenticated/staff")({
  head: () => ({
    meta: [
      { title: "Staff | JUVIKI Schools" },
      { name: "description", content: "Private page for JUVIKI Schools staff." },
      { property: "og:title", content: "Staff | JUVIKI Schools" },
      { property: "og:description", content: "Private page for JUVIKI Schools staff." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(applicationsQuery),
      context.queryClient.ensureQueryData(enquiriesQuery),
    ]);
    return null;
  },
  component: Staff,
  errorComponent: StaffError,
  notFoundComponent: () => (
    <div className="p-10 text-center">
      <Link to="/" className="font-bold text-primary underline">
        JUVIKI Schools
      </Link>
    </div>
  ),
});

function StaffError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center px-5 text-center">
      <div>
        <h1 className="text-2xl font-semibold">This page didn't load / Ukurasa haujafunguka</h1>
        <Button
          className="mt-6 rounded-full"
          onClick={() => {
            router.invalidate();
            reset();
          }}
        >
          Try again / Jaribu tena
        </Button>
      </div>
    </div>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function schoolName(slug: string) {
  return getSchool(slug)?.shortName ?? slug;
}

function Staff() {
  const { session } = Route.useRouteContext();
  const userEmail = session.email;
  const isStaff = session.contentSchools.length > 0 || session.admissionsSchools.length > 0;
  const canEdit = session.contentSchools.length > 0;
  const canReadAdmissions = session.admissionsSchools.length > 0;
  const { tr } = useLang();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: applications } = useSuspenseQuery(applicationsQuery);
  const { data: enquiries } = useSuspenseQuery(enquiriesQuery);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await authClient.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <Crest className="size-9 shrink-0" />
            <span className="min-w-0">
              <span className="block truncate font-display text-lg font-semibold">
                JUVIKI Schools
              </span>
              <span className="block truncate text-xs text-muted-foreground">{userEmail}</span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <LanguageSwitch />
            <Button variant="outline" size="sm" onClick={signOut}>
              {tr({ en: "Sign out", sw: "Ondoka" })}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10">
        <h1 className="text-3xl font-semibold">
          {tr({ en: "Staff workspace", sw: "Eneo la wafanyakazi" })}
        </h1>
        {!isStaff ? (
          <p role="alert" className="mt-6 rounded-xl border border-destructive/40 bg-card p-5">
            {tr({
              en: "This account has no role at any school yet. Ask a super admin to give you access.",
              sw: "Akaunti hii bado haina jukumu katika shule yoyote. Muombe msimamizi mkuu akupe ruhusa.",
            })}
          </p>
        ) : (
          <Tabs defaultValue={canEdit ? "website" : "applications"} className="mt-6">
            <TabsList className="h-auto flex-wrap">
              {canEdit ? (
                <TabsTrigger value="website">
                  {tr({ en: "Website content", sw: "Taarifa za tovuti" })}
                </TabsTrigger>
              ) : null}
              {canReadAdmissions ? (
                <>
                  <TabsTrigger value="applications">
                    {tr({ en: "Applications", sw: "Maombi ya nafasi" })} ({applications.length})
                  </TabsTrigger>
                  <TabsTrigger value="enquiries">
                    {tr({ en: "Enquiries", sw: "Maswali" })} ({enquiries.length})
                  </TabsTrigger>
                </>
              ) : null}
            </TabsList>
            <TabsContent value="website" className="mt-6">
              {canEdit ? <StaffCms schools={session.contentSchools as SchoolSlug[]} /> : null}
            </TabsContent>
            <TabsContent
              value="applications"
              className="mt-4 overflow-x-auto rounded-xl border border-border bg-card"
            >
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
                        <TableCell className="whitespace-nowrap">
                          {formatDate(a.created_at)}
                        </TableCell>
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
                          <span className="block text-xs text-muted-foreground">
                            {a.relationship}
                          </span>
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
                        <TableCell className="max-w-xs whitespace-pre-wrap text-sm">
                          {a.notes}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>
            <TabsContent
              value="enquiries"
              className="mt-4 overflow-x-auto rounded-xl border border-border bg-card"
            >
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
                        <TableCell className="whitespace-nowrap">
                          {formatDate(q.created_at)}
                        </TableCell>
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
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
}
