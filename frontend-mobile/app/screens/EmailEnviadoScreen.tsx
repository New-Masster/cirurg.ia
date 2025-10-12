import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  StatusBar,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

const logo = require('../../assets/images/Logo.png');

type RootStackParamList = {
  Login: undefined;
  RecuperarSenha: undefined;
  EmailEnviado: { email: string };
};

type EmailEnviadoScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'EmailEnviado'
>;

interface RouteParams {
  email: string;
}

const EmailEnviadoScreen: React.FC = () => {
  const navigation = useNavigation<EmailEnviadoScreenNavigationProp>();
  const route = useRoute();
  const { email } = route.params as RouteParams;

  const handleVoltarLogin = () => {
    navigation.navigate('Login');
  };

  const handleVoltarRecuperacao = () => {
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#DDDDDD" />
      
      {/* Status Bar iPhone */}
      <View style={styles.statusBar} />
      
      {/* Header Navigation */}
      <View style={styles.headerContainer}>
        <View style={styles.headerBackground} />
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={handleVoltarRecuperacao}
            >
              <Feather name="chevron-left" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Verifique seu e-mail</Text>
          </View>
        </View>
      </View>

      {/* Main Content */}
      <View style={styles.mainContent}>
        <View style={styles.contentWrapper}>
          {/* Email Icon with Decorative Lines */}
          <View style={styles.iconSection}>
            <View style={styles.decorativeLines}>
              <View style={styles.line} />
              <View style={styles.line} />
              <View style={styles.line} />
              <View style={styles.line} />
              <View style={styles.line} />
            </View>
            <View style={styles.emailIconContainer}>
              <Feather name="mail" size={80} color="#5FBDFF" />
            </View>
          </View>

          {/* Text Information Group */}
          <View style={styles.textGroup}>
            <Text style={styles.confirmationText}>
              Enviamos um link de confirmação para:
            </Text>
            <Text style={styles.emailText}>{email}</Text>
            <Text style={styles.instructionText}>
              Por favor, verifique sua caixa de entrada e clique no link para ativar sua conta.
            </Text>
          </View>
        </View>

        {/* Voltar ao Login Button */}
        <TouchableOpacity 
          style={styles.loginButton}
          onPress={handleVoltarLogin}
        >
          <Text style={styles.loginButtonText}>Voltar ao Login</Text>
        </TouchableOpacity>
      </View>

      {/* Logo no rodapé */}
      <Image source={logo} style={styles.logo} resizeMode="contain" />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgb(221, 221, 221)', // Cor de fundo conforme Figma
  },
  statusBar: {
    width: 402,
    height: 50,
  },
  headerContainer: {
    width: 402,
    height: 48,
    position: 'relative',
  },
  headerBackground: {
    position: 'absolute',
    width: 402,
    height: 48,
    backgroundColor: 'rgb(0, 0, 0)', // Fundo preto conforme Figma
  },
  headerContent: {
    width: 362,
    height: 60,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 8,
    paddingHorizontal: 20,
  },
  headerLeft: {
    width: 246,
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  backButton: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    width: 206,
    height: 30,
    fontSize: 20,
    fontWeight: '500',
    color: '#FFFFFF', // Texto branco no header preto
    fontFamily: 'Poppins',
  },
  mainContent: {
    width: 362,
    height: 467,
    alignSelf: 'center',
    flexDirection: 'column',
    gap: 72,
    alignItems: 'center',
  },
  contentWrapper: {
    width: 362,
    height: 351,
    flexDirection: 'column',
    gap: 44,
    alignItems: 'center',
  },
  iconSection: {
    width: 200,
    height: 192,
    position: 'relative',
  },
  decorativeLines: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 200,
    height: 76,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  line: {
    width: 20,
    height: 4,
    backgroundColor: 'rgb(95, 189, 255)', // Cor azul conforme Figma
  },
  emailIconContainer: {
    width: 160,
    height: 160,
    position: 'absolute',
    bottom: 0,
    right: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 80,
  },
  textGroup: {
    width: 362,
    height: 115,
    alignItems: 'center',
    gap: 16,
  },
  confirmationText: {
    width: 299,
    height: 19,
    fontSize: 16,
    fontWeight: '500',
    color: 'rgb(0, 0, 0)',
    textAlign: 'center',
    fontFamily: 'Inter',
  },
  emailText: {
    width: 267,
    height: 22,
    fontSize: 18,
    fontWeight: '500',
    color: 'rgb(74, 80, 85)', // Cor conforme Figma
    textAlign: 'center',
    fontFamily: 'Inter',
  },
  instructionText: {
    width: 362,
    height: 42,
    fontSize: 16,
    fontWeight: '400',
    color: 'rgb(0, 0, 0)',
    textAlign: 'center',
    lineHeight: 21,
    fontFamily: 'Poppins',
  },
  loginButton: {
    height: 44,
    backgroundColor: 'rgb(95, 189, 255)',
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    minWidth: 200,
  },
  loginButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    fontFamily: 'Inter',
  },
  logo: {
    width: 306,
    height: 204,
    alignSelf: 'center',
    marginBottom: 20,
  },
});

export default EmailEnviadoScreen;