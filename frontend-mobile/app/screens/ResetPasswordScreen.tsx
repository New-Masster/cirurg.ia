import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ActivityIndicator, Alert, Image, StatusBar as RNStatusBar, Dimensions, KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import MESSAGES from '../utils/messages';
import { useToast } from '../components/ToastProvider';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import axios, { isAxiosError } from 'axios'; // ajuste conforme seu backend
import API from '@/config/api';

import { StackScreenProps } from '@react-navigation/stack';

const logo = require('../../assets/images/Logo.png');
const { width, height } = Dimensions.get('window');

 
type RootStackParamList = {
  ResetPassword: { email?: string; codigo?: string } | undefined;
  Login: undefined;
};
type ResetPasswordScreenProps = StackScreenProps<RootStackParamList, 'ResetPassword'>;

const ResetPasswordScreen: React.FC<ResetPasswordScreenProps> = ({ navigation, route }) => {
  const [email, setEmail] = useState(route.params?.email || '');
  const [codigo, setCodigo] = useState(route.params?.codigo || '');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const handleRedefinirSenha = async () => {
    if (!email || !codigo || !novaSenha || !confirmarNovaSenha) {
      showToast({ title: MESSAGES.titles.invalid, message: 'Preencha todos os campos.', type: 'error' });
      return;
    }
    if (novaSenha.length < 6) {
      showToast({ title: MESSAGES.titles.invalid, message: 'A nova senha deve ter no mínimo 6 caracteres.', type: 'error' });
      return;
    }
    if (novaSenha !== confirmarNovaSenha) {
      showToast({ title: MESSAGES.titles.invalid, message: 'A nova senha e a confirmação não coincidem.', type: 'error' });
      return;
    }

    setLoading(true);

    try {
  await axios.post(`${API}/reset-password-code/`, {
        email,
        code: codigo,
        new_password: novaSenha,
      });

      showToast({ title: MESSAGES.titles.success, message: 'Senha redefinida com sucesso!', type: 'success' });
      navigation.navigate('Login');
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        showToast({ title: MESSAGES.titles.invalid, message: error.response.data.detail || 'Falha ao redefinir a senha.', type: 'error' });
      } else {
        showToast({ title: MESSAGES.titles.invalid, message: 'Falha na conexão com o servidor.', type: 'error' });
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
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.leftHeaderContent}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Feather name="arrow-left" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Redefinir Senha</Text>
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
        <Text style={styles.title}>Redefinir Senha</Text>
        <Text style={styles.subtitle}>
          Digite o e-mail, o código recebido e a nova senha.
        </Text>
      <TextInput
        style={styles.input}
        placeholder="E-mail"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Código"
        value={codigo}
        onChangeText={setCodigo}
        keyboardType="numeric"
      />
      <TextInput
        style={styles.input}
        placeholder="Nova Senha"
        value={novaSenha}
        onChangeText={setNovaSenha}
        secureTextEntry
      />
      <TextInput
        style={styles.input}
        placeholder="Confirme a Nova Senha"
        value={confirmarNovaSenha}
        onChangeText={setConfirmarNovaSenha}
        secureTextEntry
      />
      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleRedefinirSenha}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Redefinir Senha</Text>
        )}
      </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.linkText}>Voltar para o Login</Text>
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
  leftHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: width * 0.043,
  },
  backButton: {
    padding: 12,
    marginLeft: -4,
    zIndex: 1001,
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
  contentContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: width * 0.053,
    paddingBottom: height * 0.15,
    gap: height * 0.02,
  },
  title: {
    fontSize: Math.max(20, width * 0.064),
    fontWeight: 'bold',
    marginBottom: height * 0.011,
    color: '#333',
  },
  subtitle: {
    fontSize: Math.max(14, width * 0.043),
    color: '#666',
    textAlign: 'center',
    marginBottom: height * 0.046,
  },
  input: {
    width: '100%',
    height: Math.max(44, height * 0.057),
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: width * 0.04,
    paddingVertical: height * 0.017,
    marginBottom: height * 0.017,
    fontSize: Math.max(14, width * 0.043),
    fontWeight: '500',
    color: '#000000',
    textAlign: 'left',
  },
  button: {
    width: '100%',
    height: Math.max(44, height * 0.057),
    backgroundColor: '#28a745',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    marginTop: height * 0.011,
  },
  buttonDisabled: {
    backgroundColor: '#98d8ab',
  },
  buttonText: {
    color: '#fff',
    fontSize: Math.max(16, width * 0.048),
    fontWeight: 'bold',
  },
  linkText: {
    marginTop: height * 0.023,
    marginBottom: height * 0.03,
    color: '#007BFF',
    fontSize: Math.max(14, width * 0.04),
    fontFamily: 'Poppins',
    fontWeight: '500', // Adicionei peso para ficar mais visível
    textAlign: 'center',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingTop: height * 0.12, // Espaço para o header
  },
});

export default ResetPasswordScreen;