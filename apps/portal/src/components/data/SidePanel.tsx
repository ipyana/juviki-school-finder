import { Eye } from "lucide-react";
import type { FormEvent, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useLang } from "@/lib/i18n";

/**
 * The right-hand panel used to create, edit or inspect one item, as in a cloud dashboard.
 * With `onSubmit` it is a form with Save and Cancel; without, a read-only view.
 */
export function SidePanel({
  open,
  onOpenChange,
  title,
  description,
  children,
  onSubmit,
  onSaveDraft,
  onPreview,
  saving = false,
  submitLabel,
  extraActions,
  wide = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string | undefined;
  children: ReactNode;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  /** Adds a "Save draft" button, which works on an unfinished form too. */
  onSaveDraft?: (() => void) | undefined;
  /** Adds a "Preview" button, which shows the form's content on the real page. */
  onPreview?: (() => void) | undefined;
  saving?: boolean;
  submitLabel?: string | undefined;
  /** Left-aligned footer buttons, e.g. Delete. */
  extraActions?: ReactNode;
  /** A wider panel, for long forms. */
  wide?: boolean;
}) {
  const { tr } = useLang();
  const body = (
    <>
      <SheetHeader className="border-b border-border p-5 text-left">
        <SheetTitle>{title}</SheetTitle>
        {description ? <SheetDescription>{description}</SheetDescription> : null}
      </SheetHeader>
      <div className="flex-1 space-y-5 overflow-y-auto p-5">{children}</div>
      <SheetFooter className="flex-row flex-wrap items-center justify-between gap-2 border-t border-border p-4 sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {extraActions}
          {onPreview ? (
            <Button type="button" variant="outline" onClick={onPreview} disabled={saving}>
              <Eye aria-hidden="true" /> {tr({ en: "Preview", sw: "Hakiki" })}
            </Button>
          ) : null}
        </div>
        <div className="ml-auto flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            {onSubmit ? tr({ en: "Cancel", sw: "Ghairi" }) : tr({ en: "Close", sw: "Funga" })}
          </Button>
          {onSaveDraft ? (
            <Button type="button" variant="outline" onClick={onSaveDraft} disabled={saving}>
              {tr({ en: "Save draft", sw: "Hifadhi rasimu" })}
            </Button>
          ) : null}
          {onSubmit ? (
            <Button type="submit" disabled={saving}>
              {saving
                ? tr({ en: "Saving…", sw: "Inahifadhi…" })
                : (submitLabel ?? tr({ en: "Save", sw: "Hifadhi" }))}
            </Button>
          ) : null}
        </div>
      </SheetFooter>
    </>
  );
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className={`flex w-full flex-col gap-0 p-0 ${wide ? "sm:max-w-2xl" : "sm:max-w-lg"}`}
      >
        {onSubmit ? (
          <form onSubmit={onSubmit} className="flex h-full flex-col">
            {body}
          </form>
        ) : (
          body
        )}
      </SheetContent>
    </Sheet>
  );
}
