import React, { useState } from 'react';
import { 
  View, 
  StyleSheet, 
  Text, 
  Image, 
  TextInput, 
  TouchableOpacity, 
  Dimensions, 
  ActivityIndicator, 
  Alert, 
  StatusBar as RNStatusBar, 
  KeyboardAvoidingView, 
  ScrollView, 
  Platform 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { StackScreenProps } from '@react-navigation/stack';
import axios from 'axios';
import API from '@/config/api';
import MESSAGES from '../utils/messages';
import { useToast } from '../components/ToastProvider';

const logo = require('../../assets/images/Logo.png');
const { width, height } = Dimensions.get('window');

 
// Tipos para navegação
type RootStackParamList = {
  Login: undefined;
  Signup: undefined;
  RecoverPassword: undefined;
  ResetPassword: { email?: string; codigo?: string } | undefined;
  EmailSent: { email: string } | undefined;
};

type RecoverPasswordScreenProps = StackScreenProps<RootStackParamList, 'RecoverPassword'>;

const RecoverPasswordScreen: React.FC<RecoverPasswordScreenProps> = ({ navigation }) => {
  const [email, setEmail] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const { showToast } = useToast();

  const validateEmail = (email: string): boolean => {
    const re = /\S+@\S+\.\S+/;
    return re.test(email);
  };

  const handleRecuperarSenha = async () => {
    if (!validateEmail(email)) {
      showToast({ title: MESSAGES.titles.invalid, message: 'Por favor, insira um e-mail válido.', type: 'error' });
      return;
    }

    setLoading(true);

    // 🔧 MODO TESTE: simula envio de e-mail
    setTimeout(() => {
      setLoading(false);
  navigation.navigate('EmailSent', { email });
    }, 1500);

    /* MODO PRODUÇÃO
    try {
  const response = await axios.post(`${API}/forgot-password/`, { email });
      navigation.navigate('EmailSent', { email });
    } catch (error) {
      console.error('Erro ao solicitar recuperação de senha:', error);
      if (axios.isAxiosError(error) && error.response) {
        const backendMessage = error.response.data.detail || error.response.data.message || JSON.stringify(error.response.data);
        showToast({ title: MESSAGES.titles.invalid, message: backendMessage, type: 'error' });
      } else {
        showToast({ title: MESSAGES.titles.invalid, message: 'Falha na conexão com o servidor. Verifique sua rede.', type: 'error' });
      }
    } finally {
      setLoading(false);
    }
    */
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#B3DFFF', '#FFFFFF']} style={styles.backgroundGradient} />
      <RNStatusBar barStyle="dark-content" backgroundColor="#B3DFFF" translucent={false} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.leftHeaderContent}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Feather name="arrow-left" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Esqueci minha senha</Text>
        </View>
      </View>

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
            <View style={styles.textContainer}>
              <Text style={styles.title}>Esqueceu a senha?</Text>
              <Text style={styles.subtitle}>
                Digite o e-mail associado à sua conta e enviaremos um link para redefinir sua senha.
              </Text>
            </View>

            {/* Campo de e-mail */}
            <View style={styles.inputContainer}>
              <View style={styles.inputField}>
                <Feather name="mail" size={22} color="#8E8E93" />
                <TextInput
                  style={styles.inputText}
                  placeholder="Email"
                  placeholderTextColor="#8E8E93"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                />
              </View>
            </View>

            {/* 🔧 Botão ajustado para mesmo tamanho do campo */}
            <TouchableOpacity 
              style={[styles.sendButton, loading && styles.sendButtonDisabled]}
              onPress={handleRecuperarSenha}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.sendButtonText}>Enviar Link</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.linkText}>Voltar ao Login</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  backgroundGradient: { ...StyleSheet.absoluteFillObject },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: width * 0.053,
    paddingTop: height * 0.012,
    marginTop: height * 0.037,
    position: 'absolute',
    top: 0,
    width: '100%',
    zIndex: 1000,
    backgroundColor: 'transparent',
  },
  leftHeaderContent: { flexDirection: 'row', alignItems: 'center', gap: width * 0.043 },
  backButton: { padding: 12, marginLeft: -4, zIndex: 1001 },
  headerTitle: { fontSize: Math.max(16, width * 0.053), fontWeight: '600', color: '#000', fontFamily: 'Poppins' },

  logo: {
    alignSelf: 'center',
    marginTop: height * 0.08,
    marginBottom: height * 0.05,
    width: Math.min(306, width * 0.82),
    height: Math.min(204, height * 0.20),
  },
  contentContainer: {
    paddingHorizontal: width * 0.088,
    paddingBottom: height * 0.15,
    gap: height * 0.05,
    alignItems: 'center',
    width: '100%',
  },
  textContainer: { gap: height * 0.02, alignItems: 'center' },
  title: { fontSize: Math.max(24, width * 0.085), fontWeight: '700', color: '#5FBDFF', textAlign: 'center', fontFamily: 'Poppins' },
  subtitle: {
    fontSize: Math.max(13, width * 0.04),
    fontWeight: '400',
    color: '#7B66FF',
    textAlign: 'center',
    lineHeight: Math.max(18, width * 0.056),
    fontFamily: 'Poppins',
  },

  inputContainer: { width: '100%' },
  inputField: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C7C7CC',
    borderRadius: 12,
    height: 52,
    width: '100%',
  },
  inputText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#000000',
    marginLeft: 8,
    fontFamily: 'Poppins',
  },

  sendButton: {
    width: '100%',
    height: 52,
    backgroundColor: '#5FBDFF',
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: { backgroundColor: '#B3DFFF' },
  sendButtonText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF', fontFamily: 'Inter' },

  linkText: {
    marginTop: height * 0.025,
    marginBottom: height * 0.03,
    color: '#007BFF',
    textAlign: 'center',
    fontSize: 15,
    fontFamily: 'Poppins',
    fontWeight: '500',
  },
  keyboardAvoidingView: { flex: 1 },
  scrollContainer: { flexGrow: 1, paddingTop: height * 0.12 },
});

export default RecoverPasswordScreen;
