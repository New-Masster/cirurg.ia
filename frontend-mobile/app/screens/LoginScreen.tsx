import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text, Image, TextInput, TouchableOpacity, Dimensions, ActivityIndicator, StatusBar as RNStatusBar, KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { StackScreenProps } from '@react-navigation/stack';
import { useRouter } from 'expo-router';
import axios from 'axios';
import API from '@/config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import useAppNavigation from '@/utils/navigation';
import { useAuthStore, AuthState } from '@/store/authStore';
import MESSAGES from '../utils/messages';
import { useToast } from '../components/ToastProvider';

// Logo principal do Cirurg.IA
const logo = require('../../assets/images/Logo.png');
const { width, height } = Dimensions.get('window');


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
  const [rememberMe, setRememberMeLocal] = useState<boolean>(false);
  const [editingApi, setEditingApi] = useState<boolean>(false);
  const [apiInput, setApiInput] = useState<string>('');
  const setToken = useAuthStore((state: AuthState) => state.setToken);
  const setUser = useAuthStore((state: any) => state.setUser);
  const setRememberMe = useAuthStore((s: any) => s.setRememberMe);
  const router = useRouter();
  const { navigateToHome } = useAppNavigation(navigation as any);
  const { showToast } = useToast();

  useEffect(() => {
    // load persisted api url (if user set it previously in the app)
    (async () => {
      try {
        const saved = await AsyncStorage.getItem('apiUrl');
        if (saved) {
          API.set(saved);
        }
      } catch (e) {
        // ignore
      }
    })();
  }, []);

  const validateEmail = (email: string): boolean => {
    const re = /\S+@\S+\.\S+/;
    return re.test(email);
  };

  const handleLogin = async () => {
    if (!validateEmail(email)) {
      showToast({ title: MESSAGES.titles.invalid, message: MESSAGES.texts.invalidEmail, type: 'error' });
      return;
    }
    if (senha.length < 6) {
      showToast({ title: MESSAGES.titles.invalid, message: MESSAGES.texts.shortPassword, type: 'error' });
      return;
    }

    setLoading(true);

    try {
      // DEBUG: log API URL and payload for troubleshooting network errors
      console.log('Login attempt ->', String(API) + '/login/', { email, passwordPresent: senha.length > 0 });

      // Quick connectivity check to the API root to provide clearer errors
      try {
        const ping = await axios.get(String(API) + '/', { timeout: 5000 });
        console.log('API root reachable, status=', ping.status);
      } catch (pingErr) {
        console.warn('API root not reachable before login attempt', String(API), pingErr?.message || pingErr);
        showToast({ title: MESSAGES.titles.connection, message: MESSAGES.buildConnectionMessage(String(API), pingErr?.message || String(pingErr)), type: 'error' });
        setLoading(false);
        return;
      }

      // Adiciona timeout para evitar requests pendurados indefinidamente
      const response = await axios.post(`${API}/login/`, {
        email,
        password: senha,
      }, { timeout: 10000 });

      const { access_token, user } = response.data || {};

      if (!access_token) {
        throw new Error('Resposta do servidor inválida: token ausente.');
      }

      // Persiste token e dados do usuário via store
      // se rememberMe for false, não persistimos em AsyncStorage
      await setToken(access_token, rememberMe);
      setRememberMe && setRememberMe(rememberMe);
      if (setUser && user) {
        // backend may return a relative avatar path (e.g. /static/avatars/...), convert to absolute URL
        try {
          const avatar = user.avatar;
          if (avatar && typeof avatar === 'string' && !avatar.startsWith('http')) {
            user.avatar = `${API}${avatar}`;
          }
        } catch (e) {
          // ignore
        }
        await setUser(user, rememberMe);
      }

      showToast({ title: MESSAGES.titles.success, message: MESSAGES.texts.loginSuccess, type: 'success' });
      navigateToHome();
      } catch (error: any) {
        // Use console.debug/log instead of console.error to avoid Metro/Expo RedBox
        console.debug('Erro de login (debug):', error?.message || String(error));
      if (axios.isAxiosError(error)) {
        // Log useful debug info to the console but avoid showing raw technical messages to the user
        console.log('Axios error details:', {
          message: error.message,
          code: error.code,
          hasResponse: !!error.response,
          status: error.response?.status,
        });

        if (error.code === 'ECONNABORTED') {
          showToast({ title: MESSAGES.titles.timeout, message: MESSAGES.texts.networkGuidance, type: 'error' });
        } else if (error.response) {
          const status = error.response.status;
          const serverDetail = error.response.data?.detail || error.response.data?.message;
          // Map server status codes to user-friendly messages
          if (status === 401) {
            // Authentication failed: do not expose internal details, show a generic message
            showToast({ title: MESSAGES.titles.invalid, message: 'Email ou senha incorretos. Verifique e tente novamente.', type: 'error' });
          } else if (status === 403) {
            showToast({ title: MESSAGES.titles.invalid, message: serverDetail || 'Você não tem permissão para executar esta ação.', type: 'error' });
          } else if (status >= 500) {
            showToast({ title: MESSAGES.titles.serverError, message: MESSAGES.texts.unexpected, type: 'error' });
          } else {
            // Other client errors: show server-provided message if present, otherwise a generic one
            showToast({ title: MESSAGES.titles.invalid, message: serverDetail || `Falha no login. Código: ${status}`, type: 'error' });
          }
        } else {
          // Network error (no response) — give actionable guidance
          showToast({ title: MESSAGES.titles.connection, message: MESSAGES.buildConnectionMessage(String(API), error.message || String(error)), type: 'error' });
        }
      } else {
        showToast({ title: MESSAGES.titles.invalid, message: MESSAGES.texts.unexpected, type: 'error' });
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

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 12, gap: 12 }}>
              <TouchableOpacity onPress={() => setRememberMeLocal(!rememberMe)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Feather name={rememberMe ? 'check-square' : 'square'} size={18} color="#000" />
                <Text> Lembrar-me </Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={async () => {
                const current = String(API);
                setApiInput(current);
                setEditingApi(true);
              }} style={{ paddingHorizontal: 8, paddingVertical: 6 }}>
                <Text style={{ color: '#333' }}>Editar API</Text>
              </TouchableOpacity>
            </View>

            {editingApi ? (
              <View style={{ padding: 12, marginTop: 12, borderRadius: 8, backgroundColor: '#F6F6F6' }}>
                <Text style={{ marginBottom: 6, fontWeight: '600' }}>API URL</Text>
                <TextInput
                  value={apiInput}
                  onChangeText={setApiInput}
                  placeholder="http://192.168.x.x:8000"
                  style={{ borderWidth: 1, borderColor: '#DDD', padding: 8, borderRadius: 6, marginBottom: 8 }}
                  autoCapitalize="none"
                />
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
                  <TouchableOpacity onPress={() => setEditingApi(false)} style={{ padding: 8 }}>
                    <Text>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={async () => {
                    try {
                      const v = apiInput.trim();
                      if (!v) throw new Error('URL inválida');
                      API.set(v);
                      await AsyncStorage.setItem('apiUrl', v);
                      setEditingApi(false);
                      showToast({ title: MESSAGES.titles.success, message: MESSAGES.texts.savingApiSuccess, type: 'success' });
                    } catch (e) {
                      showToast({ title: MESSAGES.titles.invalid, message: MESSAGES.texts.saveApiError, type: 'error' });
                    }
                  }} style={{ padding: 8 }}>
                    <Text style={{ fontWeight: '700' }}>Salvar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}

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