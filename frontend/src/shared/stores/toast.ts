import { create } from "zustand";

export interface ToastItem {
  id: number;
  message: string;
  emoji: string;
}

interface ToastState {
  items: ToastItem[];
  push: (message: string, emoji?: string, duration?: number) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;
let hideTimer: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set) => ({
  items: [],
  push: (message, emoji = "💩", duration = 2400) => {
    const id = nextId++;
    if (hideTimer) clearTimeout(hideTimer);
    set({ items: [{ id, message, emoji }] });
    hideTimer = setTimeout(() => {
      set({ items: [] });
      hideTimer = null;
    }, duration);
  },
  dismiss: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
}));

/** Imperative helper usable from event handlers and non-React modules. */
export function toast(message: string, emoji = "💩", duration = 2400): void {
  useToastStore.getState().push(message, emoji, duration);
}
