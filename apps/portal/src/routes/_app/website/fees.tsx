import { parseFeeAmount } from "@juviki/core/cms-validation";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Receipt, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PreviewDialog } from "@/components/content/PreviewDialog";
import { EmptyState } from "@/components/data/EmptyState";
import { DraftBadge, DraftNotice } from "@/components/data/drafts";
import { Field, PublishedSwitch } from "@/components/data/fields";
import { PageHeader } from "@/components/data/PageHeader";
import { SidePanel } from "@/components/data/SidePanel";
import { StatusBadge } from "@/components/data/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { publishLabel, useDrafts, withDrafts } from "@/lib/drafts";
import { useLang } from "@/lib/i18n";
import { deleteFee, saveFee, type DraftInfo } from "@/lib/portal.functions";
import { discard, savedMessage, useCms, useCmsAction } from "@/lib/use-cms";
import { NEW_ITEM_ID, useItemPreview } from "@/lib/use-preview";

export const Route = createFileRoute("/_app/website/fees")({
  head: () => ({ meta: [{ title: "Fees | JUVIKI Portal" }] }),
  component: FeesPage,
});

type FeeForm = {
  id: string | null;
  label_en: string;
  label_sw: string;
  amount: string;
  details_en: string;
  details_sw: string;
  sort_order: string;
  is_published: boolean;
  draft: DraftInfo | null;
  /** On the website (or hidden) already, not just a draft. */
  live: boolean;
};

const formatTzs = (amount: number) => `TZS ${amount.toLocaleString("en-US")}`;

function FeesPage() {
  const { tr } = useLang();
  const { school, data } = useCms();
  const run = useCmsAction(school);
  const items = withDrafts(data.fees, useDrafts(school, "fee"));
  const [form, setForm] = useState<FeeForm | null>(null);
  const { preview, showPreview, closePreview } = useItemPreview(school, data);
  const [saving, setSaving] = useState(false);

  const blank = (): FeeForm => ({
    id: null,
    label_en: "",
    label_sw: "",
    amount: "",
    details_en: "",
    details_sw: "",
    sort_order: String((data.fees.at(-1)?.sort_order ?? 0) + 10),
    is_published: true,
    draft: null,
    live: false,
  });

  async function previewForm() {
    if (!form) return;
    const { draft: _draft, live: _live, ...values } = form;
    await showPreview({
      kind: "fee",
      item: {
        ...values,
        id: form.id ?? NEW_ITEM_ID,
        amount: parseFeeAmount(form.amount.replace(/[,\s]/g, "")) ?? 0,
        sort_order: Number(form.sort_order) || 0,
      },
    });
  }

  async function save(asDraft: boolean) {
    if (!form) return;
    const amount = parseFeeAmount(form.amount.replace(/[,\s]/g, ""));
    // A draft may leave the amount out, but not hold something that isn't a number.
    if (amount === null && !(asDraft && !form.amount.trim())) {
      toast.error(
        tr({
          en: "Enter the amount as a number, e.g. 450000.",
          sw: "Andika kiasi kwa namba, mfano 450000.",
        }),
      );
      return;
    }
    setSaving(true);
    const ok = await run(
      () =>
        saveFee({
          data: {
            school,
            id: form.id,
            label_en: form.label_en,
            label_sw: form.label_sw,
            amount,
            details_en: form.details_en,
            details_sw: form.details_sw,
            sort_order: Number(form.sort_order) || 0,
            is_published: form.is_published,
            as_draft: asDraft,
            draft_revision: form.draft?.revision ?? null,
          },
        }),
      savedMessage(asDraft, { en: "Fee saved.", sw: "Ada imehifadhiwa." }),
      { en: "The fee could not be saved.", sw: "Ada imeshindikana kuhifadhiwa." },
    );
    setSaving(false);
    if (ok) setForm(null);
  }

  async function discardForm() {
    if (!form?.draft) return;
    setSaving(true);
    const ok = await discard(run, school, form.draft);
    setSaving(false);
    if (ok) setForm(null);
  }

  async function remove(id: string) {
    if (!window.confirm(tr({ en: "Delete this fee?", sw: "Ufute ada hii?" }))) return;
    setSaving(true);
    const ok = await run(
      () => deleteFee({ data: { id, school } }),
      { en: "Fee deleted.", sw: "Ada imefutwa." },
      { en: "The fee could not be deleted.", sw: "Ada imeshindikana kufutwa." },
    );
    setSaving(false);
    if (ok) setForm(null);
  }

  const open = ({ edit: f, draft, live }: (typeof items)[number]) =>
    setForm({
      ...f,
      amount: String(f.amount ?? ""),
      sort_order: String(f.sort_order),
      draft,
      live,
    });

  const addButton = (
    <Button onClick={() => setForm(blank())}>
      <Plus aria-hidden="true" /> {tr({ en: "New fee", sw: "Ada mpya" })}
    </Button>
  );

  return (
    <div>
      <PageHeader
        title={tr({ en: "Fees", sw: "Ada" })}
        description={tr({
          en: "The fee table on the school's Admissions page, in the order shown here.",
          sw: "Jedwali la ada kwenye ukurasa wa Udahili, kwa mpangilio huu.",
        })}
        actions={addButton}
      />
      {items.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={tr({ en: "No fees yet", sw: "Hakuna ada bado" })}
          body={tr({
            en: "Until you add fees, the website shows the built-in fee table.",
            sw: "Mpaka uongeze ada, tovuti inaonyesha jedwali la awali.",
          })}
          action={addButton}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">{tr({ en: "Order", sw: "Mpangilio" })}</TableHead>
                <TableHead>{tr({ en: "Fee", sw: "Ada" })}</TableHead>
                <TableHead className="w-40 text-right">
                  {tr({ en: "Amount", sw: "Kiasi" })}
                </TableHead>
                <TableHead className="w-44">{tr({ en: "Status", sw: "Hali" })}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((row) => {
                const { item: f, draft, live } = row;
                return (
                  <TableRow key={f.id} className="cursor-pointer" onClick={() => open(row)}>
                    <TableCell className="text-muted-foreground">{f.sort_order}</TableCell>
                    <TableCell>
                      <button
                        type="button"
                        className="text-left font-semibold hover:underline"
                        onClick={() => open(row)}
                      >
                        {tr({ en: f.label_en || f.label_sw, sw: f.label_sw || f.label_en }) ||
                          tr({ en: "Untitled", sw: "Bila jina" })}
                      </button>
                      {f.details_en ? (
                        <span className="line-clamp-1 text-xs text-muted-foreground">
                          {tr({ en: f.details_en, sw: f.details_sw })}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm whitespace-nowrap">
                      {f.amount === null ? null : formatTzs(f.amount)}
                    </TableCell>
                    <TableCell>
                      <span className="flex flex-wrap gap-1">
                        {live ? <StatusBadge published={f.is_published} /> : null}
                        {draft ? <DraftBadge live={live} /> : null}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <SidePanel
        open={form !== null}
        onOpenChange={(o) => !o && setForm(null)}
        title={
          form?.id
            ? tr({ en: "Edit fee", sw: "Badili ada" })
            : tr({ en: "New fee", sw: "Ada mpya" })
        }
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          void save(false);
        }}
        onSaveDraft={() => void save(true)}
        onPreview={() => void previewForm()}
        submitLabel={form ? tr(publishLabel(form.is_published)) : undefined}
        saving={saving}
        extraActions={
          form?.id && form.live ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => remove(form.id!)}
              disabled={saving}
            >
              <Trash2 aria-hidden="true" /> {tr({ en: "Delete", sw: "Futa" })}
            </Button>
          ) : null
        }
      >
        {form ? (
          <>
            {form.draft ? (
              <DraftNotice
                draft={form.draft}
                live={form.live}
                onDiscard={() => void discardForm()}
                busy={saving}
              />
            ) : null}
            <Field
              id="fee-label-en"
              label={tr({ en: "Fee name in English", sw: "Jina la ada kwa Kiingereza" })}
              value={form.label_en}
              onChange={(label_en) => setForm({ ...form, label_en })}
            />
            <Field
              id="fee-label-sw"
              label={tr({ en: "Fee name in Swahili", sw: "Jina la ada kwa Kiswahili" })}
              value={form.label_sw}
              onChange={(label_sw) => setForm({ ...form, label_sw })}
            />
            <Field
              id="fee-amount"
              label={tr({ en: "Amount (TZS)", sw: "Kiasi (TZS)" })}
              value={form.amount}
              onChange={(amount) => setForm({ ...form, amount })}
            />
            <Field
              id="fee-details-en"
              label={tr({
                en: "Details in English (optional)",
                sw: "Maelezo kwa Kiingereza (si lazima)",
              })}
              value={form.details_en}
              onChange={(details_en) => setForm({ ...form, details_en })}
              multiline
              rows={3}
              required={false}
            />
            <Field
              id="fee-details-sw"
              label={tr({
                en: "Details in Swahili (optional)",
                sw: "Maelezo kwa Kiswahili (si lazima)",
              })}
              value={form.details_sw}
              onChange={(details_sw) => setForm({ ...form, details_sw })}
              multiline
              rows={3}
              required={false}
            />
            <Field
              id="fee-order"
              type="number"
              label={tr({ en: "Order (smaller shows first)", sw: "Mpangilio (ndogo huanza)" })}
              value={form.sort_order}
              onChange={(sort_order) => setForm({ ...form, sort_order })}
            />
            <PublishedSwitch
              id="fee-published"
              checked={form.is_published}
              onChange={(is_published) => setForm({ ...form, is_published })}
            />
          </>
        ) : null}
      </SidePanel>
      <PreviewDialog preview={preview} onClose={closePreview} />
    </div>
  );
}
