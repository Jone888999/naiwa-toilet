import { useCallback, useRef, useState } from "react";

import type { Action, Profile } from "../api/types";
import { ApiError } from "../api/client";
import { useSessionStore } from "../stores/session";
import { useModalStore } from "../stores/modal";
import { toast } from "../stores/toast";
import { localStore, KEYS } from "../storage/localStore";

export function useProfile(): Profile | null {
  return useSessionStore((state) => state.profile);
}

/** Hook for buttons that perform one API call at a time. */
export function useTask() {
  const [pending, setPending] = useState<string | null>(null);
  const inFlight = useRef(false);

  const run = useCallback(async (key: string, task: () => Promise<void>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(key);
    try {
      await task();
    } catch (error) {
      handleApiError(error);
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }, []);

  return { pending, busy: pending !== null, run };
}

export function applyAction(action: Action, options: { close?: boolean; toast?: boolean } = {}): void {
  const session = useSessionStore.getState();
  if (action.profile) session.applyProfile(action.profile);
  if (options.close) useModalStore.getState().close();
  if (action.levelUp) {
    const level = action.levelUp;
    window.setTimeout(() => useModalStore.getState().open("levelUp", { level }), 420);
  }
  if (options.toast !== false && action.message) {
    toast(action.message, action.levelUp ? "✨" : "💩");
  }
}

export function handleApiError(error: unknown): void {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      localStore.remove(KEYS.cachedProfile);
      useSessionStore.setState({
        profile: null,
        status: "unauthenticated",
        stale: false,
        error: null,
      });
      toast("登录过期了，再进一次吧。", "🔐", 2600);
      return;
    }
    if (error.status === 0) {
      useSessionStore.setState({ offline: true, error: error.message });
    }
    toast(error.message, "⚠️", 3000);
    return;
  }
  const message = error instanceof Error ? error.message : "奶蛙滑倒了，请稍后再试";
  toast(message, "⚠️", 3000);
}
