import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  StatusBar as RNStatusBar,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuthStore, AuthState } from '@/store/authStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Importar as imagens necessárias
const logo = require('../../assets/images/Logo.png');
const blobBlob07 = require('../../assets/images/Blob 07.png'); // Usando o mesmo blob
const mulherQuiz = require('../../assets/images/Mulher + Quiz.png'); // Imagem específica do Onboarding 3

const { width, height } = Dimensions.get('window');

type RootStackParamList = {
  Login: undefined;
  OnboardingStep3: undefined;
};

type OnboardingStep3ScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'OnboardingStep3'
>;

const OnboardingStep3Screen: React.FC = () => {
  const navigation = useNavigation() as OnboardingStep3ScreenNavigationProp;
  const isFocused = useIsFocused();
  const setHasSeenOnboarding = useAuthStore((state: AuthState) => state.setHasSeenOnboarding);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    // Auto-navegar após 4 segundos para a tela de Login e então completar onboarding
    const timer = setTimeout(() => {
      if (!isFocused) return;

      // Primeiro tenta navegar para Login (mantendo animação de pilha), depois marca onboarding como visto
      try {
        // Se a rota Login existir neste navigator, navegar usando React Navigation
        const state = (navigation as any).getState?.();
        const hasLoginRoute = state?.routes?.some((r: any) => r.name === 'Login');

        if (hasLoginRoute) {
          navigation.navigate('Login');
          // marca depois de um pequeno atraso para evitar que o root re-render interrompa a animação
          setTimeout(() => setHasSeenOnboarding(true), 120);
        } else {
          // fallback para expo-router: push e depois marca
          (router as any).push('/Login');
          setTimeout(() => setHasSeenOnboarding(true), 120);
        }
      } catch (e) {
        try {
          (router as any).push('/Login');
          setTimeout(() => setHasSeenOnboarding(true), 120);
        } catch (e2) {
          // fallback silencioso: apenas marca o onboarding visto
          setHasSeenOnboarding(true);
        }
      }
    }, 4000);

    return () => clearTimeout(timer);
  }, [navigation, router, isFocused, setHasSeenOnboarding]);

  return (
    <View style={styles.container}>
      <RNStatusBar barStyle="dark-content" backgroundColor="#B3DFFF" translucent={false} />
      
      {/* Gradiente de fundo */}
      <LinearGradient
        colors={['#B3DFFF', '#FFFFFF']}
        style={styles.backgroundGradient}
      />

      {/* iPhone Status Bar */}
      <View style={styles.iphone}>
        <View style={styles.statusBarIphone} />
      </View>

      {/* Logo principal no topo */}
      <Image 
        source={logo} 
        style={styles.topLogo} 
        resizeMode="contain"
      />

      {/* Blob/Blob 07 (ou Blob 8) */}
      <Image 
        source={blobBlob07} 
        style={styles.blobBlob07} 
        resizeMode="contain"
      />

      {/* Imagem Mulher + Quiz por cima do Blob */}
      <Image 
        source={mulherQuiz} 
        style={styles.mulherQuiz} 
        resizeMode="contain"
      />

      {/* Frame com textos conforme script Figma */}
      <View style={styles.frame1171275715}>
        <Text style={styles.welcomeTitle}>Teste seu conhecimento com     nossos quizzers</Text>
        <Text style={styles.welcomeDescription}>
          Nosso objetivo é facilitar seu aprendizado e aprimorar sua rotina profissional de forma prática, rápida e confiável.
        </Text>
      </View>

      <TouchableOpacity style={[styles.skipButton, { bottom: insets.bottom + 18 }]} onPress={() => { setHasSeenOnboarding(true); }}>
        <Text style={styles.skipButtonText}>Skip</Text>
        <Text style={styles.skipChevron}>›</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#B3DFFF',
    width: width,
    height: height,
    position: 'relative',
  },
  backgroundGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  // iPhone Status Bar
  iphone: {
    width: width,
    height: height * 0.057, // 5.7% da altura
  },
  statusBarIphone: {
    width: 0,
    height: 0,
  },
  // Logo principal no topo (igual aos outros onboardings)
  topLogo: {
    position: 'absolute',
    top: height * 0.112, // 11.2% da altura
    width: Math.min(306, width * 0.76), // 76% da largura ou 306px, o que for menor
    height: Math.min(204, height * 0.23), // 23% da altura ou 204px, o que for menor
    left: (width - Math.min(306, width * 0.76)) / 2, // Centraliza horizontalmente
    zIndex: 3,
  },
  // Blob/Blob 07 - elemento decorativo de fundo
  blobBlob07: {
    position: 'absolute',
    top: height * 0.297, // 29.7% da altura
    left: (width - Math.min(344, width * 0.856)) / 2, // Centraliza horizontalmente
    width: Math.min(344, width * 0.856), // 85.6% da largura ou 344px, o que for menor
    height: Math.min(308, height * 0.352), // 35.2% da altura ou 308px, o que for menor
    zIndex: 1,
  },
  // Imagem Mulher + Quiz por cima do Blob (306x249px conforme Figma)
  mulherQuiz: {
    position: 'absolute',
    top: height * 0.297, // 29.7% da altura
    left: (width - Math.min(306, width * 0.76)) / 2, // Centraliza horizontalmente
    width: Math.min(306, width * 0.76), // 76% da largura ou 306px, o que for menor
    height: Math.min(287, height * 0.328), // 32.8% da altura ou 287px, o que for menor
    zIndex: 2,
  },
  // Frame com textos conforme script (344x183px)
  frame1171275715: {
    width: Math.min(344, width * 0.856), // 85.6% da largura ou 344px, o que for menor
    height: Math.min(183, height * 0.209), // 20.9% da altura ou 183px, o que for menor
    position: 'absolute',
    top: height * 0.663, // 66.3% da altura
    left: (width - Math.min(344, width * 0.856)) / 2, // Centraliza horizontalmente
    flexDirection: 'column',
    gap: height * 0.009, // 0.9% da altura
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    zIndex: 2,
  },
  // Título "Teste seu conhecimento com nossos quizzers" (344x80px)
  welcomeTitle: {
    width: Math.min(344, width * 0.856), // 85.6% da largura ou 344px, o que for menor
    height: Math.min(80, height * 0.091), // 9.1% da altura ou 80px, o que for menor
    fontSize: Math.max(16, width * 0.05), // Responsivo entre 16px e 5% da largura
    fontWeight: '700',
    color: 'rgb(0, 0, 0)',
    textAlign: 'center',
    fontFamily: 'Poppins',
  },
  // Texto descritivo (344x95px)
  welcomeDescription: {
    width: Math.min(344, width * 0.856), // 85.6% da largura ou 344px, o que for menor
    height: Math.min(95, height * 0.109), // 10.9% da altura ou 95px, o que for menor
    fontSize: Math.max(14, width * 0.04), // Responsivo entre 14px e 4% da largura
    fontWeight: '500',
    color: 'rgb(0, 0, 0)',
    textAlign: 'center',
    fontFamily: 'Poppins',
    lineHeight: Math.max(18, width * 0.055), // Proporcional ao fontSize
  },
  skipButton: {
    position: 'absolute',
    right: 20,
    bottom: 28,
    backgroundColor: 'rgb(95,189,255)',
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  skipChevron: {
    color: '#fff',
    fontSize: 20,
    marginLeft: 8,
    fontWeight: '700',
  },
});

export default OnboardingStep3Screen;