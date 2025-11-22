import React from 'react';
import { LogBox, Platform } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuthStore } from '@/store/authStore';

import SplashScreen from './screens/SplashScreen';
import Onboarding1Screen from './screens/OnboardingStep1Screen';
import Onboarding2Screen from './screens/OnboardingStep2Screen';
import Onboarding3Screen from './screens/OnboardingStep3Screen';
import LoginScreen from './screens/LoginScreen';
import CadastroScreen from './screens/SignupScreen';
import RecuperarSenhaScreen from './screens/RecoverPasswordScreen';
import EmailEnviadoScreen from './screens/EmailSentScreen';
import HomeScreen from './screens/HomeScreen';
import InstrumentsScreen from './screens/InstrumentsScreen';
import InstrumentDetailScreen from './screens/InstrumentDetailScreen';
import InstrumentNotFoundScreen from './screens/InstrumentNotFoundScreen';
import AlterarSenhaScreen from './screens/ChangePasswordScreen';
import RedefinirSenhaScreen from './screens/ResetPasswordScreen';
import RedefinirSenhaScreen2 from './screens/ResetPasswordStep2Screen';
import CameraSearchScreen from './screens/CameraSearchScreen';
import ConfigScreen from './screens/SettingsScreen';
import NotificationsScreen from './screens/NotificationsScreen';
import QuizScreen from './screens/QuizScreen';
import QuizStartScreen from './screens/QuizStartScreen';
import QuizQuestionScreen from './screens/QuizQuestionScreen';
import QuizResultScreen from './screens/QuizResultScreen';
import QuizReportProblemScreen from './screens/QuizReportProblemScreen';
import QuizReportSentScreen from './screens/QuizReportSentScreen';
import TrialResultScreen from './screens/TrialResultScreen';
import TracksScreen from './screens/TracksScreen';
import TrackDetailScreen from './screens/TrackDetailScreen';
import EditProfileScreen from './screens/EditProfileScreen';
import DeactivateAccountScreen from './screens/DeactivateAccountScreen';
import HistoryScreen from './screens/HistoryScreen';
import ToastProvider from './components/ToastProvider';

// Tipagem de todas as rotas da nossa aplicação
type RootStackParamList = {
  Splash: undefined;
  OnboardingStep1: undefined;
  OnboardingStep2: undefined;
  OnboardingStep3: undefined;
  Login: undefined;
  Signup: undefined;
  RecoverPassword: undefined;
  EmailSent: { email: string };
  Home: undefined;
  Instruments: undefined;
  InstrumentNotFound: undefined;
  Settings: undefined;
  Notifications: undefined;
  ChangePassword: undefined;
  ResetPassword: { email?: string; codigo?: string } | undefined;
  ResetPasswordStep2: undefined;
  DeactivateAccount: undefined;
  History: undefined;
  CameraSearch: undefined;
  EditProfile: undefined;
  Quiz: undefined;
  QuizStart: undefined;
  QuizQuestion: undefined;
  QuizResult: undefined;
  TrialResult: undefined;
  Tracks: undefined;
  TrackDetail: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

export default function AppLayout() {
  // Suppress deprecation warning for SafeAreaView coming from dependencies
  // We use `react-native-safe-area-context` throughout the app.
  LogBox.ignoreLogs([
    "SafeAreaView has been deprecated and will be removed in a future release. Please use 'react-native-safe-area-context' instead.",
  ]);
  const token = useAuthStore((state) => state.token);
  const isFirstLaunch = useAuthStore((state) => state.isFirstLaunch);
  const hasSeenOnboarding = useAuthStore((state) => state.hasSeenOnboarding);

  // Se é o primeiro lançamento, mostra apenas a Splash
  if (isFirstLaunch) {
    return (
      <ToastProvider>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Splash" component={SplashScreen} />
        </Stack.Navigator>
      </ToastProvider>
    );
  }

  // Após o splash, verifica se já viu o onboarding
  if (!hasSeenOnboarding) {
    return (
      <ToastProvider>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="OnboardingStep1" component={Onboarding1Screen} />
          <Stack.Screen name="OnboardingStep2" component={Onboarding2Screen} />
          <Stack.Screen name="OnboardingStep3" component={Onboarding3Screen} />
          <Stack.Screen name="Login" component={LoginScreen} />
        </Stack.Navigator>
      </ToastProvider>
    );
  }

  // Após onboarding, mostra o fluxo normal
  return (
    <ToastProvider>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {token ? (
          <Stack.Group>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Instruments" component={InstrumentsScreen} />
            <Stack.Screen name="Quiz" component={QuizScreen} />
            <Stack.Screen name="QuizStart" component={QuizStartScreen} />
            <Stack.Screen name="QuizQuestion" component={QuizQuestionScreen} />
            <Stack.Screen name="QuizResult" component={QuizResultScreen} />
            <Stack.Screen name="TrialResult" component={TrialResultScreen} />
            <Stack.Screen name="QuizReportProblem" component={QuizReportProblemScreen} />
            <Stack.Screen name="QuizReportSent" component={QuizReportSentScreen} />
            <Stack.Screen name="Tracks" component={TracksScreen} />
            <Stack.Screen name="TrackDetail" component={TrackDetailScreen} />
            <Stack.Screen name="EditProfile" component={EditProfileScreen} />
            <Stack.Screen name="DeactivateAccount" component={DeactivateAccountScreen} />
            <Stack.Screen name="History" component={HistoryScreen} />
            <Stack.Screen name="Settings" component={ConfigScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen name="ChangePassword" component={AlterarSenhaScreen} />
            <Stack.Screen name="ResetPasswordStep2" component={RedefinirSenhaScreen2} />
            <Stack.Screen name="CameraSearch" component={CameraSearchScreen} />
            <Stack.Screen name="InstrumentDetail" component={InstrumentDetailScreen} />
            <Stack.Screen name="InstrumentNotFound" component={InstrumentNotFoundScreen} />
          </Stack.Group>
        ) : (
          <Stack.Group>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={CadastroScreen} />
            <Stack.Screen name="RecoverPassword" component={RecuperarSenhaScreen} />
            <Stack.Screen name="EmailSent" component={EmailEnviadoScreen} />
            <Stack.Screen name="ResetPassword" component={RedefinirSenhaScreen} />
          </Stack.Group>
        )}
      </Stack.Navigator>
    </ToastProvider>
  );
}