import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Convert a Date to a YYYY-MM-DD string using the user's local timezone.
 * Avoids .toISOString().slice(0,10) which returns UTC date and can be off by a day.
 */
export function toLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Title-case a person/display name: "venkat kumar" -> "Venkat Kumar". Preserves hyphens & apostrophes. */
export function toTitleCase(input: string | null | undefined): string {
  if (!input) return "";
  return input
    .trim()
    .toLocaleLowerCase()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((word) =>
      word
        .split(/([-'])/)
        .map((part) => (part === "-" || part === "'" ? part : part.charAt(0).toLocaleUpperCase() + part.slice(1)))
        .join(""),
    )
    .join(" ");
}
