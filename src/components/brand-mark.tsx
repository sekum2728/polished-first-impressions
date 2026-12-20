import { cn } from "@/lib/utils";

/** The school's guest-book mark: an open book under rays of light. Mirrors public/favicon.svg. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-10 shrink-0", className)}>
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <g className="stroke-gold" strokeWidth="3.2" strokeLinecap="round">
        <path d="M32 9v7" />
        <path d="M17 14l4 6" />
        <path d="M47 14l-4 6" />
      </g>
      <path
        d="M12 27c7-3 14-3 20 2 6-5 13-5 20-2v24c-7-3-14-3-20 2-6-5-13-5-20-2z"
        className="fill-primary-foreground"
      />
      <path d="M32 29v24" className="stroke-primary" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
