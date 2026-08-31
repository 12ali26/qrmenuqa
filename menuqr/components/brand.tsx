import Link from "next/link";
import { cn } from "@/lib/utils";

/** Menuto logo mark — a navy rounded square with a teal "M" and lime underline. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={cn("h-7 w-7", className)}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="14" fill="#0A1E3F" />
      <path d="M14 46V18h7l11 16 11-16h7v28h-8V32l-10 14-10-14v14z" fill="#14B8A6" />
      <rect x="14" y="50" width="36" height="4" rx="2" fill="#84CC16" />
    </svg>
  );
}

export function Wordmark({
  className,
  href = "/",
}: {
  className?: string;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}
    >
      <Logo />
      <span className="text-lg">Menuto</span>
    </Link>
  );
}
