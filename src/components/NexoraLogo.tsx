import React from "react";

interface NexoraLogoProps {
  variant?: "dark-bg" | "light-bg" | "compact";
  showTagline?: boolean;
}

export function NexoraLogo({
  variant = "light-bg",
  showTagline = false,
}: NexoraLogoProps) {
  const titleColor =
    variant === "dark-bg"
      ? "text-white"
      : variant === "compact"
      ? "text-slate-800 dark:text-white"
      : "text-slate-800";
  const taglineColor =
    variant === "dark-bg"
      ? "text-slate-200"
      : "text-slate-500 dark:text-slate-300";

  return (
    <div className="inline-flex flex-col select-none">
      <div className="flex items-center gap-2.5">
        {/* Folded orange ribbon emblem matching NEXORA Enterprises */}
        <svg
          width="32"
          height="32"
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path d="M11 6L28 2L28 10L11 14Z" fill="#FB923C" />
          <path d="M11 14L28 10L24 19L7 23Z" fill="#F97316" />
          <path d="M11 22L28 18L24 27L7 31Z" fill="#EA580C" />
          <path d="M11 30L25 26.5L21 35L11 38Z" fill="#C2410C" />
        </svg>

        <div className="flex flex-col leading-none">
          <span
            className={`font-extrabold tracking-[0.14em] ${
              variant === "compact" ? "text-base" : "text-xl"
            } ${titleColor}`}
          >
            NEXORA
          </span>
          <span
            className={`font-semibold tracking-[0.18em] text-orange-500 mt-0.5 ${
              variant === "compact" ? "text-[9.5px]" : "text-[10.5px]"
            }`}
          >
            Enterprises
          </span>
        </div>
      </div>

      {showTagline && (
        <span
          className={`mt-2 text-[10px] font-semibold tracking-[0.22em] uppercase ${taglineColor}`}
        >
          INNOVATE • AUTOMATE • GROW
        </span>
      )}
    </div>
  );
}
