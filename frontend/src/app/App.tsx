import { useEffect } from "react";

import { useSessionStore } from "../shared/stores/session";
import { useUIStore } from "../shared/stores/ui";
import { PhoneShell, BootScreen, OfflinePanel } from "./layout/PhoneShell";
import { LoginPage } from "../features/auth/LoginPage";
import { AppRoutes } from "./AppRoutes";
import { ModalHost } from "../features/modals/ModalHost";
import { ToastHost, Sprite } from "../shared/ui/primitives";

export function App() {
  const status = useSessionStore((state) => state.status);
  const profile = useSessionStore((state) => state.profile);
  const offline = useSessionStore((state) => state.offline);
  const error = useSessionStore((state) => state.error);
  const bootstrap = useSessionStore((state) => state.bootstrap);

  const theme = useUIStore((state) => state.theme);
  const largeMode = useUIStore((state) => state.largeMode);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    document.body.classList.toggle("ui-large", largeMode);
    return () => document.body.classList.remove("ui-large");
  }, [largeMode]);

  // Match the native-app feel of the original build: no text selection,
  // image dragging or long-press menus outside of inputs.
  useEffect(() => {
    const onContextMenu = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest("input, textarea, .selectable")) event.preventDefault();
    };
    const onDragStart = (event: DragEvent) => {
      if ((event.target as HTMLElement | null)?.closest("img")) event.preventDefault();
    };
    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("dragstart", onDragStart);
    return () => {
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("dragstart", onDragStart);
    };
  }, []);

  const showOffline = !profile && (status === "offline" || offline);

  return (
    <PhoneShell>
      <Sprite />
      {profile ? (
        <AppRoutes />
      ) : showOffline ? (
        <OfflinePanel
          message={error ?? ""}
          retry={() => {
            useSessionStore.setState({ status: "booting", offline: false, error: null });
            void bootstrap();
          }}
        />
      ) : status === "booting" ? (
        <BootScreen />
      ) : (
        <LoginPage />
      )}
      <ModalHost />
      <ToastHost />
    </PhoneShell>
  );
}
