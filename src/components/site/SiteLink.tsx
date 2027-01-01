import { Link } from "@tanstack/react-router";
import type { ComponentProps } from "react";

import type { LinkTarget } from "@/lib/site-links";

/** A link staff chose in the portal: inside this site, or to another website. */
export function SiteLink({
  target,
  ...props
}: { target: LinkTarget } & Omit<ComponentProps<"a">, "href" | "target">) {
  if ("href" in target) return <a href={target.href} {...props} />;
  return (
    <Link {...target.route} activeOptions={{ exact: target.exact, includeHash: true }} {...props} />
  );
}
