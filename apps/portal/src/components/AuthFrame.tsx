import type { ReactNode } from "react";

import { Crest } from "@/components/Crest";
import { LanguageSwitch } from "@/components/LanguageSwitch";

/** The centred card used by pages people see before signing in. */
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-secondary px-5 py-10 text-foreground">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Crest className="size-10" />
            <span className="font-display text-xl font-semibold">JUVIKI Portal</span>
          </div>
          <LanguageSwitch />
        </div>
        <div className="rounded-2xl border border-border bg-card p-7 shadow-sm">{children}</div>
      </div>
    </div>
  );
}
