import { useState, useCallback } from "react";

interface UseContentModalsReturn {
  isRatingModalOpen: boolean;
  isAddToListModalOpen: boolean;
  openRatingModal: () => void;
  setIsRatingModalOpen: (open: boolean) => void;
  openAddToListModal: () => void;
  setIsAddToListModalOpen: (open: boolean) => void;
}

export function useContentModals(): UseContentModalsReturn {
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [isAddToListModalOpen, setIsAddToListModalOpen] = useState(false);

  const openRatingModal = useCallback(() => {
    setIsRatingModalOpen(true);
  }, []);

  const openAddToListModal = useCallback(() => {
    setIsAddToListModalOpen(true);
  }, []);

  return {
    isRatingModalOpen,
    isAddToListModalOpen,
    openRatingModal,
    setIsRatingModalOpen,
    openAddToListModal,
    setIsAddToListModalOpen
  };
}
