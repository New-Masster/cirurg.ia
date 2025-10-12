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
const blobBlob07 = require('../../assets/images/Blob 07.png'); 

type RootStackParamList = {
  Login: undefined;
  Onboarding1: undefined;
  Onboarding2: undefined;
};

type Onboarding1ScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Onboarding1'
>;

const Onboarding1Screen: React.FC = () => {
  const navigation = useNavigation<Onboarding1ScreenNavigationProp>();
  const setHasSeenOnboarding = useAuthStore((state) => state.setHasSeenOnboarding);

  useEffect(() => {
    // Auto-navegar para Onboarding2 após 4 segundos
    const timer = setTimeout(() => {
      navigation.navigate('Onboarding2');
    }, 4000);

    return () => clearTimeout(timer);
  }, [navigation]);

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

      {/* Blob/Blob 07 */}
      <Image 
        source={blobBlob07} 
        style={styles.blobBlob07} 
        resizeMode="contain"
      />

      {/* Frame com textos (frame-1171275715) */}
      <View style={styles.frame1171275715}>
        <Text style={styles.welcomeTitle}>Bem Vindo!</Text>
        <Text style={styles.welcomeDescription}>
          Bem-vindo ao Cirurg.IA — seu assistente inteligente para reconhecer, catalogar e aprender sobre instrumentação cirúrgica e odontológica.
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
  
  topLogo: {
    position: 'absolute',
    top: 98,
    width: 306,
    height: 204,
    left: 48,
    zIndex: 3,
  },
  
  blobBlob07: {
    position: 'absolute',
    top: 260,
    left: 29,
    width: 344,
    height: 308,
    zIndex: 1,
  },
  
  frame1171275715: {
    width: 341,
    height: 135,
    position: 'absolute',
    top: 600,
    left: (402 - 341) / 2,
    flexDirection: 'column',
    gap: 8,
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    zIndex: 2,
  },
  // Título "Bem Vindo!"
  welcomeTitle: {
    width: 341,
    height: 32,
    fontSize: 20,
    fontWeight: '700',
    color: 'rgb(0, 0, 0)',
    textAlign: 'center',
    fontFamily: 'Poppins',
  },
  // Texto descritivo
  welcomeDescription: {
    width: 341,
    height: 95,
    fontSize: 16,
    fontWeight: '500',
    color: 'rgb(0, 0, 0)',
    textAlign: 'center',
    fontFamily: 'Poppins',
    lineHeight: 22,
  },

});

export default Onboarding1Screen;