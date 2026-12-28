import { api } from "../api";
import { buildQueryString } from "../utils/queryParams";
import { getSourceApi } from "@/lib/contentTypes";
import type {
  ContentItem,
  ContentType,
} from "@/lib/types";

export const contentItemActions = {
  get: (id: number, country?: string): Promise<ContentItem> => {
    // Sprint 07 canonical id-first endpoint: hits ContentItemDetailByIdView
    // which always hydrates `source_data` (the legacy `/content/items/<id>/`
    // ViewSet does not include it by default, leaving the UI with a bare
    // ContentItem and crashing the detail page).
    const query = buildQueryString({ addCountry: true, country });
    return api.get<ContentItem>(`/content/${id}/${query}`, true);
  },

  getOrCreate: (
    externalId: string,
    contentType: ContentType,
    country?: string
  ): Promise<ContentItem> => {
    const normalizedType = contentType.toUpperCase() as ContentType;
    const query = country ? `?country=${encodeURIComponent(country)}` : "";

    return api.post<ContentItem>(
      `/content/items/get_or_create/${query}`,
      {
        source_api: getSourceApi(normalizedType),
        external_id: externalId,
        content_type: normalizedType,
      },
      true
    );
  },
};
