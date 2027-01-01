import { Crest } from "./Crest";

/** The uploaded logo, or the built-in crest until one is uploaded. */
export function Logo({ src, className }: { src?: string | null | undefined; className?: string }) {
  if (!src) return className ? <Crest className={className} /> : <Crest />;
  return <img src={src} alt="" className={`${className ?? ""} object-contain`} />;
}
