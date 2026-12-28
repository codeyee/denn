import { api } from "../api";
import type { DynamicCollectionsResponse } from "@/lib/types";

export const dynamicCollectionActions = {
  list: (): Promise<DynamicCollectionsResponse> =>
    api.get("/content/dynamic-collections/", true),
  updateSettings: (data: {
    enabled?: boolean;
    collections?: Array<{ key: string; enabled: boolean }>;
  }): Promise<DynamicCollectionsResponse> =>
    api.patch("/content/dynamic-collections/settings/", data, true),
};
