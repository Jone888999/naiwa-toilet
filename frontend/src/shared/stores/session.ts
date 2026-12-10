import { create } from "zustand";

import { ApiError, api } from "../api/client";
import type { Action, Profile, RegisterInput } from "../api/types";
import { localStore, KEYS } from "../storage/localStore";

export type SessionStatus = "booting" | "authenticated" | "unauthenticated" | "offline";

interface SessionState {
  status: SessionStatus;
  profile: Profile | null;
  /** True when the UI is painted from the localStorage snapshot. */
  stale: boolean;
  /** True when the backend could not be reached but a cached profile exists. */
  offline: boolean;
  error: string | null;
  bootstrap: () => Promise<void>;
  applyProfile: (profile: Profile) => void;
  login: (account: string, password: string) => Promise<string>;
  register: (input: RegisterInput) => Promise<string>;
  guest: () => Promise<string>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  applyAction: (action: Action) => void;
}

function persist(profile: Profile): void {
  localStore.set(KEYS.cachedProfile, profile);
}

export const useSessionStore = create<SessionState>((set, get) => ({
  status: "booting",
  profile: null,
  stale: false,
  offline: false,
  error: null,

  bootstrap: async () => {
    const cached = localStore.get<Profile | null>(KEYS.cachedProfile, null);
    if (cached) {
      set({ profile: cached, status: "authenticated", stale: true });
    }
    try {
      const response = await api.session();
      if (response.authenticated && response.profile) {
        persist(response.profile);
        set({
          profile: response.profile,
          status: "authenticated",
          stale: false,
          offline: false,
          error: null,
        });
        return;
      }
      localStore.remove(KEYS.cachedProfile);
      set({ profile: null, status: "unauthenticated", stale: false, offline: false, error: null });
    } catch (error) {
      if (error instanceof ApiError && error.status === 0) {
        if (cached) {
          set({ offline: true, error: error.message });
        } else {
          set({ status: "offline", offline: true, error: error.message });
        }
        return;
      }
      localStore.remove(KEYS.cachedProfile);
      set({ profile: null, status: "unauthenticated", stale: false, offline: false, error: null });
    }
  },

  applyProfile: (profile) => {
    persist(profile);
    set({ profile, status: "authenticated", stale: false, error: null });
  },

  login: async (account, password) => {
    const response = await api.login(account, password);
    if (response.profile) get().applyProfile(response.profile);
    localStore.set(KEYS.lastAccount, account);
    return response.message ?? "欢迎回来";
  },

  register: async (input) => {
    const response = await api.register(input);
    if (response.profile) get().applyProfile(response.profile);
    localStore.set(KEYS.lastAccount, input.account);
    return response.message ?? "注册成功";
  },

  guest: async () => {
    const response = await api.guest();
    if (response.profile) get().applyProfile(response.profile);
    return response.message ?? "游客通道已开启";
  },

  logout: async () => {
    try {
      await api.logout();
    } catch {
      // The local session is cleared even when the backend is unreachable.
    }
    localStore.remove(KEYS.cachedProfile);
    set({ profile: null, status: "unauthenticated", stale: false, offline: false, error: null });
  },

  refresh: async () => {
    try {
      const response = await api.me();
      get().applyProfile(response.profile);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        localStore.remove(KEYS.cachedProfile);
        set({ profile: null, status: "unauthenticated" });
      }
      throw error;
    }
  },

  applyAction: (action) => {
    if (action.profile) get().applyProfile(action.profile);
  },
}));

export function sessionIsAuthenticated(): boolean {
  return useSessionStore.getState().status === "authenticated";
}
