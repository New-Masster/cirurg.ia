import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  StatusBar as RNStatusBar, 
  ScrollView, 
  Image,
  TextInput,
  Dimensions,
  Platform,
  TouchableWithoutFeedback,
 Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BlurView } from 'expo-blur';
import { StackScreenProps } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore, AuthState } from '@/store/authStore';
import FilterScreen from './FilterScreen';

const { width } = Dimensions.get('window');

// Ícones da pesquisa
const lupaIcon = require('../../assets/images/Lupa.png');
const filterIcon = require('../../assets/images/SVG.png');
const cameraIcon = require('../../assets/images/Câmera.png');

// Ícones da navegação
const navCasaIcon = require('../../assets/images/Nav-casa.png');
const navCasaSelectedIcon = require('../../assets/images/Nav-casa selecionado.png');
const instrumentoIcon = require('../../assets/images/Instrumento.png');
const instrumentoSelectedIcon = require('../../assets/images/Instrumento selecionado.png');
const quizIcon = require('../../assets/images/Quiz.png');
const settingsIcon = require('../../assets/images/Settings.png');
// Imagens dos instrumentos
const tesouraMetzenbaumImg = require('../../assets/images/Tesoura Metzenbaum1.png');
const pinçaCrileImg = require('../../assets/images/Pinça Crile1.png');
const pinçaBackhausImg = require('../../assets/images/Pinça Backhaus1.png');
const pinçaAnatomicaImg = require('../../assets/images/Pinça Anatômica1.png');

// Reutilizamos a tipagem de navegação
type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  Instruments: undefined;
  InstrumentNotFound: undefined;
  Settings: undefined;
  ChangePassword: undefined;
  CameraSearch: undefined;
  Quiz: undefined;
  // Adicione outras telas autenticadas aqui
};

type InstrumentsScreenProps = StackScreenProps<RootStackParamList, 'Instruments'>;

const InstrumentsScreen: React.FC<InstrumentsScreenProps> = ({ navigation }) => {
  const setToken = useAuthStore((state: AuthState) => state.setToken);
  const [showFilter, setShowFilter] = useState(false);

  const setUser = useAuthStore((s: any) => s.setUser);
  const handleLogout = async () => {
    await setToken(null);
    try {
      if (setUser) await setUser(null);
      console.log('Token de usuário removido. Realizando logout.');
    } catch (e) {
      console.error("Failed to clear user data", e);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <RNStatusBar barStyle="dark-content" backgroundColor="#FFFFFF" translucent={false} />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        {/* Header com título */}
        <View style={styles.header}>
          <Text style={styles.mainTitle}>Lista de instrumentos</Text>
        </View>

        {/* Pesquisar instrumento */}
        <View style={styles.searchSection}>
          <View style={styles.searchRow}>
            <View style={styles.searchContainer}>
              <Image source={lupaIcon} style={styles.lupaIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Pesquisar instrumento"
                placeholderTextColor="rgb(136, 136, 143)"
              />
              <TouchableOpacity onPress={() => setShowFilter(true)} style={{ padding: 4 }}>
                <Image source={filterIcon} style={styles.filterIcon} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity 
              style={styles.cameraButton}
              onPress={() => navigation.navigate('CameraSearch')}
            >
              <Image source={cameraIcon} style={styles.cameraIconImage} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Lista de Instrumentos */}
        <View style={styles.instrumentsContainer}>
          <TouchableOpacity style={styles.instrumentCard} onPress={() => navigation.navigate('InstrumentDetail', { name: 'Tesoura Metzenbaum' })}>
            <View style={styles.instrumentContent}>
                <Image source={tesouraMetzenbaumImg} style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Tesoura Metzenbaum</Text>
                <Text style={styles.instrumentDescription}>Tesoura mais delicada, usada para dissecção e corte de tecidos moles e delicados.</Text>
              </View>
            </View>
            <View style={styles.instrumentDivider} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.instrumentCard} onPress={() => navigation.navigate('InstrumentNotFound')}>
            <View style={styles.instrumentContent}>
                <Image source={tesouraMetzenbaumImg} style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Tesoura Metzenbaum</Text>
                <Text style={styles.instrumentDescription}>Tesoura mais delicada, usada para dissecção e corte de tecidos moles e delicados.</Text>
              </View>
            </View>
            <View style={styles.instrumentDivider} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.instrumentCard}>
            <View style={styles.instrumentContent}>
                <Image source={pinçaCrileImg} style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Pinça Crile</Text>
                <Text style={styles.instrumentDescription}>Pinça de tamanho médio, usada para pinçar vasos de médio calibre. Possui ranhuras em toda a sua extensão.</Text>
              </View>
            </View>
            <View style={styles.instrumentDivider} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.instrumentCard}>
            <View style={styles.instrumentContent}>
              <Image source={pinçaCrileImg} style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Pinça Crile</Text>
                <Text style={styles.instrumentDescription}>Pinça de tamanho médio, usada para pinçar vasos de médio calibre. Possui ranhuras em toda a sua extensão.</Text>
              </View>
            </View>
            <View style={styles.instrumentDivider} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.instrumentCard}>
            <View style={styles.instrumentContent}>
                <Image source={pinçaBackhausImg} style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Pinça Backhaus</Text>
                <Text style={styles.instrumentDescription}>Pinça linha usada para fixar campos cirúrgicos estéreis. Também chamada de pinça de campo.</Text>
              </View>
            </View>
            <View style={styles.instrumentDivider} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.instrumentCard}>
            <View style={styles.instrumentContent}>
              <Image source={pinçaBackhausImg} style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Pinça Backhaus</Text>
                <Text style={styles.instrumentDescription}>Pinça linha usada para fixar campos cirúrgicos estéreis. Também chamada de pinça de campo.</Text>
              </View>
            </View>
            <View style={styles.instrumentDivider} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.instrumentCard}>
            <View style={styles.instrumentContent}>
                <Image source={pinçaAnatomicaImg} style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Pinça anatômica</Text>
                <Text style={styles.instrumentDescription}>Usada para manusear tecidos delicados sem traumatismo, auxiliar na exposição e na sutura. Não tem dentes.</Text>
              </View>
            </View>
            <View style={styles.instrumentDivider} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.instrumentCard}>
            <View style={styles.instrumentContent}>
              <Image source={pinçaAnatomicaImg} style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Pinça anatômica</Text>
                <Text style={styles.instrumentDescription}>Usada para manusear tecidos delicados sem traumatismo, auxiliar na exposição e na sutura. Não tem dentes.</Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* Botão temporário de logout - removeremos depois */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.logoutButtonText}>Sair (Temporário)</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Bottom Navigation */}
      <Modal visible={showFilter} animationType="slide" transparent>
        <BlurView intensity={80} tint="light" style={{ flex: 1 }}>
          <TouchableWithoutFeedback onPress={() => setShowFilter(false)}>
            <View style={{ flex: 1, justifyContent: 'flex-end' }}>
              {/* prevent closing when tapping inside the sheet */}
              <TouchableWithoutFeedback onPress={() => {}}>
                <View style={styles.sheetContainer}>
                  <FilterScreen
                    onClose={() => setShowFilter(false)}
                    onApply={() => setShowFilter(false)}
                    onClear={() => {
                      /* optional: could reset filters in parent */
                    }}
                  />
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </BlurView>
      </Modal>
        <View style={styles.bottomNav}>
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => navigation.reset({
            index: 0,
            routes: [{ name: 'Home' }],
          })}
        >
          <Image source={navCasaIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem}>
          <Image source={instrumentoSelectedIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Quiz')}>
          <Image source={quizIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => navigation.navigate('Settings')}
        >
          <Image source={settingsIcon} style={styles.navIcon} />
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
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    alignItems: 'center',
  },
  mainTitle: {
    fontSize: 20,
    color: 'rgb(74, 80, 85)',
    fontWeight: '500',
    fontFamily: 'Poppins',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgb(74, 80, 85)',
    fontFamily: 'Poppins',
    marginBottom: 16,
    marginTop: 20,
  },
  searchSection: {
    marginBottom: 10,
    marginTop: 20,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#5FBDFF10',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#4A5055',
    fontFamily: 'Poppins',
    fontWeight: '600',
    paddingVertical: 0,
  },
  lupaIcon: {
    width: 30,
    height: 30,
    resizeMode: 'contain',
  },
  filterIcon: {
    width: 24,
    height: 24,
    resizeMode: 'contain',
    marginLeft: 8,
  },
  cameraIconImage: {
    width: 50,
    height: 50,
    resizeMode: 'contain',
  },
  cameraButton: {
    width: 44,
    height: 44,
    backgroundColor: 'rgb(255, 255, 255)',
    borderRadius: 12,
    borderWidth: 0,
    borderColor: 'rgb(216, 216, 218)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  instrumentsContainer: {
    gap: 0,
    paddingBottom: 20,
  },
  instrumentCard: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'column',
  },
  instrumentContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 0,
  },
  instrumentImage: {
    width: 60,
    height: 60,
    backgroundColor: 'rgb(255, 255, 255)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  instrumentInfo: {
    flex: 1,
  },
  instrumentTitle: {
    fontSize: 16,
    fontWeight: '400',
    color: 'rgb(74, 80, 85)',
    fontFamily: 'Poppins',
    marginBottom: 0,
  },
  instrumentDescription: {
    fontSize: 12,
    fontWeight: '400',
    color: 'rgb(111, 121, 128)',
    fontFamily: 'Poppins',
    lineHeight: 18,
  },
  instrumentDivider: {
    height: 1,
    backgroundColor: 'rgb(60, 60, 67)',
    width: '100%',
    opacity: 0.1,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgb(255, 255, 255)',
    paddingHorizontal: 24,
    borderTopColor: 'rgb(95, 189, 255)',
    marginTop: 'auto',
    gap: 46,
  },
  navItem: {
    padding: 8,
  },
  navIcon: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
  },
  logoutButton: {
    backgroundColor: '#dc3545',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 8,
    marginBottom: 20,
    alignSelf: 'center',
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  sheetContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: 480,
    maxHeight: '75%',
    shadowColor: 'rgba(0,0,0,0.25)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 70,
    elevation: 10,
    paddingTop: 8,
  },
});

export default InstrumentsScreen;