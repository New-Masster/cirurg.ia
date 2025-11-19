import React from 'react';
import axios from 'axios';
import { useAuthStore } from '@/store/authStore';
import API from '@/config/api';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Image, Alert } from 'react-native';
import MESSAGES from '../utils/messages';
import { useToast } from '../components/ToastProvider';
import { useSafeAreaInsets , SafeAreaView } from 'react-native-safe-area-context';

import { StackScreenProps } from '@react-navigation/stack';
import { Feather } from '@expo/vector-icons';

const returnIcon = require('../../assets/images/Return.png');

type RootStackParamList = {
  ResetPasswordStep2: undefined;
};

type Props = StackScreenProps<RootStackParamList, 'ResetPasswordStep2'>;

const ResetPasswordStep2Screen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);
  const [current, setCurrent] = React.useState('');
  const [nova, setNova] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [showCurrent, setShowCurrent] = React.useState(false);
  const [showNova, setShowNova] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const token = useAuthStore((s: any) => s.token);
  const setToken = useAuthStore((s: any) => s.setToken);
  const [loading, setLoading] = React.useState(false);
  const { showToast } = useToast();

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.headerRow, { paddingTop: headerTop, paddingHorizontal: 20, minHeight: headerTop + 44 }]}> 
        <TouchableOpacity accessibilityLabel="Voltar" style={[styles.backButton, { position: 'absolute', left: 20, top: headerTop }]} onPress={() => navigation.goBack()}>
          <Image source={returnIcon} style={styles.backImage} />
        </TouchableOpacity>
          <View style={[styles.headerTitleWrap, { height: 44, top: headerTop }]} pointerEvents="none">
            <Text style={styles.title}>Senha</Text>
          </View>
        <View style={styles.headerRightPlaceholder} />
      </View>
  <ScrollView contentContainerStyle={[styles.content, { paddingTop: 12 }]} showsVerticalScrollIndicator={false}>

        <View style={styles.frame}>
          <Text style={styles.header}>Mudar senha</Text>

          <View style={styles.inputBlock}>
            <Text style={styles.label}>Senha atual</Text>
            <View style={styles.inputRow}>
              <Feather name="lock" size={20} color="rgb(136,136,143)" style={{ marginRight: 8 }} />
              <TextInput
                value={current}
                onChangeText={setCurrent}
                secureTextEntry={!showCurrent}
                placeholder="********"
                placeholderTextColor="rgba(34,34,34,0.25)"
                style={styles.input}
              />
              <TouchableOpacity onPress={() => setShowCurrent(!showCurrent)} style={styles.eyeButton}>
                <Feather name={showCurrent ? 'eye' : 'eye-off'} size={20} color="rgb(136,136,143)" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputBlock}>
            <Text style={styles.label}>Nova senha</Text>
            <View style={styles.inputRow}>
              <Feather name="lock" size={20} color="rgb(136,136,143)" style={{ marginRight: 8 }} />
              <TextInput
                value={nova}
                onChangeText={setNova}
                secureTextEntry={!showNova}
                placeholder="********"
                placeholderTextColor="rgba(34,34,34,0.25)"
                style={styles.input}
              />
              <TouchableOpacity onPress={() => setShowNova(!showNova)} style={styles.eyeButton}>
                <Feather name={showNova ? 'eye' : 'eye-off'} size={20} color="rgb(136,136,143)" />
              </TouchableOpacity>
            </View>
            <Text style={styles.hint}><Text style={{color: 'rgb(95,189,255)'}}>*</Text> Use no mínimo 8 caracteres com letras, números e símbolos.</Text>
          </View>

          <View style={styles.inputBlock}>
            <Text style={styles.label}>Confirmar senha</Text>
            <View style={styles.inputRow}>
              <Feather name="lock" size={20} color="rgb(136,136,143)" style={{ marginRight: 8 }} />
              <TextInput
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry={!showConfirm}
                placeholder="********"
                placeholderTextColor="rgba(34,34,34,0.25)"
                style={styles.input}
              />
              <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)} style={styles.eyeButton}>
                <Feather name={showConfirm ? 'eye' : 'eye-off'} size={20} color="rgb(136,136,143)" />
              </TouchableOpacity>
            </View>
          </View>

        </View>

          <View style={[styles.actionsRow, { justifyContent: 'center' }]}>
            <View style={[styles.saveButtonWrap, { alignItems: 'center' }]}> 
              <TouchableOpacity
                style={[styles.saveButtonInner, loading && { opacity: 0.6 }]}
                onPress={async () => {
                  // Validações básicas
                  if (!current || !nova || !confirm) {
                    return showToast({ title: MESSAGES.titles.invalid, message: 'Preencha todos os campos.', type: 'error' });
                  }
                  if (nova.length < 8) {
                    return showToast({ title: MESSAGES.titles.invalid, message: 'A nova senha deve ter no mínimo 8 caracteres.', type: 'error' });
                  }
                  if (nova !== confirm) {
                    return showToast({ title: MESSAGES.titles.invalid, message: 'A confirmação não confere com a nova senha.', type: 'error' });
                  }
                  try {
                    setLoading(true);
                    if (!token) throw new Error('Usuário não autenticado');
                    await axios.post(`${API}/change-password/`, { old_password: current, new_password: nova }, { headers: { Authorization: `Bearer ${token}` }, timeout: 10000 });
                    Alert.alert('Sucesso', 'Senha alterada com sucesso. Faça login novamente.', [{ text: 'OK', onPress: () => { setToken && setToken(null); } }]);
                  } catch (err: any) {
                    console.warn('Erro ao alterar senha:', err);
                    if (axios.isAxiosError(err) && err.response) {
                      showToast({ title: MESSAGES.titles.invalid, message: err.response.data.detail || 'Falha ao alterar a senha.', type: 'error' });
                    } else {
                      showToast({ title: MESSAGES.titles.invalid, message: `Falha na conexão: ${err?.message || err}`, type: 'error' });
                    }
                  } finally {
                    setLoading(false);
                  }
                }}
                disabled={loading}
              >
                <Text style={styles.saveButtonText}>{loading ? '...' : 'Salvar'}</Text>
              </TouchableOpacity>
            </View>
          </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgb(255,255,255)'
},
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40
},
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 4,
    marginBottom: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backImage: {
    width: 35,
    height: 35,
    resizeMode: 'contain'
  },
  headerTitleWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: 'rgb(74,80,85)',
    textAlign: 'center'
  },
  headerRightPlaceholder: { width: 44, height: 44 },
  frame: {
    width: '100%',
    maxWidth: 336,
    alignSelf: 'center',
    marginTop: 8
},
  header: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgb(74,80,85)',
    marginBottom: 16
},
  inputBlock: {
    marginBottom: 24
},
  label: {
    fontSize: 16,
    fontFamily: 'Inter',
    color: 'rgb(33,22,17)',
    marginBottom: 8
},
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center', borderWidth: 1,
    borderColor: 'rgb(196,196,196)',
    borderRadius: 12, paddingHorizontal: 12,
    backgroundColor: '#fff', height: 56
},
  icon: {
    fontSize: 18,
    marginRight: 8,
    color: 'rgb(136,136,143)'
},
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: 'rgb(33,22,17)'
},
  eyeButton: {
    paddingLeft: 8
},
  hint: {
    color: 'rgb(95,189,255)',
    marginTop: 8, fontSize: 14
},
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  saveButtonWrap: {
    flex: 1,
    alignItems: 'flex-end',
  },
  saveButtonInner: {
    backgroundColor: 'rgb(95,189,255)',
    paddingHorizontal: 36,
    height: 40,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center'
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  },
});

export default ResetPasswordStep2Screen;
