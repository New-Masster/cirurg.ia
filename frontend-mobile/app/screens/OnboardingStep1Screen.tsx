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
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuthStore, AuthState } from '@/store/authStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Importar as imagens necessárias
const logo = require('../../assets/images/Logo.png');
const blobBlob07 = require('../../assets/images/Blob 07.png');
const womanLupa = require('../../assets/images/Mulher + Lupa.png');

const { width, height } = Dimensions.get('window'); 

type RootStackParamList = {
  Login: undefined;
  OnboardingStep1: undefined;
  OnboardingStep2: undefined;
};

type OnboardingStep1ScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'OnboardingStep1'
>;

const OnboardingStep1Screen: React.FC = () => {
  const navigation = useNavigation() as OnboardingStep1ScreenNavigationProp;
  const isFocused = useIsFocused();
  const setHasSeenOnboarding = useAuthStore((state: AuthState) => state.setHasSeenOnboarding);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    // Auto-navegar para Onboarding2 após 4 segundos
    const timer = setTimeout(() => {
      // Only navigate if this screen is still focused (prevents navigating after skip/unmount)
      if (isFocused) {
        navigation.navigate('OnboardingStep2');
      }
    }, 4000);

    return () => clearTimeout(timer);
  }, [navigation]);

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

      {/* Blob/Blob 07 */}
      <Image 
        source={blobBlob07} 
        style={styles.blobBlob07} 
        resizeMode="contain"
      />

      {/* Imagem Mulher + Lupa por cima do Blob (referência da OnboardingStep2) */}
      <Image
        source={womanLupa}
        style={styles.womanLupa}
        resizeMode="contain"
      />

      {/* Frame com textos (frame-1171275715) */}
      <View style={styles.frame1171275715}>
        <Text style={styles.welcomeTitle}>Bem Vindo!</Text>
        <Text style={styles.welcomeDescription}>
          Bem-vindo ao Cirurg.IA — seu assistente inteligente para reconhecer, catalogar e aprender sobre instrumentação cirúrgica e odontológica.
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
  
  topLogo: {
    position: 'absolute',
    top: height * 0.112, // 11.2% da altura
    width: Math.min(306, width * 0.76), // 76% da largura ou 306px, o que for menor
    height: Math.min(204, height * 0.23), // 23% da altura ou 204px, o que for menor
    left: (width - Math.min(306, width * 0.76)) / 2, // Centraliza horizontalmente
    zIndex: 3,
  },
  
  blobBlob07: {
    position: 'absolute',
    top: height * 0.297, // 29.7% da altura
    left: (width - Math.min(344, width * 0.856)) / 2, // Centraliza horizontalmente
    width: Math.min(344, width * 0.856), // 85.6% da largura ou 344px, o que for menor
    height: Math.min(308, height * 0.352), // 35.2% da altura ou 308px, o que for menor
    zIndex: 1,
  },
  
  frame1171275715: {
    width: Math.min(341, width * 0.848), // 84.8% da largura ou 341px, o que for menor
    height: Math.min(135, height * 0.154), // 15.4% da altura ou 135px, o que for menor
    position: 'absolute',
    top: height * 0.686, // 68.6% da altura
    left: (width - Math.min(341, width * 0.848)) / 2, // Centraliza horizontalmente
    flexDirection: 'column',
    gap: height * 0.009, // 0.9% da altura
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    zIndex: 2,
  },
  // Imagem Mulher + Lupa por cima do Blob
  womanLupa: {
    position: 'absolute',
    top: height * 0.24, // subido mais (25% da altura)
    left: (width - Math.min(360, width * 0.9)) / 2, // Centraliza horizontalmente (um pouco maior)
    width: Math.min(360, width * 0.9), // aumentado para 90% da largura ou 360px
    height: Math.min(360, height * 0.4), // aumentado para ~40% da altura ou 360px
    zIndex: 2,
  },
  // Título "Bem Vindo!"
  welcomeTitle: {
    width: Math.min(341, width * 0.848), // 84.8% da largura ou 341px, o que for menor
    height: Math.max(24, height * 0.037), // Mínimo 24px ou 3.7% da altura
    fontSize: Math.max(16, width * 0.05), // Responsivo entre 16px e 5% da largura
    fontWeight: '700',
    color: 'rgb(0, 0, 0)',
    textAlign: 'center',
    fontFamily: 'Poppins',
  },
  // Texto descritivo
  welcomeDescription: {
    width: Math.min(341, width * 0.848), // 84.8% da largura ou 341px, o que for menor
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

export default OnboardingStep1Screen;