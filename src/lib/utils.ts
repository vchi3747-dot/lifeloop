import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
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
