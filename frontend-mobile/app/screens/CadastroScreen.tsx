import React, { useState } from 'react';
import { View, StyleSheet, Text, Image, TextInput, TouchableOpacity, Dimensions, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { StackScreenProps } from '@react-navigation/stack';
import axios from 'axios';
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

type CadastroScreenProps = StackScreenProps<RootStackParamList, 'Cadastro'>;

const CadastroScreen: React.FC<CadastroScreenProps> = ({ navigation }) => {
  const [nome, setNome] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [senha, setSenha] = useState<string>('');
  const [confirmarSenha, setConfirmarSenha] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  const validateEmail = (email: string): boolean => {
    const re = /\S+@\S+\.\S+/;
    return re.test(email);
  };

  const handleCadastro = async () => {
    if (!nome) {
      Alert.alert('Erro', 'Por favor, insira seu nome completo.');
      return;
    }
    if (!validateEmail(email)) {
      Alert.alert('Erro', 'Por favor, insira um e-mail válido.');
      return;
    }
    if (senha.length < 8) {
      Alert.alert('Erro', 'A senha deve ter no mínimo 8 caracteres e 1 número.');
      return;
    }
    if (!/(?=.*[0-9])/.test(senha)) {
      Alert.alert('Erro', 'A senha deve conter pelo menos 1 número.');
      return;
    }
    if (senha !== confirmarSenha) {
      Alert.alert('Erro', 'As senhas não coincidem.');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/users/`, {
        name: nome,
        email,
        password: senha,
      });

      console.log('Resposta da API:', response.data);

      Alert.alert('Sucesso', 'Usuário cadastrado com sucesso! Agora você pode fazer login.');
      navigation.navigate('Login');
    } catch (error) {
      console.error('Erro de cadastro:', error);
      if (axios.isAxiosError(error) && error.response) {
        const backendMessage = error.response.data.detail || error.response.data.message || JSON.stringify(error.response.data);
        Alert.alert('Erro de Cadastro', backendMessage);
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
      
      {/* Header com botão voltar */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Feather name="chevron-left" size={24} color="black" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Login</Text>
      </View>

      <Image source={logo} style={styles.logo} resizeMode="contain" />

      <ScrollView 
        style={styles.scrollContainer}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.formContainer}>
          <View style={styles.titleContainer}>
            <Text style={styles.title}>Cadastrar</Text>
            <Text style={styles.subtitle}>Lorem ipmsum</Text>
          </View>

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
    </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '500',
    color: '#000000',
    marginLeft: 16,
  },
  logo: {
    width: 306,
    height: 195,
    alignSelf: 'center',
    marginTop: 10,
  },
  scrollContainer: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 33,
    paddingBottom: 40,
  },
  formContainer: {
    gap: 44,
  },
  titleContainer: {
    gap: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#000000',
    lineHeight: 37,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '400',
    color: '#000000',
    lineHeight: 32,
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
    borderColor: '#C7C7CC',
    borderRadius: 12,
    height: 44,
  },
  inputText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    color: '#000000',
  },
  passwordValidation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 16,
  },
  validationDot: {
    width: 9,
    height: 9,
    backgroundColor: '#FF3B30',
    borderRadius: 4.5,
  },
  validationText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '400',
    color: '#FF3B30',
    lineHeight: 16,
  },
  registerButton: {
    height: 44,
    backgroundColor: '#5FBDFF',
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  registerButtonDisabled: {
    backgroundColor: '#B3DFFF',
  },
  registerButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  linkText: {
    marginTop: 20,
    color: '#007BFF',
    textAlign: 'center',
    fontSize: 14,
  },
});

export default CadastroScreen;