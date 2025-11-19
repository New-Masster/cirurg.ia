import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Dimensions,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import axios from 'axios';
import { useAuthStore } from '@/store/authStore';
import API from '@/config/api';
import MESSAGES from '../utils/messages';
import { useToast } from '../components/ToastProvider';
import { StackScreenProps } from '@react-navigation/stack';
import { Feather } from '@expo/vector-icons';

type RootStackParamList = {
  DeactivateAccount: undefined;
};

type Props = StackScreenProps<RootStackParamList, 'DeactivateAccount'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const returnIcon = require('../../assets/images/Return.png');
const svg2Icon = require('../../assets/images/SVG2.png');

const DeactivateAccountScreen: React.FC<Props> = ({ navigation }) => {
  const [password, setPassword] = useState('');
  const insets = useSafeAreaInsets();
    const headerTop = Math.max(8, insets.top + 6);
    const [showPassword, setShowPassword] = useState(false);
  const token = useAuthStore((s: any) => s.token);
  const setToken = useAuthStore((s: any) => s.setToken);
  const [loading, setLoading] = useState(false);
    const [confirmVisible, setConfirmVisible] = useState(false);
    const { showToast } = useToast();

  const handleDeactivate = () => {
    if (!password) {
      showToast({ title: 'Campo vazio', message: 'Digite sua senha para confirmar a ação.', type: 'error' });
      return;
    }

    // show our custom confirmation modal instead of Alert
    setConfirmVisible(true);
  };

  const confirmDeactivate = async () => {
    try {
      setLoading(true);
      if (!token) throw new Error('Usuário não autenticado');
      const res = await axios.post(`${API}/users/me/deactivate`, { password }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setConfirmVisible(false);
      // show success then logout: clear token and let AppLayout switch to login stack
      Alert.alert('Conta desativada', 'Sua conta foi desativada com sucesso. Você será redirecionado para o login.', [
        { text: 'OK', onPress: () => {
          setToken && setToken(null);
        } }
      ]);
    } catch (err: any) {
      console.warn('Falha ao desativar conta', err);
      if (axios.isAxiosError(err) && err.response) {
        showToast({ title: MESSAGES.titles.invalid, message: err.response.data.detail || 'Falha ao desativar a conta.', type: 'error' });
      } else {
        showToast({ title: MESSAGES.titles.invalid, message: 'Falha ao conectar com o servidor.', type: 'error' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.headerRow, { paddingTop: headerTop, paddingHorizontal: 20, minHeight: headerTop + 44 }]}> 
        <TouchableOpacity accessibilityLabel="Voltar" style={[styles.backButton, { position: 'absolute', left: 20, top: headerTop }]} onPress={() => navigation.goBack()}>
          <Image source={returnIcon} style={styles.backImage} />
        </TouchableOpacity>
            <View style={[styles.headerTitleWrap, { height: 44, top: headerTop }]} pointerEvents="none">
            <Text style={styles.title} numberOfLines={1} ellipsizeMode="tail">Desativar conta</Text>
          </View>
        <View style={styles.headerRightPlaceholder} />
      </View>
  <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: 12 }]} keyboardShouldPersistTaps="handled">

        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Desativar conta</Text>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeButton}>
              <Text style={styles.closeX}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.warningIconWrap}>
            {/* show svg without surrounding circle and slightly larger */}
            <Image source={svg2Icon} style={styles.warningIconImageNoCircle} />
          </View>

          <Text style={styles.description}>
            Tem certeza que deseja desativar sua conta? Uma vez desativada, não é possível ativá-la novamente. Para desativar digite sua senha:
          </Text>

          <View style={styles.inputWrapper}>
            <View style={styles.inputBox}>
              <Feather name="lock" size={20} color="rgb(136,136,143)" style={{ marginRight: 8 }} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Senha"
                secureTextEntry={!showPassword}
                style={styles.inputField}
                placeholderTextColor="#999"
              />
              <TouchableOpacity style={styles.inputEye} onPress={() => setShowPassword(!showPassword)}>
                <Feather name={showPassword ? 'eye' : 'eye-off'} size={20} color="rgb(136,136,143)" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.cancelTextWrap} onPress={() => navigation.goBack()}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>

            <View style={styles.deleteButton}>
              <TouchableOpacity
                style={[styles.deleteButtonInner, loading && { opacity: 0.6 }]}
                onPress={handleDeactivate}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel="Desativar conta"
                testID="deactivate-button"
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.deleteButtonText}>Desativar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
      {/* Confirmation modal */}
      <Modal
        visible={confirmVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Confirmar desativação</Text>
            <Text style={styles.modalText}>Tem certeza que deseja desativar sua conta? Esta ação é irreversível.</Text>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setConfirmVisible(false)} disabled={loading}>
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalConfirm, loading && { opacity: 0.7 }]} onPress={confirmDeactivate} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.modalConfirmText}>Desativar</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const CARD_MAX_WIDTH = 336;
const HORIZONTAL_PADDING = 20;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: {
    alignItems: 'center',
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingTop: 16,
    paddingBottom: 32,
  },
  header: {
    fontFamily: 'Poppins',
    fontSize: 20,
    fontWeight: '600',
    color: 'rgb(74,80,85)',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: 'rgb(34,34,34)',
    marginBottom: 8,
  },
  modalText: {
    fontSize: 14,
    color: 'rgb(66,66,66)',
    textAlign: 'center',
    marginBottom: 18,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 12,
  },
  modalCancel: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    color: '#111827',
    fontWeight: '600',
  },
  modalConfirm: {
    flex: 1,
    backgroundColor: 'rgb(208,46,46)',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmText: {
    color: '#fff',
    fontWeight: '700',
  },
  card: {
    width: Math.min(CARD_MAX_WIDTH, SCREEN_WIDTH - HORIZONTAL_PADDING * 2),
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: 'rgba(0,0,0,0.25)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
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
    alignItems: 'center',
    justifyContent: 'center'
},
  backImage: {
    width: 35,
    height: 35,
    resizeMode: 'contain'
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'rgb(74,80,85)',
    textAlign: 'center',
    fontFamily: 'Poppins'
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
    fontWeight: '700',
    color: 'rgb(74,80,85)',
    textAlign: 'center',
    fontFamily: 'Poppins'
  },
  headerRightPlaceholder: { width: 44, height: 44 },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardTitle: {
    fontFamily: 'Poppins',
    fontSize: 18,
    fontWeight: '500',
    color: 'rgb(0,0,0)',
  },
  iconBox: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  closeButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeX: {
    fontSize: 20,
    color: 'rgb(34,34,34)'
  },
  warningIconWrap: {
    alignItems: 'center',
    marginVertical: 8,
  },
  warningIconImageNoCircle: {
    width: 92,
    height: 92,
    resizeMode: 'contain',
    marginVertical: 8,
  },
  description: {
    fontFamily: 'Poppins',
    fontSize: 16,
    fontWeight: '400',
    color: 'rgb(0,0,0)',
    marginBottom: 16,
  },
  inputWrapper: {
    marginBottom: 16,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 56,
    shadowColor: 'rgba(0,0,0,0.08)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  inputIcon: {
    fontSize: 18,
    marginRight: 12,
  },
  inputField: {
    flex: 1,
    fontSize: 14,
    color: 'rgb(30,30,30)'
  },
  inputEye: {
    marginLeft: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  cancelTextWrap: {
    flex: 1,
    alignItems: 'flex-start',
  },
  cancelText: {
    color: 'rgb(208,46,46)',
    fontSize: 16,
    fontWeight: '500'
  },
  deleteButton: {
    flex: 1,
    alignItems: 'flex-end',
  },
  deleteButtonInner: {
    backgroundColor: 'rgb(208,46,46)',
    paddingHorizontal: 36,
    height: 40,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center'
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  },
});

export default DeactivateAccountScreen;
