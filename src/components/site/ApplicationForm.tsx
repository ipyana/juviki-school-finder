import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { applicationSchema, failedFields } from "@/lib/form-schemas";
import { useLang } from "@/lib/i18n";
import { CLASS_OPTIONS, type School } from "@/lib/schools";

import { FormField, SentPanel, selectClass } from "./FormField";

const RELATIONSHIPS = [
  { value: "Mother", label: { en: "Mother", sw: "Mama" } },
  { value: "Father", label: { en: "Father", sw: "Baba" } },
  { value: "Guardian", label: { en: "Guardian", sw: "Mlezi" } },
];

export function ApplicationForm({ school }: { school: School }) {
  const { tr } = useLang();
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const invalid = tr({ en: "Please check this field.", sw: "Tafadhali angalia sehemu hii." });
  const err = (name: string) => (errors[name] ? invalid : undefined);
  const optional = tr({ en: "optional", sw: "si lazima" });
  const choose = tr({ en: "Choose…", sw: "Chagua…" });

  const send = useMutation({
    mutationFn: async (v: z.infer<typeof applicationSchema>) => {
      const { error } = await supabase.from("applications").insert({
        school: school.slug,
        child_name: v.child_name,
        date_of_birth: v.date_of_birth,
        gender: v.gender,
        class_applying: v.class_applying,
        previous_school: v.previous_school || null,
        parent_name: v.parent_name,
        relationship: v.relationship,
        phone: v.phone,
        email: v.email || null,
        address: v.address,
        notes: v.notes || null,
      });
      if (error) throw error;
    },
  });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = applicationSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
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
        title={tr({ en: "Application received", sw: "Maombi yamepokelewa" })}
        body={tr({
          en: `Thank you for applying to ${school.name}. The school office will call you to arrange the next step.`,
          sw: `Asante kwa kuomba nafasi ${school.name}. Ofisi ya shule itakupigia kupanga hatua inayofuata.`,
        })}
        again={tr({ en: "Apply for another child", sw: "Omba kwa mtoto mwingine" })}
        onAgain={() => send.reset()}
      />
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="space-y-8 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8"
    >
      <fieldset className="space-y-5">
        <legend className="font-display text-xl font-semibold">
          {tr({ en: "About the child", sw: "Kuhusu mtoto" })}
        </legend>
        <FormField
          id="app-child"
          label={tr({ en: "Child's full name", sw: "Jina kamili la mtoto" })}
          error={err("child_name")}
        >
          <Input id="app-child" name="child_name" />
        </FormField>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id="app-dob"
            label={tr({ en: "Date of birth", sw: "Tarehe ya kuzaliwa" })}
            error={err("date_of_birth")}
          >
            <Input id="app-dob" name="date_of_birth" type="date" />
          </FormField>
          <FormField
            id="app-gender"
            label={tr({ en: "Gender", sw: "Jinsia" })}
            error={err("gender")}
          >
            <select id="app-gender" name="gender" defaultValue="" className={selectClass}>
              <option value="" disabled>
                {choose}
              </option>
              <option value="girl">{tr({ en: "Girl", sw: "Msichana" })}</option>
              <option value="boy">{tr({ en: "Boy", sw: "Mvulana" })}</option>
            </select>
          </FormField>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id="app-class"
            label={tr({ en: "Class applying for", sw: "Darasa analoomba" })}
            error={err("class_applying")}
          >
            <select id="app-class" name="class_applying" defaultValue="" className={selectClass}>
              <option value="" disabled>
                {choose}
              </option>
              {CLASS_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {tr(c.label)}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            id="app-prev"
            label={tr({ en: "Previous school", sw: "Shule aliyotoka" })}
            optional={optional}
            error={err("previous_school")}
          >
            <Input id="app-prev" name="previous_school" />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="font-display text-xl font-semibold">
          {tr({ en: "Parent or guardian", sw: "Mzazi au mlezi" })}
        </legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id="app-parent"
            label={tr({ en: "Your full name", sw: "Jina lako kamili" })}
            error={err("parent_name")}
          >
            <Input id="app-parent" name="parent_name" autoComplete="name" />
          </FormField>
          <FormField
            id="app-rel"
            label={tr({ en: "Relationship to the child", sw: "Uhusiano na mtoto" })}
            error={err("relationship")}
          >
            <select id="app-rel" name="relationship" defaultValue="" className={selectClass}>
              <option value="" disabled>
                {choose}
              </option>
              {RELATIONSHIPS.map((r) => (
                <option key={r.value} value={r.value}>
                  {tr(r.label)}
                </option>
              ))}
            </select>
          </FormField>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id="app-phone"
            label={tr({ en: "Phone number", sw: "Namba ya simu" })}
            error={err("phone")}
          >
            <Input id="app-phone" name="phone" type="tel" autoComplete="tel" />
          </FormField>
          <FormField
            id="app-email"
            label={tr({ en: "Email", sw: "Barua pepe" })}
            optional={optional}
            error={err("email")}
          >
            <Input id="app-email" name="email" type="email" autoComplete="email" />
          </FormField>
        </div>
        <FormField
          id="app-address"
          label={tr({ en: "Where you live", sw: "Mahali unapoishi" })}
          error={err("address")}
        >
          <Input id="app-address" name="address" autoComplete="street-address" />
        </FormField>
        <FormField
          id="app-notes"
          label={tr({ en: "Anything we should know", sw: "Jambo lolote tunalopaswa kujua" })}
          optional={optional}
          error={err("notes")}
        >
          <Textarea id="app-notes" name="notes" rows={4} />
        </FormField>
      </fieldset>

      {send.isError ? (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {tr({
            en: "We could not send your application. Please try again.",
            sw: "Hatukuweza kutuma maombi yako. Tafadhali jaribu tena.",
          })}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={send.isPending} className="rounded-full">
        {send.isPending
          ? tr({ en: "Sending…", sw: "Inatuma…" })
          : tr({ en: "Submit application", sw: "Tuma maombi" })}
      </Button>
    </form>
  );
}
