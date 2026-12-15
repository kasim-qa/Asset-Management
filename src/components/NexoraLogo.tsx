import React from "react";

interface NexoraLogoProps {
  variant?: "dark-bg" | "light-bg" | "compact";
  showTagline?: boolean;
}

export function NexoraLogo({
  variant = "light-bg",
  showTagline = false,
}: NexoraLogoProps) {
  const baseLettersColor =
    variant === "dark-bg"
      ? "text-white"
      : variant === "compact"
      ? "text-slate-700 dark:text-white"
      : "text-slate-700";

  const taglineColor =
    variant === "dark-bg"
      ? "text-slate-200"
      : "text-slate-500 dark:text-slate-300";

  const iconSize = variant === "compact" ? 30 : 38;

  return (
    <div className="inline-flex flex-col select-none">
      <div className="flex items-center gap-3">
        {/* Twin curved orange swoosh ribbons + bottom-right triangle matching uploaded logo */}
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Upper curved orange ribbon */}
          <path
            d="M12 18C12 12.5 16.5 9 23.5 7.5L36 4.5V13.5L23.5 16.5C18.5 17.7 15.5 20 13.5 23.5C12.3 21.8 12 19.9 12 18Z"
            fill="#F97316"
          />
          {/* Lower curved orange ribbon */}
          <path
            d="M12 31.5C12 26 16.5 22.5 23.5 21L36 18V27L23.5 30C18.5 31.2 15.5 33.5 13.5 37C12.3 35.3 12 33.4 12 31.5Z"
            fill="#FB7118"
          />
          {/* Bottom-right orange triangle accent */}
          <path d="M23 36.5L36 31.5V41.5L23 36.5Z" fill="#F97316" />
        </svg>

        <div className="flex flex-col leading-none">
          <div
            className={`font-bold tracking-[0.22em] ${
              variant === "compact" ? "text-[17px]" : "text-[23px]"
            }`}
          >
            <span className={baseLettersColor}>NEX</span>
            <span className="text-[#f97316]">O</span>
            <span className={baseLettersColor}>RA</span>
          </div>
          <span
            className={`font-medium tracking-[0.34em] text-[#f97316] mt-1 uppercase ${
              variant === "compact" ? "text-[8.5px]" : "text-[10.5px]"
            }`}
          >
            ENTERPRISES
          </span>
        </div>
      </div>

      {showTagline && (
        <span
          className={`mt-2.5 text-[10px] font-semibold tracking-[0.22em] uppercase ${taglineColor}`}
        >
          INNOVATE • AUTOMATE • GROW
        </span>
      )}
    </div>
  );
}
