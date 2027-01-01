/*
 * Draws a form for any website section from its field list (see
 * @juviki/core/site-content/fields). Text comes in English and Swahili pairs; lists can be
 * added to, reordered and trimmed; pictures are uploaded on the spot.
 */
import {
  emptyObject,
  ICON_KEYS,
  type Field,
  type JsonValue,
  type Text,
} from "@juviki/core/site-content/fields";
import { extraPageId, extraPageLink, LINK_TARGETS } from "@juviki/core/site-content/links";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Bus,
  ChevronRight,
  FlaskConical,
  Globe,
  HeartHandshake,
  ImageIcon,
  Music,
  Palette,
  Plus,
  ShieldCheck,
  Sprout,
  Trash2,
  Trophy,
  Upload,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLang } from "@/lib/i18n";
import { uploadSiteAsset } from "@/lib/portal.functions";
import { sitePagesQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export type SiteScopeValue = "riverside" | "juviki" | "group";

const ICONS: Record<(typeof ICON_KEYS)[number], LucideIcon> = {
  book: BookOpen,
  heart: HeartHandshake,
  shield: ShieldCheck,
  sprout: Sprout,
  users: Users,
  music: Music,
  trophy: Trophy,
  bus: Bus,
  utensils: UtensilsCrossed,
  palette: Palette,
  flask: FlaskConical,
  globe: Globe,
};

type Obj = { [key: string]: JsonValue };
const asObj = (v: JsonValue | undefined): Obj =>
  v && typeof v === "object" && !Array.isArray(v) ? v : {};
const asText = (v: JsonValue | undefined): Text => {
  const o = asObj(v);
  return {
    en: typeof o["en"] === "string" ? o["en"] : "",
    sw: typeof o["sw"] === "string" ? o["sw"] : "",
  };
};
const asString = (v: JsonValue | undefined) => (typeof v === "string" ? v : "");

const selectClass = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

/** All the fields of one object (a section, a group or a list item). */
export function FieldsEditor({
  fields,
  value,
  onChange,
  scope,
  idPrefix,
}: {
  fields: Field[];
  value: Obj;
  onChange: (value: Obj) => void;
  scope: SiteScopeValue;
  idPrefix: string;
}) {
  return (
    <div className="space-y-5">
      {fields.map((f) => (
        <FieldEditor
          key={f.key}
          field={f}
          value={value[f.key]}
          onChange={(v) => onChange({ ...value, [f.key]: v })}
          scope={scope}
          id={`${idPrefix}-${f.key}`}
        />
      ))}
    </div>
  );
}

function FieldEditor({
  field,
  value,
  onChange,
  scope,
  id,
}: {
  field: Field;
  value: JsonValue | undefined;
  onChange: (value: JsonValue) => void;
  scope: SiteScopeValue;
  id: string;
}) {
  const { tr } = useLang();
  const label = tr(field.label);
  const help = field.help ? (
    <p className="text-xs text-muted-foreground">{tr(field.help)}</p>
  ) : null;

  switch (field.kind) {
    case "text":
    case "longtext": {
      const t = asText(value);
      const Box = field.kind === "longtext" ? Textarea : Input;
      return (
        <div className="space-y-2">
          <p className="text-sm font-medium">{label}</p>
          {help}
          <div className="grid gap-2 sm:grid-cols-2">
            {(["en", "sw"] as const).map((lang) => (
              <div key={lang} className="space-y-1">
                <Label htmlFor={`${id}-${lang}`} className="text-xs text-muted-foreground">
                  {lang === "en"
                    ? tr({ en: "English", sw: "Kiingereza" })
                    : tr({ en: "Swahili", sw: "Kiswahili" })}
                </Label>
                <Box
                  id={`${id}-${lang}`}
                  value={t[lang]}
                  required={!field.optional || (field.optional === "sw" && lang === "en")}
                  {...(field.kind === "longtext" ? { rows: 4 } : {})}
                  onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
                    onChange({ ...t, [lang]: e.currentTarget.value })
                  }
                />
              </div>
            ))}
          </div>
        </div>
      );
    }
    case "plain":
      return (
        <div className="space-y-1.5">
          <Label htmlFor={id}>{label}</Label>
          {help}
          <Input
            id={id}
            type={
              field.format === "url"
                ? "url"
                : field.format === "email"
                  ? "email"
                  : field.format === "phone"
                    ? "tel"
                    : "text"
            }
            value={asString(value)}
            required={!field.optional && (!field.format || field.format === "slug")}
            onChange={(e) => onChange(e.currentTarget.value)}
          />
        </div>
      );
    case "number":
      return (
        <div className="space-y-1.5">
          <Label htmlFor={id}>{label}</Label>
          <Input
            id={id}
            type="number"
            value={typeof value === "number" ? String(value) : ""}
            min={field.min ?? 0}
            max={field.max}
            onChange={(e) => onChange(Number(e.currentTarget.value) || 0)}
          />
        </div>
      );
    case "date":
      return (
        <div className="space-y-1.5">
          <Label htmlFor={id}>{label}</Label>
          <Input
            id={id}
            type="date"
            value={asString(value)}
            required
            onChange={(e) => onChange(e.currentTarget.value)}
          />
        </div>
      );
    case "icon": {
      const current = (ICON_KEYS as readonly string[]).includes(asString(value))
        ? asString(value)
        : "book";
      return (
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium">{label}</legend>
          <div className="flex flex-wrap gap-1.5">
            {ICON_KEYS.map((key) => {
              const Icon = ICONS[key];
              return (
                <button
                  key={key}
                  type="button"
                  aria-label={key}
                  aria-pressed={current === key}
                  onClick={() => onChange(key)}
                  className={cn(
                    "flex size-9 items-center justify-center rounded-md border",
                    current === key
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-secondary",
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </fieldset>
      );
    }
    case "choice":
      return (
        <div className="space-y-1.5">
          <Label htmlFor={id}>{label}</Label>
          <select
            id={id}
            className={selectClass}
            value={asString(value)}
            onChange={(e) => onChange(e.currentTarget.value)}
          >
            {field.options.map((o) => (
              <option key={o.value} value={o.value}>
                {tr(o.label)}
              </option>
            ))}
          </select>
        </div>
      );
    case "link":
      return <LinkPicker field={field} value={value} onChange={onChange} scope={scope} id={id} />;
    case "paragraphs":
      return <ParagraphsEditor id={id} label={label} value={value} onChange={onChange} />;
    case "image":
      return (
        <div className="space-y-1.5">
          <p className="text-sm font-medium">{label}</p>
          {help}
          <ImagePicker
            id={id}
            scope={scope}
            src={asString(value)}
            onChange={onChange}
            onRemove={field.optional ? () => onChange("") : undefined}
          />
        </div>
      );
    case "photo": {
      const photo = asObj(value);
      const alt = asText(photo["alt"]);
      const src = photo["kind"] === "photo" ? asString(photo["src"]) : "";
      return (
        <div className="space-y-2">
          <p className="text-sm font-medium">{label}</p>
          <ImagePicker
            id={id}
            scope={scope}
            src={src}
            emptyLabel={tr({
              en: "A drawing shows until you upload a photo.",
              sw: "Mchoro unaonekana mpaka upakie picha.",
            })}
            onChange={(url) => onChange({ kind: "photo", src: url, alt })}
            onRemove={
              src
                ? () => onChange({ kind: "mock", icon: "users", tone: "primary", alt })
                : undefined
            }
          />
          <FieldEditor
            field={{
              key: "alt",
              kind: "text",
              optional: true,
              label: { en: "Description for screen readers", sw: "Maelezo kwa wasioona" },
            }}
            value={alt}
            onChange={(a) => onChange({ ...photo, alt: a } as Obj)}
            scope={scope}
            id={`${id}-alt`}
          />
        </div>
      );
    }
    case "group":
      return (
        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-semibold">{label}</legend>
          {help}
          <FieldsEditor
            fields={field.fields}
            value={asObj(value)}
            onChange={onChange}
            scope={scope}
            idPrefix={id}
          />
        </fieldset>
      );
    case "list":
      return <ListEditor field={field} value={value} onChange={onChange} scope={scope} id={id} />;
  }
}

const EXTERNAL = "external";

/** Chooses where a link goes: one of this site's pages, an extra page, or another website. */
function LinkPicker({
  field,
  value,
  onChange,
  scope,
  id,
}: {
  field: Extract<Field, { kind: "link" }>;
  value: JsonValue | undefined;
  onChange: (value: JsonValue) => void;
  scope: SiteScopeValue;
  id: string;
}) {
  const { tr } = useLang();
  const { data: pages } = useQuery(sitePagesQuery(scope));
  const link = asString(value);
  const pageId = extraPageId(link);
  const targets = LINK_TARGETS[field.scope];
  const external = link !== "" && !pageId && !targets.some((t) => t.value === link);
  const page = pages?.find((p) => p.id === pageId);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{tr(field.label)}</Label>
      {field.help ? <p className="text-xs text-muted-foreground">{tr(field.help)}</p> : null}
      <select
        id={id}
        className={selectClass}
        value={external ? EXTERNAL : link}
        required={!field.optional}
        onChange={(e) => {
          const next = e.currentTarget.value;
          onChange(next === EXTERNAL ? "https://" : next);
        }}
      >
        <option value="">
          {field.optional
            ? tr({ en: "No link", sw: "Hakuna kiungo" })
            : tr({ en: "Choose a page", sw: "Chagua ukurasa" })}
        </option>
        <optgroup label={tr({ en: "Pages of this site", sw: "Kurasa za tovuti hii" })}>
          {targets.map((t) => (
            <option key={t.value} value={t.value}>
              {tr(t.label)}
            </option>
          ))}
        </optgroup>
        {pages?.length ? (
          <optgroup label={tr({ en: "Extra pages", sw: "Kurasa za ziada" })}>
            {pages.map((p) => (
              <option key={p.id} value={extraPageLink(p.id)}>
                {tr(p.title)}
                {p.is_published ? "" : ` (${tr({ en: "hidden", sw: "umefichwa" })})`}
              </option>
            ))}
          </optgroup>
        ) : null}
        {pageId && pages && !page ? (
          <option value={link}>{tr({ en: "A deleted page", sw: "Ukurasa uliofutwa" })}</option>
        ) : null}
        <option value={EXTERNAL}>{tr({ en: "Another website…", sw: "Tovuti nyingine…" })}</option>
      </select>
      {external ? (
        <Input
          type="url"
          value={link}
          required
          aria-label={tr({ en: "Web address", sw: "Anwani ya tovuti" })}
          onChange={(e) => onChange(e.currentTarget.value || "https://")}
        />
      ) : null}
      {pageId && pages && !page?.is_published ? (
        <p className="text-xs text-destructive">
          {page
            ? tr({
                en: "Visitors won't see this link until the page is shown on the website.",
                sw: "Wageni hawataona kiungo hiki mpaka ukurasa uonyeshwe kwenye tovuti.",
              })
            : tr({
                en: "This page was deleted, so visitors don't see this link.",
                sw: "Ukurasa huu umefutwa, hivyo wageni hawaoni kiungo hiki.",
              })}
        </p>
      ) : null}
    </div>
  );
}

function ParagraphsEditor({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: JsonValue | undefined;
  onChange: (value: JsonValue) => void;
}) {
  const { tr } = useLang();
  const paragraphs = Array.isArray(value) ? value.map(asText) : [];
  // Kept as typed, so blank lines don't vanish while someone is still writing.
  const [raw, setRaw] = useState({
    en: paragraphs.map((p) => p.en).join("\n\n"),
    sw: paragraphs.map((p) => p.sw).join("\n\n"),
  });
  const update = (next: { en: string; sw: string }) => {
    setRaw(next);
    const split = (t: string) =>
      t
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);
    const en = split(next.en);
    const sw = split(next.sw);
    onChange(en.map((p, i) => ({ en: p, sw: sw[i] ?? p })));
  };
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <p className="text-xs text-muted-foreground">
        {tr({ en: "Leave a blank line between paragraphs.", sw: "Acha mstari mtupu kati ya aya." })}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {(["en", "sw"] as const).map((lang) => (
          <div key={lang} className="space-y-1">
            <Label htmlFor={`${id}-${lang}`} className="text-xs text-muted-foreground">
              {lang === "en"
                ? tr({ en: "English", sw: "Kiingereza" })
                : tr({ en: "Swahili", sw: "Kiswahili" })}
            </Label>
            <Textarea
              id={`${id}-${lang}`}
              rows={8}
              required
              value={raw[lang]}
              onChange={(e) => update({ ...raw, [lang]: e.currentTarget.value })}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function ImagePicker({
  id,
  scope,
  src,
  onChange,
  onRemove,
  emptyLabel,
}: {
  id: string;
  scope: SiteScopeValue;
  src: string;
  onChange: (url: string) => void;
  onRemove?: (() => void) | undefined;
  emptyLabel?: string;
}) {
  const { tr } = useLang();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    if (file.size > 5 * 1024 * 1024) {
      toast.error(
        tr({ en: "The picture must be 5 MB or smaller.", sw: "Picha lazima iwe MB 5 au chini." }),
      );
      return;
    }
    setBusy(true);
    const body = new FormData();
    body.set("scope", scope);
    body.set("file", file);
    try {
      const { url } = await uploadSiteAsset({ data: body });
      onChange(url);
    } catch (error) {
      console.error(error);
      toast.error(
        tr({ en: "Upload a JPEG, PNG or WebP picture.", sw: "Pakia picha ya JPEG, PNG au WebP." }),
      );
    }
    setBusy(false);
  }

  return (
    <div className="flex items-center gap-3">
      <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-secondary">
        {src.startsWith("/media/") ? (
          <img src={src} alt="" className="size-full object-cover" />
        ) : src.startsWith("builtin:") ? (
          <span className="px-1 text-center text-[10px] leading-tight text-muted-foreground">
            {tr({ en: "Built-in photo", sw: "Picha ya awali" })}
          </span>
        ) : (
          <ImageIcon className="size-6 text-muted-foreground" aria-hidden="true" />
        )}
      </div>
      <div className="space-y-1.5">
        {!src && emptyLabel ? <p className="text-xs text-muted-foreground">{emptyLabel}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            <Upload aria-hidden="true" />
            {busy
              ? tr({ en: "Uploading…", sw: "Inapakia…" })
              : src
                ? tr({ en: "Replace", sw: "Badilisha" })
                : tr({ en: "Upload", sw: "Pakia" })}
          </Button>
          {onRemove && src ? (
            <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
              {tr({ en: "Remove", sw: "Ondoa" })}
            </Button>
          ) : null}
        </div>
        <input
          ref={input}
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (file) void upload(file);
          }}
        />
      </div>
    </div>
  );
}

function ListEditor({
  field,
  value,
  onChange,
  scope,
  id,
}: {
  field: Extract<Field, { kind: "list" }>;
  value: JsonValue | undefined;
  onChange: (value: JsonValue) => void;
  scope: SiteScopeValue;
  id: string;
}) {
  const { tr } = useLang();
  const items = Array.isArray(value) ? value.map(asObj) : [];
  const [open, setOpen] = useState<number | null>(null);
  const max = field.max ?? 24;
  const min = field.min ?? 0;

  const set = (next: Obj[]) => onChange(next);
  const move = (i: number, d: -1 | 1) => {
    const next = [...items];
    const [item] = next.splice(i, 1);
    next.splice(i + d, 0, item!);
    set(next);
    setOpen(open === i ? i + d : open);
  };
  const title = (item: Obj, i: number) => {
    const v = item[field.itemTitle];
    const text =
      typeof v === "string"
        ? v
        : asText(v)[tr({ en: "en", sw: "sw" }) as "en" | "sw"] || asText(v).en;
    return text || `${tr({ en: "Item", sw: "Kipengele" })} ${i + 1}`;
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{tr(field.label)}</p>
      {field.help ? <p className="text-xs text-muted-foreground">{tr(field.help)}</p> : null}
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="rounded-lg border border-border">
            <div className="flex items-center gap-1 px-2 py-1.5">
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-2 rounded px-1 py-1 text-left text-sm font-semibold hover:bg-secondary"
                aria-expanded={open === i}
                onClick={() => setOpen(open === i ? null : i)}
              >
                <ChevronRight
                  className={cn("size-4 shrink-0 transition-transform", open === i && "rotate-90")}
                  aria-hidden="true"
                />
                <span className="truncate">{title(item, i)}</span>
              </button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                disabled={i === 0}
                onClick={() => move(i, -1)}
                aria-label={tr({ en: "Move up", sw: "Panda juu" })}
              >
                <ArrowUp aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                disabled={i === items.length - 1}
                onClick={() => move(i, 1)}
                aria-label={tr({ en: "Move down", sw: "Shuka chini" })}
              >
                <ArrowDown aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                disabled={items.length <= min}
                onClick={() => {
                  set(items.filter((_, j) => j !== i));
                  setOpen(null);
                }}
                aria-label={tr({ en: "Remove", sw: "Ondoa" })}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
            {open === i ? (
              <div className="border-t border-border p-4">
                <FieldsEditor
                  fields={field.item}
                  value={item}
                  onChange={(v) => set(items.map((x, j) => (j === i ? v : x)))}
                  scope={scope}
                  idPrefix={`${id}-${i}`}
                />
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {items.length < max ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            set([...items, emptyObject(field.item)]);
            setOpen(items.length);
          }}
        >
          <Plus aria-hidden="true" /> {tr({ en: "Add", sw: "Ongeza" })}
        </Button>
      ) : null}
    </div>
  );
}
