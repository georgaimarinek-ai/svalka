/** Знак «Круговорот»: буква «С» со стрелкой по кругу на терракотовой плитке. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="48" height="48" rx="14" className="fill-brand" />
      <path
        d="M32.43 16.93 A11 11 0 1 0 30.5 32.9"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M37.2 25.6 L37.6 35.6 L27.9 33.2Z"
        fill="#fff"
        stroke="#fff"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Логотип целиком: знак заменяет первую букву, дальше идёт «валка». */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-0.5 font-display text-[26px] leading-none font-bold tracking-tight">
      <LogoMark size={32} />
      <span aria-hidden="true">валка</span>
      <span className="sr-only">Свалка</span>
    </span>
  );
}
