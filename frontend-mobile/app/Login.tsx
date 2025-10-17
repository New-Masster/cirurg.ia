import React from 'react';
import { useRouter } from 'expo-router';
import LoginScreen from './screens/LoginScreen';

export default function LoginRoute() {
  const router = useRouter();

  // Criamos um objeto `navigation` mínimo que o LoginScreen espera.
  // `navigate` aqui mapeia para router.push para funcionar com expo-router.
  const navigation = {
    navigate: (routeName: string, params?: Record<string, any>) => {
      // Converte nomes de rota simples para paths usados no app
      // Ex: 'Home' -> '/Home'
      const path = routeName.startsWith('/') ? routeName : `/${routeName}`;
      if (params) {
        // Se houver params, empacotamos em qualquer e deixamos o runtime cuidar
        router.push({ pathname: path, params } as any);
      } else {
        router.push(path as any);
      }
    },
    goBack: () => router.back(),
  } as any;

  const route = { params: {} } as any;

  return <LoginScreen navigation={navigation} route={route} />;
}
