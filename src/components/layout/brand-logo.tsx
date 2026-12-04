import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "dark" | "light";
  href?: string;
  className?: string;
}

export function BrandLogo({
  variant = "dark",
  href = "/",
  className,
}: BrandLogoProps) {
  const isLight = variant === "light";

  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 group", className)}
    >
      <span
        className={cn(
          "relative flex h-9 w-9 items-center justify-center rounded-lg border transition-transform duration-200 group-hover:scale-[1.03]",
          isLight
            ? "border-white/15 bg-white/10 text-white"
            : "border-navy-800/15 bg-navy-900 text-white shadow-xs"
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path
            d="M4 17.5L12 4.5L20 17.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7.5 14H16.5"
            stroke="#3B82F6"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="12" cy="4.5" r="1.5" fill="#3B82F6" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-base font-bold tracking-tight",
            isLight ? "text-white" : "text-navy-900"
          )}
        >
          EngineerReady
          <span className="text-electric-500 ml-1">AI</span>
        </span>
        <span
          className={cn(
            "text-[10px] font-medium tracking-wider uppercase mt-0.5",
            isLight ? "text-slate-400" : "text-slate-500"
          )}
        >
          Career OS
        </span>
      </span>
    </Link>
  );
}
