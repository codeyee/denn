import { useState, useCallback } from "react";

interface UseModalPhasesParams {
  isMultiSeasonShow: boolean;
}

interface UseModalPhasesReturn {
  modalPhase: 'selection' | 'lists';
  addMode: 'show' | 'seasons';
  setAddMode: (mode: 'show' | 'seasons') => void;
  handleContinueToLists: (setError: (error: string | null) => void) => void;
  handleBackToSelection: (setError: (error: string | null) => void) => void;
  resetPhases: () => void;
}

export function useModalPhases({
  isMultiSeasonShow
}: UseModalPhasesParams): UseModalPhasesReturn {
  const [modalPhase, setModalPhase] = useState<'selection' | 'lists'>(
    isMultiSeasonShow ? 'selection' : 'lists'
  );
  const [addMode, setAddMode] = useState<'show' | 'seasons'>('show');

  const handleContinueToLists = useCallback((setError: (error: string | null) => void) => {
    setError(null);
    setModalPhase('lists');
  }, []);

  const handleBackToSelection = useCallback((setError: (error: string | null) => void) => {
    setError(null);
    setModalPhase('selection');
  }, []);

  const resetPhases = useCallback(() => {
    setModalPhase(isMultiSeasonShow ? 'selection' : 'lists');
    setAddMode('show');
  }, [isMultiSeasonShow]);

  return {
    modalPhase,
    addMode,
    setAddMode,
    handleContinueToLists,
    handleBackToSelection,
    resetPhases
  };
}
