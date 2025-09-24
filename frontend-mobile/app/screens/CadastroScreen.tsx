import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { StackScreenProps } from '@react-navigation/stack';
import axios from 'axios'; 

// Não coloque barra no final! Exemplo: 'http://172.16.208.249:8000'
const API_URL = 'http://192.168.0.21:8000';

// Define os tipos da navegação, o ideal é que esse tipo 'RootStackParamList'
// seja centralizado em um arquivo de navegação para ser reutilizado.
type RootStackParamList = {
  Login: undefined;
  Cadastro: undefined;
  // ... adicione outras telas
};

// Define o tipo das props do componente, incluindo a navegação
type CadastroScreenProps = StackScreenProps<RootStackParamList, 'Cadastro'>;

const CadastroScreen: React.FC<CadastroScreenProps> = ({ navigation }) => {
  const [nome, setNome] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [senha, setSenha] = useState<string>('');
  const [confirmarSenha, setConfirmarSenha] = useState<string>('');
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
    if (senha.length < 6) {
      Alert.alert('Erro', 'A senha deve ter no mínimo 6 caracteres.');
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
        // FastAPI normalmente retorna o erro em error.response.data.detail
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
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Cadastre-se</Text>
      
      <TextInput
        style={styles.input}
        placeholder="Nome Completo"
        value={nome}
        onChangeText={setNome}
      />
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
        placeholder="Senha"
        value={senha}
        onChangeText={setSenha}
        secureTextEntry
      />
      <TextInput
        style={styles.input}
        placeholder="Confirme a Senha"
        value={confirmarSenha}
        onChangeText={setConfirmarSenha}
        secureTextEntry
      />

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleCadastro}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Cadastrar</Text>
        )}
      </TouchableOpacity>
      
      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={styles.linkText}>Já tem uma conta? Faça login</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 30,
    color: '#333',
  },
  input: {
    width: '100%',
    height: 50,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 15,
    marginBottom: 15,
  },
  button: {
    width: '100%',
    height: 50,
    backgroundColor: '#28a745',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    marginTop: 10,
  },
  buttonDisabled: {
    backgroundColor: '#98d8ab',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  linkText: {
    marginTop: 20,
    color: '#007BFF',
  },
});

export default CadastroScreen;