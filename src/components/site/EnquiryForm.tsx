import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { enquirySchema, failedFields } from "@/lib/form-schemas";
import { useLang } from "@/lib/i18n";
import type { School } from "@/lib/schools";

import { FormField, SentPanel } from "./FormField";

export function EnquiryForm({ school }: { school: School }) {
  const { tr } = useLang();
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const invalid = tr({ en: "Please check this field.", sw: "Tafadhali angalia sehemu hii." });

  const send = useMutation({
    mutationFn: async (v: z.infer<typeof enquirySchema>) => {
      const { error } = await supabase.from("enquiries").insert({
        school: school.slug,
        parent_name: v.parent_name,
        phone: v.phone,
        email: v.email || null,
        message: v.message,
      });
      if (error) throw error;
    },
  });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = enquirySchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) {
      setErrors(failedFields(parsed.error));
      return;
    }
    setErrors({});
    send.mutate(parsed.data);
  }

  if (send.isSuccess) {
    return (
      <SentPanel
        title={tr({ en: "Thank you, your message is sent", sw: "Asante, ujumbe wako umetumwa" })}
        body={tr({
          en: `The ${school.shortName} office will call you back on the number you gave.`,
          sw: `Ofisi ya ${school.shortName} itakupigia kwa namba uliyotoa.`,
        })}
        again={tr({ en: "Send another message", sw: "Tuma ujumbe mwingine" })}
        onAgain={() => send.reset()}
      />
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="space-y-5 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8"
    >
      <FormField
        id="enq-name"
        label={tr({ en: "Your name", sw: "Jina lako" })}
        error={errors["parent_name"] ? invalid : undefined}
      >
        <Input id="enq-name" name="parent_name" autoComplete="name" />
      </FormField>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          id="enq-phone"
          label={tr({ en: "Phone number", sw: "Namba ya simu" })}
          error={errors["phone"] ? invalid : undefined}
        >
          <Input id="enq-phone" name="phone" type="tel" autoComplete="tel" />
        </FormField>
        <FormField
          id="enq-email"
          label={tr({ en: "Email", sw: "Barua pepe" })}
          optional={tr({ en: "optional", sw: "si lazima" })}
          error={errors["email"] ? invalid : undefined}
        >
          <Input id="enq-email" name="email" type="email" autoComplete="email" />
        </FormField>
      </div>
      <FormField
        id="enq-message"
        label={tr({ en: "Your question", sw: "Swali lako" })}
        error={errors["message"] ? invalid : undefined}
      >
        <Textarea id="enq-message" name="message" rows={5} />
      </FormField>
      {send.isError ? (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {tr({
            en: "We could not send your message. Please try again.",
            sw: "Hatukuweza kutuma ujumbe wako. Tafadhali jaribu tena.",
          })}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={send.isPending} className="rounded-full">
        {send.isPending
          ? tr({ en: "Sending…", sw: "Inatuma…" })
          : tr({ en: "Send enquiry", sw: "Tuma ombi la taarifa" })}
      </Button>
    </form>
  );
}
