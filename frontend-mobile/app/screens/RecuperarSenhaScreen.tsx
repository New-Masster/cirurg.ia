import React, { useState } from 'react';
import { View, StyleSheet, Text, Image, TextInput, TouchableOpacity, Dimensions, ActivityIndicator, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { StackScreenProps } from '@react-navigation/stack';
import axios from 'axios';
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
  RedefinirSenha: { email?: string; codigo?: string } | undefined;
  EmailEnviado: { email: string };
};

type RecuperarSenhaScreenProps = StackScreenProps<RootStackParamList, 'RecuperarSenha'>;

const RecuperarSenhaScreen: React.FC<RecuperarSenhaScreenProps> = ({ navigation }) => {
  const [email, setEmail] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const validateEmail = (email: string): boolean => {
    const re = /\S+@\S+\.\S+/;
    return re.test(email);
  };

  const handleRecuperarSenha = async () => {
    if (!validateEmail(email)) {
      Alert.alert('Erro', 'Por favor, insira um e-mail válido.');
      return;
    }

    setLoading(true);

    // MODO TESTE: Simula envio de email sem backend
    setTimeout(() => {
      setLoading(false);
      navigation.navigate('EmailEnviado', { email });
    }, 1500); // Simula 1.5s de loading

    /* MODO PRODUÇÃO: Descomente para usar com backend real
    try {
      const response = await axios.post(`${API_URL}/forgot-password/`, {
        email,
      });

      console.log('Resposta da API:', response.data);

      // Navegar para a tela de confirmação de email enviado
      navigation.navigate('EmailEnviado', { email });

    } catch (error) {
      console.error('Erro ao solicitar recuperação de senha:', error);
      if (axios.isAxiosError(error) && error.response) {
        const backendMessage = error.response.data.detail || error.response.data.message || JSON.stringify(error.response.data);
        Alert.alert('Erro', backendMessage);
      } else {
        Alert.alert('Erro', 'Falha na conexão com o servidor. Verifique sua rede.');
      }
    } finally {
      setLoading(false);
    }
    */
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
        <Text style={styles.headerTitle}>Esqueci minha senha</Text>
      </View>

      <Image source={logo} style={styles.logo} resizeMode="contain" />

      <View style={styles.contentContainer}>
        <View style={styles.textContainer}>
          <Text style={styles.title}>Esqueceu a senha?</Text>
          <Text style={styles.subtitle}>
            Digite o e-mail associado à sua conta e enviaremos um link para redefinir sua senha.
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
        </View>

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
    paddingBottom: 8,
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
    fontFamily: 'Poppins',
  },
  logo: {
    width: 306,
    height: 204,
    alignSelf: 'center',
    marginTop: 10,
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 33,
    paddingTop: 20,
    gap: 44,
  },
  textContainer: {
    gap: 16,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#5FBDFF',
    textAlign: 'center',
    fontFamily: 'Poppins',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '400',
    color: '#7B66FF',
    textAlign: 'center',
    lineHeight: 21,
    fontFamily: 'Poppins',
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
    fontFamily: 'Poppins',
  },
  sendButton: {
    height: 44,
    backgroundColor: '#5FBDFF',
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  sendButtonDisabled: {
    backgroundColor: '#B3DFFF',
  },
  sendButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    fontFamily: 'Inter',
  },
  linkText: {
    marginTop: 20,
    color: '#007BFF',
    textAlign: 'center',
    fontSize: 14,
    fontFamily: 'Poppins',
  },
});

export default RecuperarSenhaScreen;