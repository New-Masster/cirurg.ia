import { create } from 'zustand';

type AuthState = {
  token: string | null;
  isFirstLaunch: boolean;
  setToken: (token: string | null) => void;
  setFirstLaunch: (isFirst: boolean) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  isFirstLaunch: true,
  setToken: (token) => set({ token }),
  setFirstLaunch: (isFirst) => set({ isFirstLaunch: isFirst }),
}));