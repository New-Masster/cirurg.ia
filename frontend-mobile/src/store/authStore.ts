import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API from '@/config/api';

const TOKEN_KEY = 'userToken';
const USER_KEY = 'userData';

export type AuthState = {
  token: string | null;
  user: {
    id: number;
    email: string;
    name: string;
    role?: string | null;
    avatar?: string | null;
  } | null;
  rememberMe: boolean; // se true, gravamos token/user em AsyncStorage
  isFirstLaunch: boolean;
  hasSeenOnboarding: boolean;
  avatarUri?: string | null;
  // setToken agora aceita um segundo parâmetro opcional `persist` (default: true)
  setToken: (token: string | null, persist?: boolean) => Promise<void>;
  // setUser aceita `persist` opcional; se omitido, usa o valor atual de rememberMe
  setUser: (user: AuthState['user'], persist?: boolean) => Promise<void>;
  setRememberMe: (remember: boolean) => void;
  setFirstLaunch: (isFirst: boolean) => void;
  setHasSeenOnboarding: (hasSeen: boolean) => void;
  setAvatarUri?: (uri: string | null) => void;
};

export const useAuthStore = create<AuthState>((set, get) => {
  // Inicial state antes de carregar AsyncStorage
  const initial = {
    token: null,
    user: null,
    rememberMe: false,
    isFirstLaunch: true,
    hasSeenOnboarding: false,
    avatarUri: null,
    setToken: async (token: string | null, persist = true) => {
      try {
        if (token) {
          if (persist) {
            await AsyncStorage.setItem(TOKEN_KEY, token);
          }
        } else {
          // token null => remove persisted token
          await AsyncStorage.removeItem(TOKEN_KEY);
        }
      } catch (e) {
        console.warn('Falha ao persistir token', e);
      }
      set({ token });
    },
    setUser: async (user: any, persist?: boolean) => {
      try {
        const shouldPersist = typeof persist === 'boolean' ? persist : get().rememberMe;
        if (user) {
          if (shouldPersist) {
            await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
          }
        } else {
          await AsyncStorage.removeItem(USER_KEY);
        }
      } catch (e) {
        console.warn('Falha ao persistir dados do usuário', e);
      }
      // keep avatarUri in sync
      try {
        let computedAvatarUri: string | null = null;
        if (user && user.avatar) {
          const raw = user.avatar as string;
          // If it's already a remote URL, use it as-is (with cache buster).
          if (raw.startsWith('http')) {
            const ts = Date.now();
            computedAvatarUri = raw.includes('?') ? `${raw}&ts=${ts}` : `${raw}?ts=${ts}`;
          } else if (raw.startsWith('/')) {
            // server returned a relative path like /static/avatars/...
            const abs = `${API}${raw}`;
            const ts = Date.now();
            computedAvatarUri = abs.includes('?') ? `${abs}&ts=${ts}` : `${abs}?ts=${ts}`;
          } else if (raw.startsWith('file') || raw.startsWith('content')) {
            // local file preview URI from the client (do not prefix API)
            computedAvatarUri = raw;
          } else {
            // unknown format - assume it's a relative path
            const abs = `${API}${raw}`;
            const ts = Date.now();
            computedAvatarUri = abs.includes('?') ? `${abs}&ts=${ts}` : `${abs}?ts=${ts}`;
          }
        }
        set({ user, avatarUri: computedAvatarUri });
      } catch (e) {
        // fallback: if something went wrong, try to keep whatever avatar value exists
        set({ user, avatarUri: user ? (user.avatar ?? null) : null });
      }
    },
    setRememberMe: (remember: boolean) => set({ rememberMe: remember }),
    setFirstLaunch: (isFirst: boolean) => set({ isFirstLaunch: isFirst }),
    setHasSeenOnboarding: (hasSeen: boolean) => set({ hasSeenOnboarding: hasSeen }),
    setAvatarUri: (uri: string | null) => set({ avatarUri: uri }),
  };

  // Async hydrate persisted values (if exist). If a token is found, we consider the user wanted "remember me" behavior.
  (async () => {
    try {
      const [tkn, usr] = await Promise.all([AsyncStorage.getItem(TOKEN_KEY), AsyncStorage.getItem(USER_KEY)]);
      if (tkn) {
        const parsedUser = usr ? JSON.parse(usr) : null;
        // mark rememberMe true because we read persisted token
        set({ token: tkn, user: parsedUser, rememberMe: true, avatarUri: parsedUser ? parsedUser.avatar ?? null : null });
      }
    } catch (e) {
      console.warn('Falha ao carregar auth do storage', e);
    }
  })();

  return initial;
});
