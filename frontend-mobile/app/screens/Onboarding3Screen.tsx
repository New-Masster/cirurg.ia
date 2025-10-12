import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuthStore } from '../store/authStore';

// Importar as imagens necessárias
const logo = require('../../assets/images/Logo.png');
const blobBlob07 = require('../../assets/images/Blob 07.png'); // Usando o mesmo blob
const mulherQuiz = require('../../assets/images/Mulher + Quiz.png'); // Imagem específica do Onboarding 3

type RootStackParamList = {
  Login: undefined;
  Onboarding3: undefined;
};

type Onboarding3ScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Onboarding3'
>;

const Onboarding3Screen: React.FC = () => {
  const navigation = useNavigation<Onboarding3ScreenNavigationProp>();
  const setHasSeenOnboarding = useAuthStore((state) => state.setHasSeenOnboarding);

  useEffect(() => {
    // Auto-navegar após 4 segundos e completar onboarding
    const timer = setTimeout(() => {
      setHasSeenOnboarding(true); // Marca que o usuário já viu o onboarding completo
    }, 4000);

    return () => clearTimeout(timer);
  }, [setHasSeenOnboarding]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#B3DFFF" />
      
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#B3DFFF',
    width: 402,
    height: 874,
    position: 'relative',
  },
  backgroundGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  // iPhone Status Bar
  iphone: {
    width: 402,
    height: 50,
  },
  statusBarIphone: {
    width: 0,
    height: 0,
  },
  // Logo principal no topo (igual aos outros onboardings)
  topLogo: {
    position: 'absolute',
    top: 98,
    width: 306,
    height: 204,
    left: 48,
    zIndex: 3,
  },
  // Blob/Blob 07 - elemento decorativo de fundo
  blobBlob07: {
    position: 'absolute',
    top: 260,
    left: 29,
    width: 344,
    height: 308,
    zIndex: 1,
  },
  // Imagem Mulher + Quiz por cima do Blob (306x249px conforme Figma)
  mulherQuiz: {
    position: 'absolute',
    top: 260,
    left: (402 - 306) / 2,
    width: 306,
    height: 287,
    zIndex: 2,
  },
  // Frame com textos conforme script (344x183px)
  frame1171275715: {
    width: 344,
    height: 183,
    position: 'absolute',
    top: 580,
    left: (402 - 344) / 2,
    flexDirection: 'column',
    gap: 8,
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    zIndex: 2,
  },
  // Título "Teste seu conhecimento com nossos quizzers" (344x80px)
  welcomeTitle: {
    width: 344,
    height: 80,
    fontSize: 20,
    fontWeight: '700',
    color: 'rgb(0, 0, 0)',
    textAlign: 'center',
    fontFamily: 'Poppins',
  },
  // Texto descritivo (344x95px)
  welcomeDescription: {
    width: 344,
    height: 95,
    fontSize: 16,
    fontWeight: '500',
    color: 'rgb(0, 0, 0)',
    textAlign: 'center',
    fontFamily: 'Poppins',
    lineHeight: 22,
  },
});

export default Onboarding3Screen;