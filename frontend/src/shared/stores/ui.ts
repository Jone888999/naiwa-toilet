import { create } from "zustand";

import { FAKE_LOCATIONS, type FakeLocation, type ThemeId } from "../data/catalog";
import { localStore, KEYS } from "../storage/localStore";

interface UIState {
  theme: ThemeId;
  largeMode: boolean;
  locationId: string;
  selectedToiletId: string | null;
  mapFilter: string;
  mapQuery: string;
  reviewFilter: string;
  urgency: number;
  setTheme: (theme: ThemeId) => void;
  setLargeMode: (enabled: boolean) => void;
  setLocation: (id: string) => void;
  selectToilet: (id: string | null) => void;
  setMapFilter: (filter: string) => void;
  setMapQuery: (query: string) => void;
  setReviewFilter: (filter: string) => void;
  setUrgency: (value: number) => void;
}

const storedTheme = localStore.get<ThemeId>(KEYS.theme, "butter");

export const useUIStore = create<UIState>((set) => ({
  theme: storedTheme,
  largeMode: localStore.get<boolean>(KEYS.largeMode, false),
  locationId: localStore.get<string>(KEYS.location, "main"),
  selectedToiletId: null,
  mapFilter: "全部",
  mapQuery: "",
  reviewFilter: "全部",
  urgency: 55,
  setTheme: (theme) => {
    localStore.set(KEYS.theme, theme);
    set({ theme });
  },
  setLargeMode: (enabled) => {
    localStore.set(KEYS.largeMode, enabled);
    set({ largeMode: enabled });
  },
  setLocation: (id) => {
    localStore.set(KEYS.location, id);
    set({ locationId: id });
  },
  selectToilet: (id) => set({ selectedToiletId: id }),
  setMapFilter: (mapFilter) => set({ mapFilter }),
  setMapQuery: (mapQuery) => set({ mapQuery }),
  setReviewFilter: (reviewFilter) => set({ reviewFilter }),
  setUrgency: (urgency) => set({ urgency }),
}));

export function currentLocation(state: UIState): FakeLocation {
  return FAKE_LOCATIONS.find((item) => item.id === state.locationId) ?? FAKE_LOCATIONS[0];
}

/** Selector hook: keeps components from destructuring the whole UI store. */
export function useCurrentLocation(): FakeLocation {
  return useUIStore((state) => FAKE_LOCATIONS.find((item) => item.id === state.locationId) ?? FAKE_LOCATIONS[0]);
}
