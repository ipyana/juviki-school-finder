import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useLang } from "@/lib/i18n";

/** A labelled text box or text area for side-panel forms. */
export function Field({
  id,
  label,
  value,
  onChange,
  multiline = false,
  required = true,
  type = "text",
  autoComplete,
  rows = 5,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  required?: boolean;
  type?: string;
  autoComplete?: string;
  rows?: number;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {multiline ? (
        <Textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.currentTarget.value)}
          required={required}
          rows={rows}
        />
      ) : (
        <Input
          id={id}
          type={type}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.currentTarget.value)}
          required={required}
        />
      )}
    </div>
  );
}

/** The "shown on the website" switch. */
export function PublishedSwitch({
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
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
      <div>
        <Label htmlFor={id}>{tr({ en: "Show on the website", sw: "Onyesha kwenye tovuti" })}</Label>
        <p className="text-xs text-muted-foreground">
          {tr({
            en: "Hidden items stay saved here but visitors don't see them.",
            sw: "Vilivyofichwa vinabaki hapa lakini wageni hawavioni.",
          })}
        </p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

/** Read-only label and value, for detail panels. */
export function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
      <div className="mt-0.5 text-sm">{children}</div>
    </div>
  );
}
