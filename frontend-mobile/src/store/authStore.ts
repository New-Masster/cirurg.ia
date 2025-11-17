import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'userToken';

export type AuthState = {
  token: string | null;
  isFirstLaunch: boolean;
  hasSeenOnboarding: boolean;
  avatarUri?: string | null;
  // agora retorna Promise<void> porque persistimos em AsyncStorage
  setToken: (token: string | null) => Promise<void>;
  setFirstLaunch: (isFirst: boolean) => void;
  setHasSeenOnboarding: (hasSeen: boolean) => void;
  setAvatarUri?: (uri: string | null) => void;
};

export const useAuthStore = create<AuthState>((set) => {
  // Carrega o token do armazenamento local assim que o store é criado
  return {
    token: null,
    isFirstLaunch: true,
    hasSeenOnboarding: false,
    avatarUri: null,
    setToken: async (token) => {
      try {
        if (token) {
          await AsyncStorage.setItem(TOKEN_KEY, token);
        } else {
          await AsyncStorage.removeItem(TOKEN_KEY);
        }
      } catch (e) {
        console.warn('Falha ao persistir token', e);
      }
      set({ token });
    },
    setFirstLaunch: (isFirst) => set({ isFirstLaunch: isFirst }),
    setHasSeenOnboarding: (hasSeen) => set({ hasSeenOnboarding: hasSeen }),
    setAvatarUri: (uri: string | null) => set({ avatarUri: uri }),
  };
});
