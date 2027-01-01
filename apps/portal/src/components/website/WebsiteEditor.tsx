import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Suspense, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  parseFeeAmount,
  PHOTO_MIME_TYPES,
  photoValidationError,
} from "@juviki/core/cms-validation";
import { useLang, type Text } from "@/lib/i18n";
import { SCHOOL_NAMES, type SchoolSlug } from "@juviki/core/schools";
import { cmsContentQuery, type CmsContent } from "@/lib/queries";
import {
  deleteFee,
  deleteNews,
  deletePhoto,
  saveAdmissionsText,
  saveFee,
  saveNews,
  savePhotoDetails,
  uploadPhoto,
} from "@/lib/portal.functions";

/** Runs a save or delete on the server; returns the error instead of throwing. */
async function attempt(action: () => Promise<unknown>): Promise<{ error: unknown }> {
  try {
    await action();
    return { error: null };
  } catch (error) {
    return { error };
  }
}

type Message = { text: Text; error?: boolean };

type Refresh = () => Promise<void>;

function useRefresh(school: SchoolSlug): Refresh {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["staff", "cms", school] }),
      queryClient.invalidateQueries({ queryKey: ["public-school-content", school] }),
    ]);
  };
}

function StatusMessage({ message }: { message: Message | null }) {
  const { tr } = useLang();
  if (!message) return null;
  return (
    <p
      role={message.error ? "alert" : "status"}
      className={`mt-4 rounded-lg border p-3 text-sm ${message.error ? "border-destructive/40 text-destructive" : "border-border bg-secondary"}`}
    >
      {tr(message.text)}
    </p>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  multiline = false,
  required = true,
  type = "text",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  required?: boolean;
  type?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {multiline ? (
        <Textarea
          id={id}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          required={required}
          rows={4}
        />
      ) : (
        <Input
          id={id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          required={required}
        />
      )}
    </div>
  );
}

function FormButtons({ saving, onCancel }: { saving: boolean; onCancel?: () => void }) {
  const { tr } = useLang();
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="submit" disabled={saving}>
        {saving ? tr({ en: "Saving…", sw: "Inahifadhi…" }) : tr({ en: "Save", sw: "Hifadhi" })}
      </Button>
      {onCancel ? (
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          {tr({ en: "Cancel", sw: "Ghairi" })}
        </Button>
      ) : null}
    </div>
  );
}

function PublishedSwitch({
  id,
  checked,
  onChange,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const { tr } = useLang();
  return (
    <div className="flex items-center gap-3">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <Label htmlFor={id}>
        {checked
          ? tr({ en: "Visible on the website", sw: "Inaonekana kwenye tovuti" })
          : tr({ en: "Hidden from the website", sw: "Imefichwa kwenye tovuti" })}
      </Label>
    </div>
  );
}

function Empty({ text }: { text: Text }) {
  const { tr } = useLang();
  return <p className="rounded-xl border border-dashed p-5 text-muted-foreground">{tr(text)}</p>;
}

function AdmissionsEditor({ school, data }: { school: SchoolSlug; data: CmsContent }) {
  const { tr } = useLang();
  const refresh = useRefresh(school);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [form, setForm] = useState({
    title_en: data.admissions?.title_en ?? "",
    title_sw: data.admissions?.title_sw ?? "",
    body_en: data.admissions?.body_en ?? "",
    body_sw: data.admissions?.body_sw ?? "",
  });

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    const { error } = await attempt(() => saveAdmissionsText({ data: { school, ...form } }));
    setSaving(false);
    if (error) {
      console.error(error);
      setMessage({
        error: true,
        text: {
          en: "The admissions text could not be saved.",
          sw: "Maelezo ya udahili yameshindikana kuhifadhiwa.",
        },
      });
      return;
    }
    await refresh();
    setMessage({
      text: { en: "Admissions text updated.", sw: "Maelezo ya udahili yamebadilishwa." },
    });
  }

  return (
    <form
      onSubmit={save}
      className="max-w-3xl space-y-5 rounded-xl border border-border bg-card p-5"
    >
      <p className="text-sm text-muted-foreground">
        {tr({
          en: "This is the introduction at the top of the admissions page.",
          sw: "Haya ni maelezo yanayoonekana juu ya ukurasa wa udahili.",
        })}
      </p>
      <div className="grid gap-5 md:grid-cols-2">
        <Field
          id="admissions-title-en"
          label={tr({ en: "Heading in English", sw: "Kichwa kwa Kiingereza" })}
          value={form.title_en}
          onChange={(title_en) => setForm({ ...form, title_en })}
        />
        <Field
          id="admissions-title-sw"
          label={tr({ en: "Heading in Swahili", sw: "Kichwa kwa Kiswahili" })}
          value={form.title_sw}
          onChange={(title_sw) => setForm({ ...form, title_sw })}
        />
        <Field
          id="admissions-body-en"
          label={tr({ en: "Introduction in English", sw: "Utangulizi kwa Kiingereza" })}
          value={form.body_en}
          onChange={(body_en) => setForm({ ...form, body_en })}
          multiline
        />
        <Field
          id="admissions-body-sw"
          label={tr({ en: "Introduction in Swahili", sw: "Utangulizi kwa Kiswahili" })}
          value={form.body_sw}
          onChange={(body_sw) => setForm({ ...form, body_sw })}
          multiline
        />
      </div>
      <FormButtons saving={saving} />
      <StatusMessage message={message} />
    </form>
  );
}

type NewsForm = {
  id: string | null;
  title_en: string;
  title_sw: string;
  body_en: string;
  body_sw: string;
  published_on: string;
  is_published: boolean;
};

function blankNews(): NewsForm {
  return {
    id: null,
    title_en: "",
    title_sw: "",
    body_en: "",
    body_sw: "",
    published_on: new Date().toISOString().slice(0, 10),
    is_published: true,
  };
}

function NewsEditor({ school, data }: { school: SchoolSlug; data: CmsContent }) {
  const { tr } = useLang();
  const refresh = useRefresh(school);
  const [form, setForm] = useState<NewsForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    setMessage(null);
    const values = {
      title_en: form.title_en.trim(),
      title_sw: form.title_sw.trim(),
      body_en: form.body_en.trim(),
      body_sw: form.body_sw.trim(),
      published_on: form.published_on,
      is_published: form.is_published,
    };
    const result = await attempt(() => saveNews({ data: { ...values, id: form.id, school } }));
    setSaving(false);
    if (result.error) {
      console.error(result.error);
      setMessage({
        error: true,
        text: { en: "The news item could not be saved.", sw: "Taarifa imeshindikana kuhifadhiwa." },
      });
      return;
    }
    await refresh();
    setForm(null);
    setMessage({ text: { en: "News saved.", sw: "Taarifa imehifadhiwa." } });
  }

  async function remove(id: string) {
    if (!window.confirm(tr({ en: "Delete this news item?", sw: "Ufute taarifa hii?" }))) return;
    const { error } = await attempt(() => deleteNews({ data: { id, school } }));
    if (error) {
      console.error(error);
      setMessage({
        error: true,
        text: { en: "The news item could not be deleted.", sw: "Taarifa imeshindikana kufutwa." },
      });
      return;
    }
    await refresh();
    setMessage({ text: { en: "News deleted.", sw: "Taarifa imefutwa." } });
  }

  return (
    <div className="space-y-5">
      {!form ? (
        <Button onClick={() => setForm(blankNews())}>
          <Plus /> {tr({ en: "Add news", sw: "Ongeza taarifa" })}
        </Button>
      ) : (
        <form onSubmit={save} className="space-y-5 rounded-xl border border-border bg-card p-5">
          <h3 className="text-xl font-semibold">
            {form.id
              ? tr({ en: "Edit news", sw: "Badili taarifa" })
              : tr({ en: "Add news", sw: "Ongeza taarifa" })}
          </h3>
          <div className="grid gap-5 md:grid-cols-2">
            <Field
              id="news-title-en"
              label={tr({ en: "Heading in English", sw: "Kichwa kwa Kiingereza" })}
              value={form.title_en}
              onChange={(title_en) => setForm({ ...form, title_en })}
            />
            <Field
              id="news-title-sw"
              label={tr({ en: "Heading in Swahili", sw: "Kichwa kwa Kiswahili" })}
              value={form.title_sw}
              onChange={(title_sw) => setForm({ ...form, title_sw })}
            />
            <Field
              id="news-body-en"
              label={tr({ en: "News in English", sw: "Taarifa kwa Kiingereza" })}
              value={form.body_en}
              onChange={(body_en) => setForm({ ...form, body_en })}
              multiline
            />
            <Field
              id="news-body-sw"
              label={tr({ en: "News in Swahili", sw: "Taarifa kwa Kiswahili" })}
              value={form.body_sw}
              onChange={(body_sw) => setForm({ ...form, body_sw })}
              multiline
            />
          </div>
          <div className="max-w-xs">
            <Field
              id="news-date"
              label={tr({ en: "News date", sw: "Tarehe ya taarifa" })}
              type="date"
              value={form.published_on}
              onChange={(published_on) => setForm({ ...form, published_on })}
            />
          </div>
          <PublishedSwitch
            id="news-published"
            checked={form.is_published}
            onChange={(is_published) => setForm({ ...form, is_published })}
          />
          <FormButtons saving={saving} onCancel={() => setForm(null)} />
        </form>
      )}
      <StatusMessage message={message} />
      {data.news.length === 0 ? (
        <Empty
          text={{
            en: "No news has been added for this school.",
            sw: "Hakuna taarifa iliyoongezwa kwa shule hii.",
          }}
        />
      ) : (
        <div className="space-y-3">
          {data.news.map((item) => (
            <article key={item.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{tr({ en: item.title_en, sw: item.title_sw })}</h3>
                  <p className="text-sm text-muted-foreground">
                    {item.published_on} ·{" "}
                    {item.is_published
                      ? tr({ en: "Published", sw: "Imechapishwa" })
                      : tr({ en: "Hidden", sw: "Imefichwa" })}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setForm({ ...item })}
                  >
                    <Pencil /> {tr({ en: "Edit", sw: "Badili" })}
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => remove(item.id)}>
                    <Trash2 /> {tr({ en: "Delete", sw: "Futa" })}
                  </Button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">
                {tr({ en: item.body_en, sw: item.body_sw })}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

type FeeForm = {
  id: string | null;
  label_en: string;
  label_sw: string;
  amount: string;
  details_en: string;
  details_sw: string;
  sort_order: string;
  is_published: boolean;
};

const blankFee: FeeForm = {
  id: null,
  label_en: "",
  label_sw: "",
  amount: "",
  details_en: "",
  details_sw: "",
  sort_order: "0",
  is_published: true,
};

function FeeEditor({ school, data }: { school: SchoolSlug; data: CmsContent }) {
  const { tr } = useLang();
  const refresh = useRefresh(school);
  const [form, setForm] = useState<FeeForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    const amount = parseFeeAmount(form.amount);
    if (amount === null) {
      setMessage({
        error: true,
        text: {
          en: "Enter a valid fee amount of zero or more.",
          sw: "Weka kiasi sahihi cha ada, sifuri au zaidi.",
        },
      });
      return;
    }
    setSaving(true);
    setMessage(null);
    const values = {
      label_en: form.label_en.trim(),
      label_sw: form.label_sw.trim(),
      amount,
      details_en: form.details_en.trim(),
      details_sw: form.details_sw.trim(),
      sort_order: Number(form.sort_order) || 0,
      is_published: form.is_published,
    };
    const result = await attempt(() => saveFee({ data: { ...values, id: form.id, school } }));
    setSaving(false);
    if (result.error) {
      console.error(result.error);
      setMessage({
        error: true,
        text: { en: "The fee entry could not be saved.", sw: "Ada imeshindikana kuhifadhiwa." },
      });
      return;
    }
    await refresh();
    setForm(null);
    setMessage({ text: { en: "Fee entry saved.", sw: "Ada imehifadhiwa." } });
  }

  async function remove(id: string) {
    if (!window.confirm(tr({ en: "Delete this fee entry?", sw: "Ufute ada hii?" }))) return;
    const { error } = await attempt(() => deleteFee({ data: { id, school } }));
    if (error) {
      console.error(error);
      setMessage({
        error: true,
        text: { en: "The fee entry could not be deleted.", sw: "Ada imeshindikana kufutwa." },
      });
      return;
    }
    await refresh();
    setMessage({ text: { en: "Fee entry deleted.", sw: "Ada imefutwa." } });
  }

  return (
    <div className="space-y-5">
      {!form ? (
        <Button onClick={() => setForm(blankFee)}>
          <Plus /> {tr({ en: "Add a fee", sw: "Ongeza ada" })}
        </Button>
      ) : (
        <form onSubmit={save} className="space-y-5 rounded-xl border border-border bg-card p-5">
          <h3 className="text-xl font-semibold">
            {form.id
              ? tr({ en: "Edit fee", sw: "Badili ada" })
              : tr({ en: "Add a fee", sw: "Ongeza ada" })}
          </h3>
          <div className="grid gap-5 md:grid-cols-2">
            <Field
              id="fee-label-en"
              label={tr({
                en: "Class or fee name in English",
                sw: "Jina la darasa au ada kwa Kiingereza",
              })}
              value={form.label_en}
              onChange={(label_en) => setForm({ ...form, label_en })}
            />
            <Field
              id="fee-label-sw"
              label={tr({
                en: "Class or fee name in Swahili",
                sw: "Jina la darasa au ada kwa Kiswahili",
              })}
              value={form.label_sw}
              onChange={(label_sw) => setForm({ ...form, label_sw })}
            />
            <Field
              id="fee-amount"
              label={tr({
                en: "Amount in Tanzanian shillings",
                sw: "Kiasi kwa shilingi za Tanzania",
              })}
              type="number"
              value={form.amount}
              onChange={(amount) => setForm({ ...form, amount })}
            />
            <Field
              id="fee-order"
              label={tr({ en: "Display order", sw: "Mpangilio wa kuonyesha" })}
              type="number"
              value={form.sort_order}
              onChange={(sort_order) => setForm({ ...form, sort_order })}
            />
            <Field
              id="fee-details-en"
              label={tr({
                en: "Details in English (optional)",
                sw: "Maelezo kwa Kiingereza (si lazima)",
              })}
              value={form.details_en}
              onChange={(details_en) => setForm({ ...form, details_en })}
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
              required={false}
            />
          </div>
          <PublishedSwitch
            id="fee-published"
            checked={form.is_published}
            onChange={(is_published) => setForm({ ...form, is_published })}
          />
          <FormButtons saving={saving} onCancel={() => setForm(null)} />
        </form>
      )}
      <StatusMessage message={message} />
      {data.fees.length === 0 ? (
        <Empty
          text={{
            en: "No fees have been added for this school.",
            sw: "Hakuna ada zilizoongezwa kwa shule hii.",
          }}
        />
      ) : (
        <div className="space-y-3">
          {data.fees.map((item) => (
            <article
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-5"
            >
              <div>
                <h3 className="font-semibold">
                  {tr({ en: item.label_en, sw: item.label_sw })} — TZS{" "}
                  {item.amount.toLocaleString()}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {tr({ en: item.details_en, sw: item.details_sw })} ·{" "}
                  {item.is_published
                    ? tr({ en: "Published", sw: "Imechapishwa" })
                    : tr({ en: "Hidden", sw: "Imefichwa" })}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setForm({
                      ...item,
                      amount: String(item.amount),
                      sort_order: String(item.sort_order),
                    })
                  }
                >
                  <Pencil /> {tr({ en: "Edit", sw: "Badili" })}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => remove(item.id)}>
                  <Trash2 /> {tr({ en: "Delete", sw: "Futa" })}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

type PhotoForm = {
  id: string | null;
  file: File | null;
  caption_en: string;
  caption_sw: string;
  sort_order: string;
  is_published: boolean;
};

const blankPhoto: PhotoForm = {
  id: null,
  file: null,
  caption_en: "",
  caption_sw: "",
  sort_order: "0",
  is_published: true,
};

function PhotoEditor({ school, data }: { school: SchoolSlug; data: CmsContent }) {
  const { tr } = useLang();
  const refresh = useRefresh(school);
  const [form, setForm] = useState<PhotoForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    if (form.file) {
      const invalid = photoValidationError(form.file);
      if (invalid === "type") {
        setMessage({
          error: true,
          text: {
            en: "Choose a JPEG, PNG or WebP image.",
            sw: "Chagua picha ya JPEG, PNG au WebP.",
          },
        });
        return;
      }
      if (invalid === "size") {
        setMessage({
          error: true,
          text: { en: "The photo must be 5 MB or smaller.", sw: "Picha lazima iwe MB 5 au chini." },
        });
        return;
      }
    }
    if (!form.id && !form.file) {
      setMessage({
        error: true,
        text: { en: "Choose a photo to upload.", sw: "Chagua picha ya kupakia." },
      });
      return;
    }
    setSaving(true);
    setMessage(null);
    const values = {
      caption_en: form.caption_en.trim(),
      caption_sw: form.caption_sw.trim(),
      sort_order: Number(form.sort_order) || 0,
      is_published: form.is_published,
    };
    if (form.id) {
      const { id } = form;
      const { error } = await attempt(() => savePhotoDetails({ data: { ...values, id, school } }));
      setSaving(false);
      if (error) {
        console.error(error);
        setMessage({
          error: true,
          text: {
            en: "The photo details could not be saved.",
            sw: "Maelezo ya picha yameshindikana kuhifadhiwa.",
          },
        });
        return;
      }
    } else if (form.file) {
      const body = new FormData();
      body.set("school", school);
      body.set("file", form.file);
      body.set("caption_en", values.caption_en);
      body.set("caption_sw", values.caption_sw);
      body.set("sort_order", String(values.sort_order));
      body.set("is_published", String(values.is_published));
      const { error } = await attempt(() => uploadPhoto({ data: body }));
      if (error) {
        console.error(error);
        setSaving(false);
        setMessage({
          error: true,
          text: { en: "The photo could not be uploaded.", sw: "Picha imeshindikana kupakiwa." },
        });
        return;
      }
      setSaving(false);
    }
    await refresh();
    setForm(null);
    setMessage({ text: { en: "Photo saved.", sw: "Picha imehifadhiwa." } });
  }

  async function remove(id: string) {
    if (!window.confirm(tr({ en: "Delete this photo?", sw: "Ufute picha hii?" }))) return;
    const { error } = await attempt(() => deletePhoto({ data: { id, school } }));
    if (error) {
      console.error(error);
      setMessage({
        error: true,
        text: { en: "The photo could not be deleted.", sw: "Picha imeshindikana kufutwa." },
      });
      return;
    }
    await refresh();
    setMessage({ text: { en: "Photo deleted.", sw: "Picha imefutwa." } });
  }

  return (
    <div className="space-y-5">
      {!form ? (
        <Button onClick={() => setForm(blankPhoto)}>
          <Plus /> {tr({ en: "Add a photo", sw: "Ongeza picha" })}
        </Button>
      ) : (
        <form onSubmit={save} className="space-y-5 rounded-xl border border-border bg-card p-5">
          <h3 className="text-xl font-semibold">
            {form.id
              ? tr({ en: "Edit photo details", sw: "Badili maelezo ya picha" })
              : tr({ en: "Add a photo", sw: "Ongeza picha" })}
          </h3>
          {!form.id ? (
            <div className="space-y-2">
              <Label htmlFor="photo-file">
                {tr({
                  en: "Photo (JPEG, PNG or WebP, up to 5 MB)",
                  sw: "Picha (JPEG, PNG au WebP, hadi MB 5)",
                })}
              </Label>
              <Input
                id="photo-file"
                type="file"
                accept={PHOTO_MIME_TYPES.join(",")}
                onChange={(event) =>
                  setForm({ ...form, file: event.currentTarget.files?.[0] ?? null })
                }
                required
              />
            </div>
          ) : null}
          <div className="grid gap-5 md:grid-cols-2">
            <Field
              id="photo-caption-en"
              label={tr({
                en: "Caption in English (optional)",
                sw: "Maelezo kwa Kiingereza (si lazima)",
              })}
              value={form.caption_en}
              onChange={(caption_en) => setForm({ ...form, caption_en })}
              required={false}
            />
            <Field
              id="photo-caption-sw"
              label={tr({
                en: "Caption in Swahili (optional)",
                sw: "Maelezo kwa Kiswahili (si lazima)",
              })}
              value={form.caption_sw}
              onChange={(caption_sw) => setForm({ ...form, caption_sw })}
              required={false}
            />
            <Field
              id="photo-order"
              label={tr({ en: "Display order", sw: "Mpangilio wa kuonyesha" })}
              type="number"
              value={form.sort_order}
              onChange={(sort_order) => setForm({ ...form, sort_order })}
            />
          </div>
          <PublishedSwitch
            id="photo-published"
            checked={form.is_published}
            onChange={(is_published) => setForm({ ...form, is_published })}
          />
          <FormButtons saving={saving} onCancel={() => setForm(null)} />
        </form>
      )}
      <StatusMessage message={message} />
      {data.photos.length === 0 ? (
        <Empty
          text={{
            en: "No photos have been added for this school.",
            sw: "Hakuna picha zilizoongezwa kwa shule hii.",
          }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.photos.map((item) => (
            <article
              key={item.id}
              className="overflow-hidden rounded-xl border border-border bg-card"
            >
              <img
                src={item.url}
                alt={tr({
                  en: item.caption_en || "School photo",
                  sw: item.caption_sw || "Picha ya shule",
                })}
                className="aspect-4/3 w-full object-cover"
              />
              <div className="p-4">
                <p className="text-sm font-semibold">
                  {tr({
                    en: item.caption_en || "School photo",
                    sw: item.caption_sw || "Picha ya shule",
                  })}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.is_published
                    ? tr({ en: "Published", sw: "Imechapishwa" })
                    : tr({ en: "Hidden", sw: "Imefichwa" })}
                </p>
                <div className="mt-3 flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setForm({
                        id: item.id,
                        file: null,
                        caption_en: item.caption_en,
                        caption_sw: item.caption_sw,
                        sort_order: String(item.sort_order),
                        is_published: item.is_published,
                      })
                    }
                  >
                    <Pencil /> {tr({ en: "Edit", sw: "Badili" })}
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => remove(item.id)}>
                    <Trash2 /> {tr({ en: "Delete", sw: "Futa" })}
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function SchoolContentEditor({ school }: { school: SchoolSlug }) {
  const { tr } = useLang();
  const { data } = useSuspenseQuery(cmsContentQuery(school));
  return (
    <Tabs defaultValue="news" className="mt-6">
      <TabsList className="h-auto flex-wrap">
        <TabsTrigger value="news">{tr({ en: "News", sw: "Taarifa" })}</TabsTrigger>
        <TabsTrigger value="photos">{tr({ en: "Photos", sw: "Picha" })}</TabsTrigger>
        <TabsTrigger value="fees">{tr({ en: "Fees", sw: "Ada" })}</TabsTrigger>
        <TabsTrigger value="admissions">
          {tr({ en: "Admissions text", sw: "Maelezo ya udahili" })}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="news" className="mt-5">
        <NewsEditor key={school} school={school} data={data} />
      </TabsContent>
      <TabsContent value="photos" className="mt-5">
        <PhotoEditor key={school} school={school} data={data} />
      </TabsContent>
      <TabsContent value="fees" className="mt-5">
        <FeeEditor key={school} school={school} data={data} />
      </TabsContent>
      <TabsContent value="admissions" className="mt-5">
        <AdmissionsEditor key={school} school={school} data={data} />
      </TabsContent>
    </Tabs>
  );
}

/** Website editing for the schools this person may edit (`schools`, never empty). */
export function WebsiteEditor({ schools }: { schools: SchoolSlug[] }) {
  const { tr } = useLang();
  const [school, setSchool] = useState<SchoolSlug>(schools[0] ?? "riverside");
  return (
    <section>
      <p className="max-w-2xl text-muted-foreground">
        {tr({
          en: "Choose a school, then update its website. Hidden items stay saved here but are not shown to visitors.",
          sw: "Chagua shule, kisha badili taarifa zake. Vitu vilivyofichwa vinabaki hapa lakini havionyeshwi kwa wageni.",
        })}
      </p>
      <div
        className="mt-5 flex flex-wrap gap-2"
        aria-label={tr({ en: "School to edit", sw: "Shule ya kubadili" })}
      >
        {schools.map((slug) => (
          <Button
            key={slug}
            type="button"
            variant={school === slug ? "default" : "outline"}
            onClick={() => setSchool(slug)}
          >
            {SCHOOL_NAMES[slug]}
          </Button>
        ))}
      </div>
      <Suspense
        fallback={
          <p className="mt-6 text-muted-foreground">
            {tr({ en: "Loading website content…", sw: "Inapakia taarifa za tovuti…" })}
          </p>
        }
      >
        <SchoolContentEditor key={school} school={school} />
      </Suspense>
    </section>
  );
}
