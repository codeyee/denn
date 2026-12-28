import { useState, useCallback } from "react";
import { listItemActions } from "@/lib/api";
import {
    useAddContentToListMutation,
    useCreateListMutation,
} from "@/lib/api/mutations";
import { ListItemCreate, ContentType, SourceApi, TVSeason } from "@/lib/types";
import { useToast } from "@/components/common/Toast";
import { generateRandomListName } from "@/lib/utils/randomListNames";

interface UseListOperationsParams {
    contentItem: {
        source_api: string;
        external_id: string;
        content_type: string;
    };
    tvShowSeasons?: TVSeason[];
    tvShowId?: string;
    refreshLists: () => Promise<void>;
}

interface UseListOperationsReturn {
    loadingListIds: Set<number>;
    creatingNewList: boolean;
    error: string | null;
    setError: (error: string | null) => void;
    handleCreateNewList: () => Promise<void>;
    handleToggleList: (
        listId: number,
        checked: boolean,
        addMode: "show" | "seasons",
        selectedSeasons: Set<number>,
        existingItemId?: number,
        existingSeasonsInList?: Set<number>
    ) => Promise<void>;
}

export function useListOperations({
    contentItem,
    tvShowSeasons,
    tvShowId,
    refreshLists,
}: UseListOperationsParams): UseListOperationsReturn {
    const [loadingListIds, setLoadingListIds] = useState<Set<number>>(
        new Set()
    );
    const [creatingNewList, setCreatingNewList] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { showToast } = useToast();
    const createListMutation = useCreateListMutation();

    // The mutation shows the error toast; `setError` keeps the modal-local state.
    const addToListMutation = useAddContentToListMutation({
        onError: (err) => {
            setError(err.message || "Failed to update list");
        },
    });

    const handleCreateNewList = useCallback(async () => {
        setCreatingNewList(true);
        setError(null);

        try {
            const listName = generateRandomListName();
            const newList = await createListMutation.mutateAsync({
                name: listName,
            });

            await addToListMutation.mutateAsync({
                listId: newList.id,
                payload: {
                    source_api: contentItem.source_api as SourceApi,
                    external_id: contentItem.external_id,
                    content_type: contentItem.content_type as ContentType,
                    context_status: "PENDING",
                } as ListItemCreate,
            });

            await refreshLists();
            showToast("List created and item added", "success");
        } catch (err) {
            console.error("Error creating new list:", err);
            const msg =
                err instanceof Error ? err.message : "Failed to create list";
            setError(msg);
            showToast(msg, "error");
        } finally {
            setCreatingNewList(false);
        }
    }, [contentItem, createListMutation, refreshLists, showToast, addToListMutation]);

    const addSeasonsToList = useCallback(
        async (
            listId: number,
            seasonNumbers: number[],
            existingSeasonsInList?: Set<number>
        ) => {
            const addedSeasons: number[] = [];
            const failedSeasons: Array<{
                seasonNumber: number;
                error: string;
            }> = [];

            const seasonsToAdd = existingSeasonsInList
                ? seasonNumbers.filter((s) => !existingSeasonsInList.has(s))
                : seasonNumbers;

            if (seasonsToAdd.length === 0) {
                showToast(
                    "All selected seasons are already in the list",
                    "info"
                );
                return;
            }

            for (let i = 0; i < seasonsToAdd.length; i++) {
                const seasonNumber = seasonsToAdd[i];
                const season = tvShowSeasons?.find(
                    (s) => s.season_number === seasonNumber
                );

                if (!season) continue;

                try {
                    await listItemActions.create(
                        listId,
                        {
                            source_api: contentItem.source_api as SourceApi,
                            external_id: `${tvShowId}:${seasonNumber}`,
                            content_type: ContentType.SEASON,
                            context_status: "PENDING",
                        } as ListItemCreate,
                        "id,context_status"
                    );

                    addedSeasons.push(seasonNumber);
                } catch (err) {
                    console.error(`Error adding season ${seasonNumber}:`, err);
                    const errorMessage =
                        err instanceof Error
                            ? err.message
                            : "Failed to add season";
                    failedSeasons.push({ seasonNumber, error: errorMessage });
                }
            }

            if (failedSeasons.length === 0) {
                showToast(
                    `Added ${addedSeasons.length} seasons to list`,
                    "success"
                );
            } else if (addedSeasons.length === 0) {
                throw new Error(
                    `Failed to add seasons: ${failedSeasons
                        .map((f) => `Season ${f.seasonNumber}`)
                        .join(", ")}`
                );
            } else {
                showToast(
                    `Added ${addedSeasons.length} seasons. ${failedSeasons.length} failed.`,
                    "warning"
                );
            }
        },
        [tvShowSeasons, tvShowId, contentItem, showToast]
    );

    const handleToggleList = useCallback(
        async (
            listId: number,
            checked: boolean,
            addMode: "show" | "seasons",
            selectedSeasons: Set<number>,
            existingItemId?: number,
            existingSeasonsInList?: Set<number>
        ) => {
            setLoadingListIds((prev) => {
                const next = new Set(prev);
                next.add(listId);
                return next;
            });
            setError(null);

            try {
                if (checked) {
                    // Add to list
                    if (
                        addMode === "seasons" &&
                        selectedSeasons.size > 0 &&
                        tvShowId
                    ) {
                        await addSeasonsToList(
                            listId,
                            Array.from(selectedSeasons),
                            existingSeasonsInList
                        );
                    } else {
                        await addToListMutation.mutateAsync({
                            listId,
                            payload: {
                                source_api: contentItem.source_api as SourceApi,
                                external_id: contentItem.external_id,
                                content_type:
                                    contentItem.content_type as ContentType,
                                context_status: "PENDING",
                            } as ListItemCreate,
                        });
                        showToast("Added to list", "success");
                    }
                } else {
                    // Remove from list
                    if (addMode === "seasons") {
                        showToast(
                            "Removing seasons is not supported in this view yet",
                            "info"
                        );
                        return;
                    }

                    if (existingItemId) {
                        await listItemActions.delete(listId, existingItemId);
                        showToast("Removed from list", "success");
                    } else {
                        console.warn("Cannot remove item: ID not found");
                    }
                }

                await refreshLists();
            } catch (err: unknown) {
                console.error("Error updating list:", err);

                const errorMessage =
                    (err as { message?: string }).message ||
                    "Failed to update list";

                if (
                    errorMessage.toLowerCase().includes("already") ||
                    errorMessage.toLowerCase().includes("duplicate")
                ) {
                    showToast("This item is already in the list", "info");
                    await refreshLists();
                } else {
                    setError(errorMessage);
                    showToast(errorMessage, "error");
                }
            } finally {
                setLoadingListIds((prev) => {
                    const next = new Set(prev);
                    next.delete(listId);
                    return next;
                });
            }
        },
        [
            contentItem,
            tvShowId,
            addSeasonsToList,
            refreshLists,
            showToast,
            addToListMutation,
        ]
    );

    return {
        loadingListIds,
        creatingNewList,
        error,
        setError,
        handleCreateNewList,
        handleToggleList,
    };
}
