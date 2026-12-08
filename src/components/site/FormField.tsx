import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";

export const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring";

export function FormField({
  id,
  label,
  optional,
  error,
  children,
}: {
  id: string;
  label: string;
  optional?: string;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label}
        {optional ? (
          <span className="ml-1 font-normal text-muted-foreground">({optional})</span>
        ) : null}
      </Label>
      {children}
      {error ? (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function SentPanel({
  title,
  body,
  again,
  onAgain,
}: {
  title: string;
  body: string;
  again: string;
  onAgain: () => void;
}) {
  return (
    <div
      role="status"
      className="rounded-2xl border border-primary/30 bg-secondary p-8 text-center"
    >
      <h3 className="text-2xl font-semibold">{title}</h3>
      <p className="mx-auto mt-3 max-w-md text-muted-foreground">{body}</p>
      <button
        type="button"
        onClick={onAgain}
        className="mt-6 cursor-pointer text-sm font-bold text-primary underline underline-offset-4"
      >
        {again}
      </button>
    </div>
  );
}
