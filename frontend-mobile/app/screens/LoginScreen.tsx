import React, { useState } from 'react';
import { View, StyleSheet, Text, Image, TextInput, TouchableOpacity, Dimensions, ActivityIndicator, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { StackScreenProps } from '@react-navigation/stack';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '../store/authStore';
import StatusBar from '../components/StatusBar';

// Logo principal do Cirurg.IA
const logo = require('../../assets/images/Logo.png');
const { width } = Dimensions.get('window');

const API_URL = 'http://192.168.0.21:8000';

// Define os tipos para a navegação
type RootStackParamList = {
  Login: undefined;
  Cadastro: undefined;
  RecuperarSenha: undefined;
  MainPage: undefined;
};

type LoginScreenProps = StackScreenProps<RootStackParamList, 'Login'>;

const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
  const [email, setEmail] = useState<string>('');
  const [senha, setSenha] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const setToken = useAuthStore((state) => state.setToken);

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
      const response = await axios.post(`${API_URL}/login/`, {
        email,
        password: senha,
      });

      console.log('Resposta da API:', response.data);

      const { access_token } = response.data;

      // Armazena o token de autenticação
      await AsyncStorage.setItem('userToken', access_token);
      console.log('Token armazenado:', access_token);

      setToken(access_token);
      Alert.alert('Sucesso', 'Login realizado com sucesso!');
    } catch (error) {
      console.error('Erro de login:', error);
      if (axios.isAxiosError(error) && error.response) {
        Alert.alert('Erro de Login', error.response.data.message || 'Falha no login. Verifique suas credenciais.');
      } else {
        Alert.alert('Erro', 'Falha na conexão com o servidor. Verifique sua rede.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#B3DFFF', '#FFFFFF']}
        style={styles.backgroundGradient}
      />
      <StatusBar />
      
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
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Feather name={showPassword ? "eye" : "eye-off"} size={24} color="#8E8E93" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity 
            style={styles.forgotPasswordContainer}
            onPress={() => navigation.navigate('RecuperarSenha')}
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

        <TouchableOpacity onPress={() => navigation.navigate('Cadastro')}>
          <Text style={styles.linkText}>Não tem uma conta? Cadastre-se</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backgroundGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  logo: {
    position: 'absolute',
    width: 200, // Ajustado para usar o splash-icon.png existente
    height: 200,
    left: (width - 200) / 2, // Centraliza a imagem horizontalmente
    top: 98,
  },
  contentContainer: {
    position: 'absolute',
    width: 336,
    left: (width - 336) / 2, // Centraliza o contêiner de conteúdo
    top: 320, // Ajustado para acomodar o logo menor
    gap: 44,
  },
  loginTextContainer: {
    gap: 8,
  },
  loginTitle: {
    fontWeight: '700',
    fontSize: 32,
    lineHeight: 48,
    color: '#000000',
  },
  loginSubtitle: {
    fontWeight: '400',
    fontSize: 14,
    lineHeight: 21,
    color: '#000000',
  },
  inputContainer: {
    gap: 20,
  },
  inputField: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#8E8E93',
    borderRadius: 12,
    height: 44,
  },
  inputText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    color: '#000000',
  },
  forgotPasswordContainer: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    gap: 7,
  },
  forgotPasswordText: {
    fontWeight: '400',
    fontSize: 12,
    lineHeight: 18,
    color: '#000000',
  },
  loginButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 9,
    backgroundColor: '#5FBDFF',
    borderRadius: 100,
    height: 44,
  },
  loginButtonDisabled: {
    backgroundColor: '#B3DFFF',
  },
  loginButtonText: {
    fontWeight: '600',
    fontSize: 17,
    lineHeight: 21,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  linkText: {
    marginTop: 20,
    color: '#007BFF',
    textAlign: 'center',
  },
});

export default LoginScreen;