import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuthStore } from './store/authStore';

import SplashScreen from './screens/SplashScreen';
import LoginScreen from './screens/LoginScreen';
import CadastroScreen from './screens/CadastroScreen';
import EsqueciSenhaScreen from './screens/EsqueciSenhaScreen';
import MainPage from './screens/MainPage';
import AlterarSenhaScreen from './screens/AlterarSenhaScreen';
import RedefinirSenhaScreen from './screens/RedefinirSenhaScreen';

// Tipagem de todas as rotas da nossa aplicação
type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  Cadastro: undefined;
  EsqueciSenha: undefined;
  MainPage: undefined;
  AlterarSenha: undefined;
  RedefinirSenha: { email?: string; codigo?: string } | undefined;
};

const Stack = createStackNavigator<RootStackParamList>();


export default function AppLayout() {
  const token = useAuthStore((state) => state.token);
  const isFirstLaunch = useAuthStore((state) => state.isFirstLaunch);

  // Se é o primeiro lançamento, mostra apenas a Splash
  if (isFirstLaunch) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Splash" component={SplashScreen} />
      </Stack.Navigator>
    );
  }

  // Após o splash, mostra o fluxo normal
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {token ? (
        <Stack.Group>
          <Stack.Screen name="MainPage" component={MainPage} />
          <Stack.Screen name="AlterarSenha" component={AlterarSenhaScreen} />
        </Stack.Group>
      ) : (
        <Stack.Group>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Cadastro" component={CadastroScreen} />
          <Stack.Screen name="EsqueciSenha" component={EsqueciSenhaScreen} />
          <Stack.Screen name="RedefinirSenha" component={RedefinirSenhaScreen} />
        </Stack.Group>
      )}
    </Stack.Navigator>
  );
}