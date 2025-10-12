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
const cameraInstruments = require('../../assets/images/Camera + instrumentos.png');

type RootStackParamList = {
  Onboarding2: undefined;
  Onboarding3: undefined;
};

type Onboarding2ScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Onboarding2'
>;

const Onboarding2Screen: React.FC = () => {
  const navigation = useNavigation<Onboarding2ScreenNavigationProp>();
  const setHasSeenOnboarding = useAuthStore((state) => state.setHasSeenOnboarding);

  useEffect(() => {
    // Auto-navegar para Onboarding3 após 4 segundos
    const timer = setTimeout(() => {
      navigation.navigate('Onboarding3');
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

      {/* Imagem Camera + Instrumentos por cima do Blob */}
      <Image 
        source={cameraInstruments} 
        style={styles.cameraInstruments} 
        resizeMode="contain"
      />

      {/* Frame com textos */}
      <View style={styles.frame1171275715}>
        <Text style={styles.welcomeTitle}>Prepare-se para capturar!</Text>
        <Text style={styles.welcomeDescription}>
          Aponte sua câmera para o instrumento que você deseja autenticar. Explore, descubra e aprenda — a IA cuida do resto.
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
  // Logo principal no topo (igual ao Onboarding1)
  topLogo: {
    position: 'absolute',
    top: 98,
    width: 306,
    height: 204,
    left: 48,
    zIndex: 3,
  },
  // Blob/Blob 07 - elemento decorativo de fundo (igual ao Onboarding1)
  blobBlob07: {
    position: 'absolute',
    top: 260,
    left: 29,
    width: 344,
    height: 308,
    zIndex: 1,
  },
  // Imagem Camera + Instrumentos por cima do Blob
  cameraInstruments: {
    position: 'absolute',
    top: 270,
    left: (402 - 306) / 2,
    width: 306,
    height: 287,
    zIndex: 2,
  },
  // Frame com textos (igual ao Onboarding1)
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
  // Título "Prepare-se para capturar!"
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

export default Onboarding2Screen;