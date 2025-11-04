import { useRouter } from 'expo-router';
import type { NavigationProp } from '@react-navigation/native';
import type { AppRoutePath } from '../../src/types/routes';

/**
 * Hook que unifica a navegação da aplicação.
 * Usa o expo-router quando disponível, com fallback para o objeto `navigation` do React Navigation.
 */
export function useAppNavigation(navigation?: NavigationProp<any>) {
  const router = useRouter();

  const navigateToHome = () => {
    try {
      // prefer router (file-based). substitui para raiz '/' para que o layout
      // principal (AppLayout) reavalie o estado (token) e mostre a tela Home.
      (router as any).replace('/' as AppRoutePath);
    } catch (e) {
      // fallback para navigation (quando estiver usando React Navigation diretamente)
      if (navigation && typeof navigation.navigate === 'function') {
        (navigation as any).navigate('/Home');
      } else {
        console.warn('Nenhum método de navegação disponível para navegar para Home');
      }
    }
  };

  return { navigateToHome };
}

export default useAppNavigation;
