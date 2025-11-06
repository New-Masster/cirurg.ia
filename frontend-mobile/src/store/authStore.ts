import { create } from 'zustand';

export type AuthState = {
  token: string | null;
  isFirstLaunch: boolean;
  hasSeenOnboarding: boolean;
  avatarUri?: string | null;
  setToken: (token: string | null) => void;
  setFirstLaunch: (isFirst: boolean) => void;
  setHasSeenOnboarding: (hasSeen: boolean) => void;
  setAvatarUri?: (uri: string | null) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  isFirstLaunch: true,
  hasSeenOnboarding: false,
  avatarUri: null,
  setToken: (token) => set({ token }),
  setFirstLaunch: (isFirst) => set({ isFirstLaunch: isFirst }),
  setHasSeenOnboarding: (hasSeen) => set({ hasSeenOnboarding: hasSeen }),
  setAvatarUri: (uri: string | null) => set({ avatarUri: uri }),
}));
