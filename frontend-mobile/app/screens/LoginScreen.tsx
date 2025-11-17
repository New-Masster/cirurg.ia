import React, { useState } from 'react';
import { View, StyleSheet, Text, Image, TextInput, TouchableOpacity, Dimensions, ActivityIndicator, Alert, StatusBar as RNStatusBar, KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { StackScreenProps } from '@react-navigation/stack';
import { useRouter } from 'expo-router';
import axios from 'axios';
import useAppNavigation from '@/utils/navigation';
import { useAuthStore, AuthState } from '@/store/authStore';

// Logo principal do Cirurg.IA
const logo = require('../../assets/images/Logo.png');
const { width, height } = Dimensions.get('window');

const API_URL = (global && (global as any).API_URL) ? (global as any).API_URL : 'http://10.179.148.71:8000';

// Define os tipos para a navegação
type RootStackParamList = {
  Login: undefined;
  Signup: undefined;
  RecoverPassword: undefined;
  Home: undefined;
};

type LoginScreenProps = any; // aceita wrapper que fornece um objeto navigation minimal

const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }: any) => {
  const [email, setEmail] = useState<string>('');
  const [senha, setSenha] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const setToken = useAuthStore((state: AuthState) => state.setToken);
  const router = useRouter();
  const { navigateToHome } = useAppNavigation(navigation as any);

  const validateEmail = (email: string): boolean => {
    const re = /\S+@\S+\.\S+/;
    return re.test(email);
  };

  const handleLogin = async () => {
    if (!validateEmail(email)) {
      Alert.alert('Erro', 'Por favor, insira um e-mail válido.');
      return;
    }
    if (senha.length < 6) {
      Alert.alert('Erro', 'A senha deve ter no mínimo 6 caracteres.');
      return;
    }

    setLoading(true);

    try {
      // Adiciona timeout para evitar requests pendurados indefinidamente
      const response = await axios.post(`${API_URL}/login/`, {
        email,
        password: senha,
      }, { timeout: 10000 });

      const { access_token } = response.data || {};

      if (!access_token) {
        throw new Error('Resposta do servidor inválida: token ausente.');
      }

      // Persiste token via store (o store grava em AsyncStorage)
      await setToken(access_token);

      Alert.alert('Sucesso', 'Login realizado com sucesso!');
      navigateToHome();
    } catch (error: any) {
      console.error('Erro de login:', error);
      // Axios network errors don't have `response` set. Provide clearer guidance.
      if (axios.isAxiosError(error)) {
        if (error.code === 'ECONNABORTED') {
          Alert.alert('Tempo esgotado', 'A requisição ao servidor demorou demais (timeout). Verifique se o servidor está rodando e sua conexão.');
        } else if (error.response) {
          // Erro retornado pelo servidor (4xx/5xx)
          Alert.alert('Erro de Login', error.response.data.detail || error.response.data.message || 'Falha no login. Verifique suas credenciais.');
        } else {
          // Erro de rede (DNS, host inacessível, CORS não se aplica em RN)
          Alert.alert(
            'Falha de Conexão',
            'Não foi possível conectar ao servidor. Verifique se o backend está em execução e se o dispositivo/emulador consegue acessar o endereço configurado em API_URL.'
          );
        }
      } else {
        Alert.alert('Erro', 'Ocorreu um erro inesperado durante o login. Veja o console para detalhes.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#B3DFFF', '#FFFFFF']}
        style={styles.backgroundGradient}
      />
      <RNStatusBar barStyle="dark-content" backgroundColor="#B3DFFF" translucent={false} />
      
      <KeyboardAvoidingView 
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Image source={logo} style={styles.logo} resizeMode="contain" />

          <View style={styles.contentContainer}>
            <View style={styles.loginTextContainer}>
              <Text style={styles.loginTitle}>Entrar</Text>
              <Text style={styles.loginSubtitle}>
                Lorem ipsum dolor sit amet consectetur. Eget nisl quisque
                adipiscing nisl.
              </Text>
            </View>

            <View style={styles.inputContainer}>
              <View style={styles.inputField}>
                <Feather name="mail" size={24} color="#8E8E93" />
                <TextInput
                  style={styles.inputText}
                  placeholder="Email"
                  placeholderTextColor="#8E8E93"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  selectionColor="#5FBDFF"
                />
              </View>
              <View style={styles.inputField}>
                <Ionicons name="lock-closed-outline" size={24} color="#8E8E93" />
                <TextInput
                  style={styles.inputText}
                  placeholder="Senha"
                  placeholderTextColor="#8E8E93"
                  secureTextEntry={!showPassword}
                  value={senha}
                  onChangeText={setSenha}
                  selectionColor="#5FBDFF"
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Feather name={showPassword ? "eye" : "eye-off"} size={24} color="#8E8E93" />
                </TouchableOpacity>
              </View>

              <TouchableOpacity 
                style={styles.forgotPasswordContainer}
                onPress={() => navigation.navigate('RecoverPassword')}
              >
                <Feather name="help-circle" size={16} color="#000000" />
                <Text style={styles.forgotPasswordText}>Esqueci minha senha</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              style={[styles.loginButton, loading && styles.loginButtonDisabled]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.loginButtonText}>Entrar</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
              <Text style={styles.linkText}>Não tem uma conta? Cadastre-se</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  backgroundGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    minHeight: height,
  },
  logo: {
    alignSelf: 'center',
    marginTop: height * 0.12,
    marginBottom: height * 0.05,
    width: Math.min(306, width * 0.82),
    height: Math.min(204, height * 0.25),
  },
  contentContainer: {
    width: Math.min(336, width * 0.9),
    alignSelf: 'center',
    paddingBottom: height * 0.15,
    gap: height * 0.04,
  },
  loginTextContainer: {
    gap: 8,
  },
  loginTitle: {
    fontWeight: '700',
    fontSize: Math.max(24, width * 0.085),
    lineHeight: Math.max(36, width * 0.128),
    color: '#000000',
  },
  loginSubtitle: {
    fontWeight: '400',
    fontSize: Math.max(12, width * 0.037),
    lineHeight: Math.max(18, width * 0.056),
    color: '#000000',
  },
  inputContainer: {
    gap: height * 0.025,
  },
  inputField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center', 
    paddingHorizontal: width * 0.032,
    paddingVertical: height * 0.015,
    gap: width * 0.021,
    backgroundColor: '#FFFFFF', 
    borderWidth: 1,
    borderColor: '#8E8E93',
    borderRadius: 12,
    height: Math.max(44, height * 0.055),
  },
  inputText: {
    flex: 1,
    fontSize: Math.max(14, width * 0.043),
    fontWeight: '500',
    color: '#000000',
    textAlign: 'left',
    paddingTop: 0,
    paddingBottom: 0,
    margin: 0,
    height: Math.max(18, height * 0.025),
    fontFamily: 'Poppins',
  },
  forgotPasswordContainer: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    gap: width * 0.019,
  },
  forgotPasswordText: {
    fontWeight: '400',
    fontSize: Math.max(10, width * 0.032),
    lineHeight: Math.max(15, width * 0.048),
    color: '#000000',
  },
  loginButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: height * 0.011,
    backgroundColor: '#5FBDFF',
    borderRadius: 100,
    height: Math.max(44, height * 0.055),
  },
  loginButtonDisabled: {
    backgroundColor: '#B3DFFF',
  },
  loginButtonText: {
    fontWeight: '600',
    fontSize: Math.max(15, width * 0.045),
    lineHeight: Math.max(18, width * 0.056),
    color: '#FFFFFF',
    textAlign: 'center',
  },
  linkText: {
    marginTop: height * 0.025, 
    marginBottom: height * 0.03, 
    textAlign: 'center',
    fontSize: Math.max(14, width * 0.04),
    fontWeight: '500',
  },
});

export default LoginScreen;