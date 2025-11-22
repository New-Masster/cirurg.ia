import React, { useState, useEffect } from 'react';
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
  Modal,
  ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import API from '@/config/api';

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
  const [instruments, setInstruments] = useState<any[]>([]);
  const [searchText, setSearchText] = useState<string>('');
  const [filteredInstruments, setFilteredInstruments] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const resp = await fetch(`${API}/instruments`);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        if (mounted) setInstruments(Array.isArray(data) ? data : []);
      } catch (e: any) {
        console.warn('Failed to load instruments', e);
        if (mounted) setError(e.message || 'Erro ao carregar instrumentos');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false };
  }, []);

  // Limpa filtros quando o campo de busca fica vazio
  useEffect(() => {
    if (searchText.trim() === '') setFilteredInstruments([]);
  }, [searchText]);

  const handleSearch = () => {
    const q = (searchText || '').trim().toLowerCase();
    if (!q) {
      setFilteredInstruments([]);
      return;
    }

    const results = instruments.filter((inst) => {
      const name = (inst.name || inst.title || '').toString().toLowerCase();
      const resume = (inst.resume || inst.instrument_resume || inst.description || '').toString().toLowerCase();
      const types = Array.isArray(inst.types) ? inst.types.join(' ').toLowerCase() : (inst.types || '').toString().toLowerCase();
      const application = (inst.application || '').toString().toLowerCase();
      return name.includes(q) || resume.includes(q) || types.includes(q) || application.includes(q);
    });

    setFilteredInstruments(results);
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
              <TouchableOpacity onPress={handleSearch} style={{ paddingRight: 8 }}>
                <Image source={lupaIcon} style={styles.lupaIcon} />
              </TouchableOpacity>
              <TextInput
                style={styles.searchInput}
                placeholder="Pesquisar instrumento"
                placeholderTextColor="rgb(136, 136, 143)"
                value={searchText}
                onChangeText={setSearchText}
                onSubmitEditing={handleSearch}
                returnKeyType="search"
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

        {/* Lista de Instrumentos (carregada da API) */}
        <View style={styles.instrumentsContainer}>
          {loading ? (
            <View style={{ paddingVertical: 40, alignItems: 'center' }}>
              <ActivityIndicator size="large" color="#5FBDFF" />
            </View>
          ) : error ? (
            <View style={{ paddingVertical: 20 }}>
              <Text style={{ color: '#B00020', textAlign: 'center' }}>{error}</Text>
            </View>
          ) : (
            (filteredInstruments.length > 0 ? filteredInstruments : instruments).map((inst) => {
              const id = inst.id ?? inst.instrument_id ?? inst._id ?? null;
              const title = inst.name ?? inst.title ?? 'Instrumento';
              const resume = inst.resume ?? inst.instrument_resume ?? inst.description ?? '';
              // photo may be absolute URL or an API photo endpoint; prefer the instrument.photo field
              const photoUri = inst.photo ?? inst.instrument_photo ?? (id ? `${API}/instruments/${id}/photo` : null);
              const recent = Array.isArray(inst.recent_scans) ? inst.recent_scans : [];

              return (
                <TouchableOpacity
                  key={id ?? title}
                  style={styles.instrumentCard}
                  onPress={() => {
                    // Mirror HomeScreen behavior for history items:
                    // - if we have an id, navigate with id (detail screen will fetch fresh data)
                    // - else if we have a name, navigate by name + description
                    // - otherwise show InstrumentNotFound with the image
                    // collect extra fields to pass to detail so it can render immediately
                    const paramsToPass: any = {
                      id: id ? String(id) : undefined,
                      name: title || undefined,
                      description: resume || undefined,
                      resume: inst.resume ?? inst.instrument_resume ?? inst.description ?? undefined,
                      photo: photoUri ?? undefined,
                      main_functions: inst.main_functions ?? undefined,
                      types: inst.types ?? undefined,
                      application: inst.application ?? undefined,
                      blade_and_usage: inst.blade_and_usage ?? undefined,
                      similars: inst.similars ?? undefined,
                    };

                    if (id) {
                      navigation.navigate('InstrumentDetail', paramsToPass);
                      return;
                    }
                    if (title) {
                      navigation.navigate('InstrumentDetail', paramsToPass);
                      return;
                    }
                    navigation.navigate('InstrumentNotFound', { imageUri: photoUri ?? undefined });
                  }}
                >
                  <View style={styles.instrumentContent}>
                    <Image source={photoUri ? { uri: photoUri } : tesouraMetzenbaumImg} style={styles.instrumentImage} />
                    <View style={styles.instrumentInfo}>
                      <Text style={styles.instrumentTitle}>{title}</Text>
                      <Text numberOfLines={2} style={styles.instrumentDescription}>{resume}</Text>
                    </View>
                  </View>

                  {/* Recent scans thumbnails */}
                  {recent.length > 0 && (
                    <View style={styles.thumbnailsRow}>
                      {recent.slice(0,3).map((scan: any) => (
                        <Image
                          key={scan.id ?? scan.scan_id ?? scan.created_at}
                          source={scan.instrument_photo ? { uri: scan.instrument_photo } : (scan.photo ? { uri: scan.photo } : tesouraMetzenbaumImg)}
                          style={styles.thumbnailImage}
                        />
                      ))}
                    </View>
                  )}

                  <View style={styles.instrumentDivider} />
                </TouchableOpacity>
              );
            })
          )}
        </View>

        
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
        <View style={styles.bottomActions}>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
          >
            <Text style={styles.logoutButtonText}>Sair</Text>
          </TouchableOpacity>
        </View>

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
  thumbnailsRow: {
    flexDirection: 'row',
    marginTop: 8,
    paddingHorizontal: 0,
    gap: 8,
  },
  thumbnailImage: {
    width: 56,
    height: 56,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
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

  bottomActions: {
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 12 : 8,
    alignItems: 'center',
    backgroundColor: 'transparent',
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