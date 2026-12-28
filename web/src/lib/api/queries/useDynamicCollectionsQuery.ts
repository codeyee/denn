import { useQuery } from "@tanstack/react-query";

import { dynamicCollectionActions } from "@/lib/api";
import { queryKeys } from "./keys";
import type { DynamicCollectionsResponse } from "@/lib/types";

export function useDynamicCollectionsQuery(
  enabled = true,
  initialData?: DynamicCollectionsResponse,
) {
  return useQuery({
    queryKey: queryKeys.dynamicCollections.all,
    queryFn: dynamicCollectionActions.list,
    enabled,
    initialData,
    staleTime: 30_000,
  });
}
