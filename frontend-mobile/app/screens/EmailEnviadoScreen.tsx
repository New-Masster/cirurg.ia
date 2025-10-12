import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  StatusBar as RNStatusBar,
  Dimensions,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';

// Verifique e ajuste os caminhos das imagens
const logo = require('../../assets/images/Logo.png');
const mail = require('../../assets/images/Mail.png');

const { width, height } = Dimensions.get('window');

// Tipagem para as rotas
interface RouteParams {
  email: string;
}

export default function EmailEnviadoScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { email } = (route.params as RouteParams) || { email: 'exemplo@email.com' };

  const handleReenviarEmail = () => {
    // Implemente a lógica de reenviar o e-mail
    console.log('Reenviando e-mail para:', email);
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
          <Text style={styles.headerTitle}>Verifique seu e-mail</Text>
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
          {/* Main Content */}
          <View style={styles.content}>
            <Image source={logo} style={styles.logo} resizeMode="contain" />
            <Image source={mail} style={styles.mailIcon} resizeMode="contain" />
            
            <View style={styles.textGroup}>
              <Text style={styles.mainText}>Enviamos um link de confirmação para:</Text>
              <Text style={styles.emailText}>{email}</Text>
              <Text style={styles.instructionText}>
                Por favor, verifique sua caixa de entrada e clique no link para ativar sua conta.
              </Text>
            </View>

            <TouchableOpacity style={styles.button} onPress={handleReenviarEmail}>
              <Text style={styles.buttonText}>Reenviar e-mail</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  mailIcon: {
    alignSelf: 'center',
    width: Math.min(160, width * 0.43),
    height: Math.min(160, width * 0.43), 
    marginBottom: height * 0.046,
  },
  textGroup: {
    alignItems: 'center',
    marginBottom: height * 0.05,
    paddingHorizontal: width * 0.06,
  },
  mainText: {
    fontSize: Math.max(14, width * 0.043),
    color: '#000',
    textAlign: 'center',
  },
  emailText: {
    fontSize: Math.max(16, width * 0.048),
    fontWeight: 'bold',
    color: '#4A5055',
    marginVertical: height * 0.011,
  },
  instructionText: {
    fontSize: Math.max(14, width * 0.043),
    color: '#000',
    textAlign: 'center',
    lineHeight: Math.max(20, width * 0.065),
    marginTop: height * 0.011,
    paddingHorizontal: width * 0.02,
  },
  button: {
    borderColor: '#5FBDFF',
    borderWidth: 2,
    borderRadius: 12,
    paddingVertical: height * 0.014,
    paddingHorizontal: width * 0.08,
    minWidth: Math.min(200, width * 0.53),
    alignSelf: 'center',
    justifyContent: 'center', 
    alignItems: 'center', 
  },
  buttonText: {
    color: '#7B66FF', 
    fontSize: Math.max(14, width * 0.043),
    fontWeight: '500',
    textAlign: 'center',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingTop: height * 0.12, // Espaço para o header
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: width * 0.053,
    paddingBottom: height * 0.18,
    minHeight: height * 0.8,
  },
});