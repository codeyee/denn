import { Content } from "@/lib/types";
import { formatReleaseDate } from "@/lib/utils/dateUtils";

export function getReleaseDate(item: Content): string {
  if (item.release_date) {
    return formatReleaseDate(item.release_date as string);
  }
  return "";
}

export function getOriginalTitle(item: Content): string {
  if ("original_title" in item && item.original_title) {
    return item.original_title as string;
  }
  return "";
}
