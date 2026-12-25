import { useId } from "react";

/** An envelope whose flap is a check mark. */
export function Mark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.75} viewBox="0 0 32 24" aria-hidden="true">
      <rect width="32" height="24" rx="2.5" fill="var(--ink)" />
      <path d="M5 8.5l8.5 8L27 5" fill="none" stroke="var(--sheet)" strokeWidth="3.2" />
    </svg>
  );
}

const format = (date: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-CA", { timeZone: "UTC", ...options }).format(new Date(date));
export const longDate = (date: string) => format(date, { day: "numeric", month: "long", year: "numeric" });

/** Appears only on letters a referee has approved. */
export function Postmark({ date, lands = false }: { date: string; lands?: boolean }) {
  const id = useId();
  return (
    <svg className={`postmark${lands ? " lands" : ""}`} viewBox="0 0 200 116" role="img" aria-label={`Approved by the referee on ${longDate(date)}`}>
      <g fill="none" stroke="currentColor" strokeWidth="2.2">
        <circle cx="58" cy="58" r="54" />
        <circle cx="58" cy="58" r="35" strokeWidth="1.4" />
        {[30, 44, 58, 72, 86].map((y) => <path key={y} d={`M${y === 58 ? 114 : 109} ${y}q11-7 22 0t22 0 22 0 20 0`} />)}
        <path id={id} d="M58 58m-41.5 0a41.5 41.5 0 1 1 83 0a41.5 41.5 0 1 1-83 0" stroke="none" />
      </g>
      <g fill="currentColor" fontFamily="var(--sans)" fontWeight="700" textAnchor="middle">
        <text fontSize="11.5" textAnchor="start"><textPath href={`#${id}`} textLength="254">APPROVED BY REFEREE  ✶  COMMEND  ✶ </textPath></text>
        <text x="58" y="55" fontSize="17">{format(date, { day: "numeric", month: "short" })}</text>
        <text x="58" y="73" fontSize="15">{format(date, { year: "numeric" })}</text>
      </g>
    </svg>
  );
}
