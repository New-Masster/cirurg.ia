import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuthStore } from '@/store/authStore';

import SplashScreen from './screens/SplashScreen';
import Onboarding1Screen from './screens/Onboarding1Screen';
import Onboarding2Screen from './screens/Onboarding2Screen';
import Onboarding3Screen from './screens/Onboarding3Screen';
import LoginScreen from './screens/LoginScreen';
import CadastroScreen from './screens/CadastroScreen';
import RecuperarSenhaScreen from './screens/RecuperarSenhaScreen';
import EmailEnviadoScreen from './screens/EmailEnviadoScreen';
import HomeScreen from './screens/HomeScreen';
import InstrumentoScreen from './screens/InstrumentoScreen';
import AlterarSenhaScreen from './screens/AlterarSenhaScreen';
import RedefinirSenhaScreen from './screens/RedefinirSenhaScreen';
import RedefinirSenhaScreen2 from './screens/RedefinirSenhaScreen2';
import CameraSearchScreen from './screens/CameraSearchScreen';
import ConfigScreen from './screens/ConfigScreen';
import NotificationsScreen from './screens/NotificationsScreen';
import QuizScreen from './screens/QuizScreen';

// Tipagem de todas as rotas da nossa aplicação
type RootStackParamList = {
  Splash: undefined;
  Onboarding1: undefined;
  Onboarding2: undefined;
  Onboarding3: undefined;
  Login: undefined;
  Cadastro: undefined;
  RecuperarSenha: undefined;
  EmailEnviado: { email: string };
  Home: undefined;
  Instrumento: undefined;
  Config: undefined;
  Notifications: undefined;
  AlterarSenha: undefined;
  RedefinirSenha: { email?: string; codigo?: string } | undefined;
  RedefinirSenha2: undefined;
  CameraSearch: undefined;
  Quiz: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();


export default function AppLayout() {
  const token = useAuthStore((state) => state.token);
  const isFirstLaunch = useAuthStore((state) => state.isFirstLaunch);
  const hasSeenOnboarding = useAuthStore((state) => state.hasSeenOnboarding);

  // Se é o primeiro lançamento, mostra apenas a Splash
  if (isFirstLaunch) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Splash" component={SplashScreen} />
      </Stack.Navigator>
    );
  }

  // Após o splash, verifica se já viu o onboarding
  if (!hasSeenOnboarding) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Onboarding1" component={Onboarding1Screen} />
        <Stack.Screen name="Onboarding2" component={Onboarding2Screen} />
        <Stack.Screen name="Onboarding3" component={Onboarding3Screen} />
      </Stack.Navigator>
    );
  }

  // Após onboarding, mostra o fluxo normal
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {token ? (
        <Stack.Group>
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Instrumento" component={InstrumentoScreen} />
          <Stack.Screen name="Quiz" component={QuizScreen} />
          <Stack.Screen name="Config" component={ConfigScreen} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
          <Stack.Screen name="AlterarSenha" component={AlterarSenhaScreen} />
          <Stack.Screen name="RedefinirSenha2" component={RedefinirSenhaScreen2} />
          <Stack.Screen name="CameraSearch" component={CameraSearchScreen} />
        </Stack.Group>
      ) : (
        <Stack.Group>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Cadastro" component={CadastroScreen} />
          <Stack.Screen name="RecuperarSenha" component={RecuperarSenhaScreen} />
          <Stack.Screen name="EmailEnviado" component={EmailEnviadoScreen} />
          <Stack.Screen name="RedefinirSenha" component={RedefinirSenhaScreen} />
        </Stack.Group>
      )}
    </Stack.Navigator>
  );
}