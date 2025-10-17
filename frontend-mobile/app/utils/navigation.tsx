import { useRouter } from 'expo-router';
import { NavigationProp } from '@react-navigation/native';

/**
 * Hook que unifica a navegação da aplicação.
 * Usa o expo-router quando disponível, com fallback para o objeto `navigation` do React Navigation.
 */
export function useAppNavigation(navigation?: NavigationProp<any>) {
  const router = useRouter();

  const navigateToHome = () => {
    try {
      // prefer router (file-based). cast controlado para evitar erro de tipos do TS.
      (router as any).replace('/Home');
    } catch (e) {
      // fallback para navigation (quando estiver usando React Navigation diretamente)
      if (navigation && typeof navigation.navigate === 'function') {
        (navigation as any).navigate('Home');
      } else {
        console.warn('Nenhum método de navegação disponível para navegar para Home');
      }
    }
  };

  return { navigateToHome };
}

export default useAppNavigation;
