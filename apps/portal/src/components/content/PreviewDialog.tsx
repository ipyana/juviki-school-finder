import { PREVIEW_CONTENT, PREVIEW_READY, type PreviewMessage } from "@juviki/core/preview";
import { Monitor, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useLang } from "@/lib/i18n";
import type { Preview } from "@/lib/preview";

/** The real website page with the edited content on it, over the editing form. */
export function PreviewDialog({
  preview,
  onClose,
}: {
  preview: Preview | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={preview !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex h-[96dvh] w-[97vw] max-w-none flex-col gap-0 overflow-hidden p-0">
        {preview ? <PreviewFrame preview={preview} /> : null}
      </DialogContent>
    </Dialog>
  );
}

const SLOW_MS = 12_000;

function PreviewFrame({ preview }: { preview: Preview }) {
  const { tr } = useLang();
  const frame = useRef<HTMLIFrameElement>(null);
  const [state, setState] = useState<"loading" | "shown" | "failed">("loading");
  const [phone, setPhone] = useState(false);

  useEffect(() => {
    const site = new URL(preview.url).origin;
    // The page says when it is ready, again after each full page load inside the frame.
    const answer = (event: MessageEvent<{ type?: string }>) => {
      const page = frame.current?.contentWindow;
      if (!page || event.source !== page || event.origin !== site) return;
      if (event.data?.type !== PREVIEW_READY) return;
      const message: PreviewMessage = {
        type: PREVIEW_CONTENT,
        preview: preview.content,
        photos: preview.photos,
      };
      page.postMessage(message, site);
      setState("shown");
    };
    window.addEventListener("message", answer);
    const slow = setTimeout(() => setState((s) => (s === "loading" ? "failed" : s)), SLOW_MS);
    return () => {
      window.removeEventListener("message", answer);
      clearTimeout(slow);
    };
  }, [preview]);

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-4 py-3 pr-12">
        <div className="min-w-0 flex-1 basis-60">
          <DialogTitle className="text-base">{tr({ en: "Preview", sw: "Hakiki" })}</DialogTitle>
          <DialogDescription>
            {preview.note
              ? tr(preview.note)
              : tr({
                  en: "Only you can see this. The website changes when you press Publish.",
                  sw: "Ni wewe tu unayeona hii. Tovuti hubadilika ukibonyeza Chapisha.",
                })}
          </DialogDescription>
        </div>
        <div className="flex gap-1">
          <Button
            type="button"
            size="sm"
            variant={phone ? "ghost" : "secondary"}
            aria-pressed={!phone}
            onClick={() => setPhone(false)}
          >
            <Monitor aria-hidden="true" /> {tr({ en: "Computer", sw: "Kompyuta" })}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={phone ? "secondary" : "ghost"}
            aria-pressed={phone}
            onClick={() => setPhone(true)}
          >
            <Smartphone aria-hidden="true" /> {tr({ en: "Phone", sw: "Simu" })}
          </Button>
        </div>
      </div>
      <div className="relative min-h-0 flex-1 bg-secondary">
        {/* No allow-forms: trying out a form in a preview must not send a real enquiry. */}
        <iframe
          ref={frame}
          src={preview.url}
          title={tr({ en: "Website preview", sw: "Hakiki ya tovuti" })}
          sandbox="allow-scripts allow-same-origin"
          className={`mx-auto block h-full bg-white ${phone ? "w-[390px] max-w-full border-x border-border" : "w-full"}`}
        />
        {state !== "shown" ? (
          <p
            role="status"
            className="absolute inset-0 grid place-items-center bg-secondary p-6 text-center text-sm"
          >
            {state === "loading"
              ? tr({ en: "Loading the preview…", sw: "Hakiki inapakia…" })
              : tr({
                  en: "The website didn't answer, so the preview can't be shown. Your text is safe: close this to go on editing.",
                  sw: "Tovuti haikujibu, hivyo hakiki haiwezi kuonyeshwa. Maandishi yako yako salama: funga hapa uendelee kuhariri.",
                })}
          </p>
        ) : null}
      </div>
    </>
  );
}
