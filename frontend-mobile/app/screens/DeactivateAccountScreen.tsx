import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  Dimensions,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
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

  const handleDelete = () => {
    // Aqui você integraria com o backend para deletar a conta.
    // Por enquanto apenas mostra um alerta e volta.
    if (!password) {
      Alert.alert('Campo vazio', 'Digite sua senha para confirmar a ação.');
      return;
    }

    Alert.alert(
      'Confirmar exclusão',
      'Tem certeza que deseja deletar sua conta? Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Deletar',
          style: 'destructive',
          onPress: () => {
            // TODO: chamar API de exclusão.
            navigation.popToTop();
          },
        },
      ]
    );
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
            <Text style={styles.cardTitle}>Deletar usuário</Text>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeButton}>
              <Text style={styles.closeX}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.warningIconWrap}>
            {/* show svg without surrounding circle and slightly larger */}
            <Image source={svg2Icon} style={styles.warningIconImageNoCircle} />
          </View>

          <Text style={styles.description}>
            Tem certeza que deseja excluir sua conta? Para deletar conta digite sua senha:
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
              <TouchableOpacity style={styles.deleteButtonInner} onPress={handleDelete}>
                <Text style={styles.deleteButtonText}>Deletar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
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
