"use client";

export function RmusicSymbol({ className = "w-7 h-7" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M24 58C20 42 32 28 55 28C77 28 89 41 85 56C81 71 61 75 43 84C31 90 26 99 33 107C39 113 49 110 52 100C55 89 67 79 81 72C93 66 98 52 96 39"
        stroke="#f4f4f5"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M44 45C39 53 38 66 42 75"
        stroke="#a1a1aa"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M86 18V69C86 84 96 99 109 106"
        stroke="#f4f4f5"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M86 18C97 24 108 32 109 45C102 38 95 34 86 33Z"
        fill="#f4f4f5"
      />
      <path d="M54 45L73 55.5L54 66Z" fill="#f4f4f5" />
    </svg>
  );
}

export default function BrandLogo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <RmusicSymbol
        className={compact ? "w-6 h-6 shrink-0" : "w-7 h-7 shrink-0"}
      />
      <span
        className={`font-semibold tracking-tight text-zinc-100 leading-none whitespace-nowrap ${
          compact ? "text-base" : "text-lg"
        }`}
      >
        Rmusic
      </span>
    </div>
  );
}
