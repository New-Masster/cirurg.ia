import React from 'react';
import { useRouter } from 'expo-router';
import type { AppRoutePath } from '../src/types/routes';
import LoginScreen from './screens/LoginScreen';

export default function LoginRoute() {
  const router = useRouter();

  // Criamos um objeto `navigation` mínimo que o LoginScreen espera.
  // `navigate` aqui mapeia para router.push para funcionar com expo-router.
  const navigation = {
    navigate: (routeName: AppRoutePath, params?: Record<string, any>) => {
      // Quando chamada com rota tipada, empacotamos para o router
      if (params) {
        router.push({ pathname: routeName, params } as any);
      } else {
        router.push(routeName as any);
      }
    },
    goBack: () => router.back(),
  };

  const route = { params: {} };

  return <LoginScreen navigation={navigation} route={route} />;
}
