import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StatusBar,
  Image,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  Dimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { StackScreenProps } from '@react-navigation/stack';
import axios from 'axios';
import { useAuthStore, AuthState } from '@/store/authStore';
import API from '@/config/api';
import MESSAGES from '../utils/messages';
import { useToast } from '../components/ToastProvider';

const logo = require('../../assets/images/Logo.png');
const { width, height } = Dimensions.get('window');

type RootStackParamList = {
  Home: undefined;
  ChangePassword: undefined;
  Login: undefined;
};

type ChangePasswordScreenProps = StackScreenProps<RootStackParamList, 'ChangePassword'>;

const ChangePasswordScreen: React.FC<ChangePasswordScreenProps> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [novaSenha, setNovaSenha] = useState<string>('');
  const [confirmarSenha, setConfirmarSenha] = useState<string>('');
  const [senhaAtual, setSenhaAtual] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const token = useAuthStore((state: AuthState) => state.token);
  const setToken = useAuthStore((state: AuthState) => state.setToken);
  const { showToast } = useToast();

  const handleAlterarSenha = async () => {
    if (!novaSenha || !confirmarSenha) {
      showToast({ title: MESSAGES.titles.invalid, message: 'Por favor, preencha todos os campos.', type: 'error' });
      return;
    }
    if (!senhaAtual) {
      showToast({ title: MESSAGES.titles.invalid, message: 'Por favor, informe sua senha atual.', type: 'error' });
      return;
    }
    if (novaSenha.length < 8) {
      showToast({ title: MESSAGES.titles.invalid, message: 'A nova senha deve ter no mínimo 8 caracteres.', type: 'error' });
      return;
    }
    if (novaSenha !== confirmarSenha) {
      showToast({ title: MESSAGES.titles.invalid, message: 'A nova senha e a confirmação não coincidem.', type: 'error' });
      return;
    }

    setLoading(true);

    // MODO TESTE: Simula alteração de senha
    setTimeout(() => {
      setLoading(false);
      Alert.alert(
        'Sucesso', 
        'Sua senha foi alterada com sucesso! Faça login novamente com sua nova senha.',
        [{ 
          text: 'OK', 
          onPress: () => {
            console.log('Limpando token e retornando ao login...');
            setToken(null); // Limpa o token para sair do estado autenticado
          }
        }]
      );
    }, 1500);

    /* MODO PRODUÇÃO: Descomente para usar com backend real
    try {
      // Backend espera { old_password, new_password }
      const response = await axios.post(`${API}/change-password/`,
        {
          old_password: senhaAtual,
          new_password: novaSenha,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      Alert.alert(
        'Sucesso', 
        'Sua senha foi alterada com sucesso! Faça login novamente com sua nova senha.',
        [{ 
          text: 'OK', 
          onPress: () => {
            setToken(null); // Limpa o token para sair do estado autenticado
          }
        }]
      );
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        showToast({ title: MESSAGES.titles.invalid, message: error.response.data.detail || 'Falha ao alterar a senha.', type: 'error' });
      } else {
        showToast({ title: MESSAGES.titles.invalid, message: 'Falha na conexão com o servidor.', type: 'error' });
      }
    } finally {
      setLoading(false);
    }
    */
  };

  const handleVoltar = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#B3DFFF', '#FFFFFF']}
        style={styles.backgroundGradient}
      />
      <StatusBar barStyle="dark-content" backgroundColor="#B3DFFF" translucent={false} />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.leftHeaderContent}>
          <TouchableOpacity style={styles.backButton} onPress={handleVoltar}>
            <Feather name="arrow-left" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Nova senha</Text>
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
        <View style={styles.contentWrapper}>
          <Text style={styles.title}>Mudar senha</Text>
          
          <View style={styles.inputContainer}>
            <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Nova senha</Text>
              <View style={styles.inputFieldContainer}>
                <Feather name="lock" size={20} color="rgb(178, 186, 193)" style={styles.inputIcon} />
                <TextInput
                  style={styles.inputText}
                  placeholder="••••••••"
                  placeholderTextColor="rgb(178, 186, 193)"
                  secureTextEntry={!showPassword}
                  value={novaSenha}
                  onChangeText={setNovaSenha}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Feather 
                    name={showPassword ? "eye" : "eye-off"} 
                    size={20} 
                    color="rgb(178, 186, 193)" 
                  />
                </TouchableOpacity>
              </View>
            </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Senha atual</Text>
                <View style={styles.inputFieldContainer}>
                  <Feather name="lock" size={20} color="rgb(178, 186, 193)" style={styles.inputIcon} />
                  <TextInput
                    style={styles.inputText}
                    placeholder="Senha atual"
                    placeholderTextColor="rgb(178, 186, 193)"
                    secureTextEntry
                    value={senhaAtual}
                    onChangeText={setSenhaAtual}
                  />
                </View>
              </View>
            
            <Text style={styles.infoText}>
              * Use no mínimo 8 caracteres com letras, números e símbolos.
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Confirmar senha</Text>
              <View style={styles.inputFieldContainer}>
                <Feather name="lock" size={20} color="rgb(178, 186, 193)" style={styles.inputIcon} />
                <TextInput
                  style={styles.inputText}
                  placeholder="••••••••"
                  placeholderTextColor="rgb(178, 186, 193)"
                  secureTextEntry={!showConfirmPassword}
                  value={confirmarSenha}
                  onChangeText={setConfirmarSenha}
                />
                <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                  <Feather 
                    name={showConfirmPassword ? "eye" : "eye-off"} 
                    size={20} 
                    color="rgb(178, 186, 193)" 
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

          <TouchableOpacity 
            style={[styles.sendButton, loading && styles.sendButtonDisabled]}
            onPress={handleAlterarSenha}
            disabled={loading}
          >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.sendButtonText}>Mudar senha</Text>
              )}
          </TouchableOpacity>
        </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Fixed bottom action so the button is always visible */}
  <View style={[styles.bottomBar, { bottom: (insets.bottom || 0) + 12 }]} pointerEvents={loading ? 'none' : 'auto'}>
        <TouchableOpacity 
          style={[styles.bottomAction, loading && styles.sendButtonDisabled]}
          onPress={handleAlterarSenha}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.bottomActionText}>Mudar senha</Text>
          )}
        </TouchableOpacity>
      </View>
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
    paddingHorizontal: width * 0.088,
    gap: height * 0.03,
    alignItems: 'center',
  },
  contentWrapper: {
    width: '100%',
    flexDirection: 'column',
    gap: 16,
    alignItems: 'flex-start',
  },
  title: {
    fontSize: Math.max(18, width * 0.055),
    fontWeight: '600',
    color: 'rgb(74, 80, 85)',
    textAlign: 'center',
    fontFamily: 'Poppins',
    marginBottom: height * 0.01,
    alignSelf: 'center',
  },
  inputContainer: {
    width: '100%',
    flexDirection: 'column',
    gap: 12,
    alignItems: 'flex-start',
  },
  inputGroup: {
    width: '100%',
    flexDirection: 'column',
    gap: 2,
    alignItems: 'flex-start',
    marginBottom: 2,
  },
  inputLabel: {
    width: 336,
    height: 19,
    fontSize: 16,
    fontWeight: '500',
    color: 'rgb(33, 22, 17)',
    textAlign: 'left',
    fontFamily: 'Inter',
    marginBottom: 2,
  },
  inputField: {
    width: 336,
    height: 44,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C7C7CC',
    borderRadius: 12,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  inputFieldContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    height: 44,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#8E8E93',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  inputText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#000000',
    textAlign: 'left',
    paddingTop: 0,
    paddingBottom: 0,
    margin: 0,
    height: 20, 
    fontFamily: 'Poppins',
  },
  inputLine: {
    width: '100%',
    height: 2,
    backgroundColor: 'rgb(178, 186, 193)',
    marginTop: 8,
  },
  infoText: {
    fontSize: 12,
    color: '#5FBDFF',
    fontFamily: 'Poppins',
    fontWeight: '400',
    marginTop: 0,
    marginBottom: 4,
    lineHeight: 16,
  },
  button: {
    backgroundColor: 'rgb(33, 22, 17)',
    borderRadius: 30,
    height: 55,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 32,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: 'Poppins',
    fontWeight: '600',
  },
  sendButton: {
    height: Math.max(44, height * 0.055),
    backgroundColor: '#5FBDFF',
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: width * 0.043,
    marginTop: height * 0.03,
    width: '100%',
  },
  sendButtonDisabled: {
    backgroundColor: '#B3DFFF',
  },
  sendButtonText: {
    fontSize: Math.max(17, width * 0.045),
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    fontFamily: 'Inter',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingTop: height * 0.12,
    paddingBottom: height * 0.15,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    zIndex: 2000,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  bottomAction: {
    width: '100%',
    maxWidth: 420,
    height: Math.max(48, height * 0.065),
    backgroundColor: '#5FBDFF',
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
  },
  bottomActionText: {
    fontSize: Math.max(17, width * 0.045),
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
});

export default ChangePasswordScreen;