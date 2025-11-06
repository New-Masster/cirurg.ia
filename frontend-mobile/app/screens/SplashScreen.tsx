import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Image, Dimensions, Animated, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { StackScreenProps } from '@react-navigation/stack';
import { useAuthStore } from '@/store/authStore';

// Logo principal do Cirurg.IA
const logo = require('../../assets/images/Logo.png');

const { width, height } = Dimensions.get('window');

// Define os tipos para a navegação
type RootStackParamList = {
  Splash: undefined;
  OnboardingStep1: undefined;
  OnboardingStep2: undefined;
  Login: undefined;
  Signup: undefined;
  RecoverPassword: undefined;
  ChangePassword: undefined;
  ResetPassword: { email?: string; codigo?: string } | undefined;
  EmailSent: { email: string } | undefined;
};

type SplashScreenProps = StackScreenProps<RootStackParamList, 'Splash'>;

const SplashScreen: React.FC<SplashScreenProps> = ({ navigation }) => {
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const setFirstLaunch = useAuthStore((state) => state.setFirstLaunch);

  useEffect(() => {
    // Inicia a navegação após 3 segundos
    const timer = setTimeout(() => {
      setFirstLaunch(false); // Marca que não é mais o primeiro lançamento
      // A navegação será gerenciada pelo _layout.tsx baseado no estado isFirstLaunch
    }, 3000);

    // Inicia a rotação do spinner
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 1500,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    return () => clearTimeout(timer);
  }, [rotateAnim, setFirstLaunch]);

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const R = 40; // raio
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * R;
  const segment = circumference * 0.25;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#B3DFFF', '#FFFFFF']}
        style={styles.backgroundGradient}
      />
      
      <View style={styles.contentContainer}>
        <Image source={logo} style={styles.logo} resizeMode="contain" />
        <Animated.View style={[styles.spinner, { transform: [{ rotate: rotation }] }]}>
          <Svg width={100} height={100} viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r={R} stroke="#DDEEFF" strokeWidth={strokeWidth} fill="none" />
            <Circle
              cx="50"
              cy="50"
              r={R}
              stroke="#7B66FF"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${segment}, ${circumference - segment}`}
              rotation={-90}
              originX={50}
              originY={50}
            />
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  contentContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: Math.min(200, width * 0.53), // 53% da largura ou 200px, o que for menor
    height: Math.min(200, width * 0.53), // Mantém proporção quadrada
    marginBottom: height * 0.062, // 6.2% da altura
  },
  spinner: {
    width: Math.min(100, width * 0.27), // 27% da largura ou 100px, o que for menor
    height: Math.min(100, width * 0.27), // Mantém proporção quadrada
  },
});

export default SplashScreen;