import type { ReactNode } from "react";
import { create } from "zustand";

export interface LevelUpData {
  level: number;
  title: string;
  icon: string;
  desc: string;
  perk: string;
}

/** Modal payloads are serialisable; the host maps a kind to a component. */
export interface ModalPropsMap {
  settings: Record<string, never>;
  editProfile: Record<string, never>;
  personalInfo: Record<string, never>;
  avatarGallery: Record<string, never>;
  history: Record<string, never>;
  favorites: Record<string, never>;
  following: Record<string, never>;
  myFrogs: Record<string, never>;
  locationPicker: Record<string, never>;
  levels: Record<string, never>;
  levelUp: { level: LevelUpData };
  badgeDetail: { badgeId: string };
  statDetail: { stat: "checkins" | "likes" | "reviews" };
  avatarDetail: { avatarId: string };
  zodiacDetail: { zodiacId: string };
  checkin: { toiletId?: string };
  petShop: Record<string, never>;
  renamePet: Record<string, never>;
  compose: Record<string, never>;
  postComment: { postId: string };
  notifications: Record<string, never>;
  reviewDetail: { reviewId: string };
  invite: Record<string, never>;
  paperSos: Record<string, never>;
  service: { index: number };
  about: Record<string, never>;
  apiInfo: Record<string, never>;
  routePreview: { toiletId: string };
  nav: { toiletId: string };
  welcome: Record<string, never>;
  petStage: { stage: number };
}

export type ModalKind = keyof ModalPropsMap;

type ModalState = {
  [K in ModalKind]: { kind: K; props: ModalPropsMap[K] };
}[ModalKind] | null;

interface ModalStore {
  modal: ModalState;
  open: <K extends ModalKind>(kind: K, props?: ModalPropsMap[K]) => void;
  close: () => void;
}

export const useModalStore = create<ModalStore>((set) => ({
  modal: null,
  open: (kind, props) => set({ modal: { kind, props: (props ?? {}) } as ModalState }),
  close: () => set({ modal: null }),
}));

export function openModal<K extends ModalKind>(kind: K, props?: ModalPropsMap[K]): void {
  useModalStore.getState().open(kind, props);
}

export function closeModal(): void {
  useModalStore.getState().close();
}

export type ModalContent = (props: never) => ReactNode;
