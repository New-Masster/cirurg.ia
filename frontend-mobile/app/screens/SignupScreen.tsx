import React, { useState } from 'react';
import { View, StyleSheet, Text, Image, TextInput, TouchableOpacity, Dimensions, ActivityIndicator, Alert, ScrollView, StatusBar as RNStatusBar, KeyboardAvoidingView, Platform } from 'react-native';
import MESSAGES from '../utils/messages';
import { useToast } from '../components/ToastProvider';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { StackScreenProps } from '@react-navigation/stack';
import axios from 'axios';
import { useAuthStore } from '@/store/authStore';
import API from '@/config/api';

// Logo principal do Cirurg.IA
const logo = require('../../assets/images/Logo.png');
const { width, height } = Dimensions.get('window');

// Define os tipos para a navegação
type RootStackParamList = {
  Login: undefined;
  Cadastro: undefined;
  Signup: undefined;
  EmailSent: { email: string } | undefined;
  MainPage: undefined;
};

type SignupScreenProps = StackScreenProps<RootStackParamList, 'Signup'>;

const SignupScreen: React.FC<SignupScreenProps> = ({ navigation }) => {
  const [nome, setNome] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [matricula, setMatricula] = useState<string>('');
  const [senha, setSenha] = useState<string>('');
  const [confirmarSenha, setConfirmarSenha] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const { showToast } = useToast();

  const validateEmail = (email: string): boolean => {
    const re = /\S+@\S+\.\S+/;
    return re.test(email);
  };

  const handleCadastro = async () => {
    if (!nome) {
      showToast({ title: MESSAGES.titles.invalid, message: 'Por favor, insira seu nome completo.', type: 'error' });
      return;
    }
    if (!matricula) {
      showToast({ title: MESSAGES.titles.invalid, message: 'Por favor, insira sua matrícula.', type: 'error' });
      return;
    }
    if (!validateEmail(email)) {
      showToast({ title: MESSAGES.titles.invalid, message: 'Por favor, insira um e-mail válido.', type: 'error' });
      return;
    }
    if (senha.length < 8) {
      showToast({ title: MESSAGES.titles.invalid, message: 'A senha deve ter no mínimo 8 caracteres e 1 número.', type: 'error' });
      return;
    }
    if (!/(?=.*[0-9])/.test(senha)) {
      showToast({ title: MESSAGES.titles.invalid, message: 'A senha deve conter pelo menos 1 número.', type: 'error' });
      return;
    }
    if (senha !== confirmarSenha) {
      showToast({ title: MESSAGES.titles.invalid, message: 'As senhas não coincidem.', type: 'error' });
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/users/`, {
        name: nome,
        email,
        matricula,
        password: senha,
      });

      console.log('Resposta da API:', response.data);
      setLoading(false);
      showToast({ title: MESSAGES.titles.success, message: 'Usuário cadastrado com sucesso! Agora você pode fazer login.', type: 'success' });
      navigation.navigate('Login');
    } catch (error: any) {
      console.error('Erro de cadastro:', error);
      if (axios.isAxiosError(error) && error.response) {
        const backendMessage = error.response.data.detail || error.response.data.message || JSON.stringify(error.response.data);
        showToast({ title: 'Erro de Cadastro', message: backendMessage, type: 'error' });
      } else {
        showToast({ title: MESSAGES.titles.invalid, message: 'Falha na conexão com o servidor. Verifique sua rede.', type: 'error' });
      }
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
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.leftHeaderContent}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Feather name="arrow-left" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Cadastro</Text>
        </View>
      </View>

      <KeyboardAvoidingView 
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView 
          style={styles.scrollContainer}
          contentContainerStyle={styles.scrollContentContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Image source={logo} style={styles.logo} resizeMode="contain" />

          <View style={styles.contentContainer}>
            <View style={styles.titleContainer}>
              <Text style={styles.title}>Cadastrar</Text>
              <Text style={styles.subtitle}>Lorem ipmsum</Text>
            </View>
          </View>
        <View style={styles.formContainer}>

          <View style={styles.inputContainer}>
            {/* Campo Nome */}
            <View style={styles.inputField}>
              <Feather name="user" size={24} color="#8E8E93" />
              <TextInput
                style={styles.inputText}
                placeholder="Nome"
                placeholderTextColor="#8E8E93"
                value={nome}
                onChangeText={setNome}
              />
            </View>

            {/* Campo Matrícula */}
            <View style={styles.inputField}>
              <Feather name="hash" size={24} color="#8E8E93" />
              <TextInput
                style={styles.inputText}
                placeholder="Matrícula"
                placeholderTextColor="#8E8E93"
                value={matricula}
                onChangeText={setMatricula}
                autoCapitalize="none"
              />
            </View>

            {/* Campo Email */}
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
              />
            </View>

            {/* Campo Senha */}
            <View style={styles.inputField}>
              <Ionicons name="lock-closed-outline" size={24} color="#8E8E93" />
              <TextInput
                style={styles.inputText}
                placeholder="Senha"
                placeholderTextColor="#8E8E93"
                secureTextEntry={!showPassword}
                value={senha}
                onChangeText={setSenha}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Feather name={showPassword ? "eye" : "eye-off"} size={24} color="#8E8E93" />
              </TouchableOpacity>
            </View>

            {/* Campo Confirmar Senha */}
            <View style={styles.inputField}>
              <Ionicons name="lock-closed-outline" size={24} color="#8E8E93" />
              <TextInput
                style={styles.inputText}
                placeholder="Confirmar senha"
                placeholderTextColor="#8E8E93"
                secureTextEntry={!showConfirmPassword}
                value={confirmarSenha}
                onChangeText={setConfirmarSenha}
              />
              <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                <Feather name={showConfirmPassword ? "eye" : "eye-off"} size={24} color="#8E8E93" />
              </TouchableOpacity>
            </View>

            {/* Validação da senha */}
            <View style={styles.passwordValidation}>
              <View style={styles.validationDot} />
              <Text style={styles.validationText}>
                Sua senha precisa ter no mínimo 8 caracteres e 1 número.
              </Text>
            </View>
          </View>

          <TouchableOpacity 
            style={[styles.registerButton, loading && styles.registerButtonDisabled]}
            onPress={handleCadastro}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.registerButtonText}>Cadastrar</Text>
            )}
          </TouchableOpacity>

            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.linkText}>Já tem uma conta? Faça login</Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: width * 0.053,
    paddingTop: height * 0.012,
    marginTop: height * 0.037,
    position: 'absolute',
    top: 0,
    width: '100%',
  },
  leftHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: width * 0.043,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    width: Math.min(206, width * 0.55),
    height: Math.max(24, height * 0.037),
    fontSize: Math.max(16, width * 0.053),
    fontWeight: '600',
    color: 'rgb(0, 0, 0)',
    fontFamily: 'Poppins',
    textAlign: 'left',
  },
  logo: {
    alignSelf: 'center',
    marginTop: height * 0.08,
    marginBottom: height * 0.03,
    width: Math.min(306, width * 0.82),
    height: Math.min(204, height * 0.20),
  },
  scrollContainer: {
    flex: 1,
    marginTop: height * 0.1,
  },
  scrollContentContainer: {
    flexGrow: 1,
    paddingHorizontal: width * 0.088,
    paddingBottom: height * 0.15,
  },
  contentContainer: {
    width: Math.min(336, width * 0.9),
    alignSelf: 'center',
    gap: height * 0.04,
  },
  formContainer: {
    gap: height * 0.055,
  },
  titleContainer: {
    gap: height * 0.01,
  },
  title: {
    fontSize: Math.max(24, width * 0.085),
    fontWeight: '700',
    color: '#000000',
    lineHeight: Math.max(36, width * 0.128),
  },
  subtitle: {
    fontSize: Math.max(12, width * 0.037),
    fontWeight: '400',
    color: '#000000',
    lineHeight: Math.max(24, width * 0.085),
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
    borderColor: '#C7C7CC',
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
  passwordValidation: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: width * 0.021,
    minHeight: Math.max(16, height * 0.02),
    paddingRight: width * 0.027,
  },
  validationDot: {
    width: Math.max(9, width * 0.024),
    height: Math.max(9, width * 0.024),
    backgroundColor: '#FF3B30',
    borderRadius: Math.max(4.5, width * 0.012), 
    marginTop: height * 0.0043, 
  },
  validationText: {
    flex: 1,
    fontSize: Math.max(10, width * 0.032), 
    fontWeight: '400',
    color: '#FF3B30',
    lineHeight: Math.max(14, width * 0.043), 
    flexWrap: 'wrap',
  },
  registerButton: {
    height: Math.max(44, height * 0.055), 
    backgroundColor: '#5FBDFF',
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: width * 0.043, 
  },
  registerButtonDisabled: {
    backgroundColor: '#B3DFFF',
  },
  registerButtonText: {
    fontSize: Math.max(15, width * 0.045), 
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  linkText: {
    marginTop: height * 0.025, 
    marginBottom: height * 0.03, 
    color: '#007BFF',
    textAlign: 'center',
    fontSize: Math.max(14, width * 0.04), 
    fontWeight: '500', 
  },
});

export default SignupScreen;