import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { StackScreenProps } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '../store/authStore';

// Reutilizamos a tipagem de navegação
type RootStackParamList = {
  Login: undefined;
  MainPage: undefined;
  AlterarSenha: undefined;
  // Adicione outras telas autenticadas aqui
};

type MainPageScreenProps = StackScreenProps<RootStackParamList, 'MainPage'>;

const MainPage: React.FC<MainPageScreenProps> = ({ navigation }) => {
  const setToken = useAuthStore((state) => state.setToken);

  const handleLogout = async () => {
    setToken(null);
    try {
      await AsyncStorage.removeItem('userToken');
      console.log('Token de usuário removido. Realizando logout.');
      // O React Navigation vai detectar a mudança de estado e
      // renderizar a tela de Login novamente (graças à lógica do _layout.tsx)
    } catch (e) {
      console.error("Failed to remove token from storage", e);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Bem-vindo ao Cirurg.IA!</Text>
      <Text style={styles.subtitle}>Você está logado.</Text>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('AlterarSenha')}
      >
        <Text style={styles.buttonText}>Alterar Senha</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.logoutButton}
        onPress={handleLogout}
      >
        <Text style={styles.logoutButtonText}>Sair</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  subtitle: {
    fontSize: 18,
    color: '#666',
    marginBottom: 40,
  },
  button: {
    backgroundColor: '#007BFF',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 8,
    marginBottom: 15,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  logoutButton: {
    borderColor: '#dc3545',
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 8,
  },
  logoutButtonText: {
    color: '#dc3545',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default MainPage;