import { create } from "zustand";

interface ReorderState {
  isReorderMode: boolean;
}

interface ReorderActions {
  enterReorderMode: () => void;
  exitReorderMode: () => void;
}

export type UIStore = ReorderState & ReorderActions;

export const useUIStore = create<UIStore>()((set) => ({
  isReorderMode: false,

  enterReorderMode: () => {
    set({ isReorderMode: true });
  },

  exitReorderMode: () => {
    set({ isReorderMode: false });
  },
}));
