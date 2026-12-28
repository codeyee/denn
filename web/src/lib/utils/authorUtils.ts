import { Author } from "@/lib/types";

function isEmptyArray(arr: unknown): arr is null | undefined {
  return !arr || !Array.isArray(arr) || arr.length === 0;
}

function isAuthorArray(authors: Author[] | string[]): authors is Author[] {
  if (authors.length === 0) return false;
  const firstItem = authors[0];

  return (
    typeof firstItem === "object" &&
    firstItem !== null &&
    "name" in firstItem
  );
}

export function formatAuthors(authors: Author[] | string[] | null | undefined, max = 3): string {
  if (isEmptyArray(authors)) return "";

  const names = isAuthorArray(authors)
    ? authors.map((author) => author.name)
    : [...authors];

  if (names.length <= max) return names.join(", ");

  return `${names.slice(0, max).join(", ")} & ${names.length - max} more`;
}

export function getAuthorNames(authors: Author[] | string[] | null | undefined): string[] {
  if (isEmptyArray(authors)) return [];

  if (isAuthorArray(authors)) {
    return authors.map((author) => author.name);
  }

  return authors;
}
