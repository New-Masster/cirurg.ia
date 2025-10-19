import { create } from 'zustand';

export type AuthState = {
  token: string | null;
  isFirstLaunch: boolean;
  hasSeenOnboarding: boolean;
  setToken: (token: string | null) => void;
  setFirstLaunch: (isFirst: boolean) => void;
  setHasSeenOnboarding: (hasSeen: boolean) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  isFirstLaunch: true,
  hasSeenOnboarding: false,
  setToken: (token) => set({ token }),
  setFirstLaunch: (isFirst) => set({ isFirstLaunch: isFirst }),
  setHasSeenOnboarding: (hasSeen) => set({ hasSeenOnboarding: hasSeen }),
}));
