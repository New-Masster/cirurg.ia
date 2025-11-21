import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image, ScrollView, Dimensions, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import API from '@/config/api';

// Assets
const returnIcon = require('../../assets/images/Return.png');
const navCasaIcon = require('../../assets/images/Nav-casa.png');
const navCasaSelectedIcon = require('../../assets/images/Nav-casa selecionado.png');
const instrumentoIcon = require('../../assets/images/Instrumento.png');
const quizIcon = require('../../assets/images/Quiz.png');
const settingsIcon = require('../../assets/images/Settings.png');
const tesouraImg = require('../../assets/images/Tesoura Metzenbaum.png');

const { width, height } = Dimensions.get('window');

type RootStackParamList = {
  Home: undefined;
  Instruments: undefined;
  Quiz: undefined;
  Settings: undefined;
  InstrumentDetail: { id?: string; name?: string; description?: string } | undefined;
};

type Props = StackScreenProps<RootStackParamList, 'InstrumentDetail'>;

const InstrumentDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);
  const params = (route?.params as any) || {};
  const paramId = params.id ?? null;
  const paramName = params.name ?? null;
  const paramDescription = params.description ?? null;
  const paramPhoto = params.photo ?? params.instrument_photo ?? null;
  const paramResume = params.resume ?? params.instrument_resume ?? null;

  const [loading, setLoading] = useState<boolean>(false);
  // Initialize instrument state from navigation params so the screen shows text/image immediately
  const initialInstrument = Object.keys(params).length > 0 ? {
    id: paramId,
    name: paramName,
    description: paramDescription,
    photo: paramPhoto,
    resume: paramResume,
    main_functions: params.main_functions ?? undefined,
    types: params.types ?? undefined,
    application: params.application ?? undefined,
    blade_and_usage: params.blade_and_usage ?? undefined,
    similars: params.similars ?? undefined,
  } : null;
  const [instrument, setInstrument] = useState<any | null>(initialInstrument);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      // If we have an id, try fetching by id. If it fails (404), and we have a name,
      // fall back to searching by name. If we don't have id but have name, search by name.
      if (!paramId && !paramName) return;
      setLoading(true);
      try {
        let data: any = null;
        if (paramId) {
          const resp = await fetch(`${API}/instruments/${paramId}`);
          if (resp.ok) {
            data = await resp.json();
          } else {
            // if not found and we have a name, try by-name fallback
            if (resp.status === 404 && paramName) {
              const byNameResp = await fetch(`${API}/instruments/by-name/${encodeURIComponent(paramName)}`);
              if (byNameResp.ok) data = await byNameResp.json();
            }
          }
        } else if (paramName) {
          const byNameResp = await fetch(`${API}/instruments/by-name/${encodeURIComponent(paramName)}`);
          if (byNameResp.ok) data = await byNameResp.json();
        }

        if (!data && paramName && !paramId) {
          // As a last attempt, try by-name with a relaxed encoding
          try {
            const byNameResp2 = await fetch(`${API}/instruments/by-name/${encodeURIComponent(paramName)}`);
            if (byNameResp2.ok) data = await byNameResp2.json();
          } catch (_) {}
        }

        if (mounted) {
          if (data) setInstrument(data);
          else setError('Instrumento não encontrado');
        }
      } catch (e: any) {
        console.warn('Failed to load instrument', e);
        if (mounted) setError(e.message || 'Erro ao carregar instrumento');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false };
  }, [paramId]);

  const name = instrument?.name ?? paramName ?? '—';
  const resumo = instrument?.resume ?? instrument?.description ?? paramResume ?? paramDescription ?? 'Descrição não disponível.';
  const longDescription = instrument?.description ?? paramDescription ?? null;
  const photoUri = instrument?.photo ?? paramPhoto ?? null;
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header with return arrow */}
        <View style={[styles.headerRow, { paddingTop: headerTop, paddingHorizontal: 20, minHeight: headerTop + 44 }]}> 
          <TouchableOpacity accessibilityLabel="Voltar" style={[styles.backButton, { position: 'absolute', left: 20, top: headerTop }]} onPress={() => navigation.goBack()}>
            <Image source={returnIcon} style={styles.backImage} />
          </TouchableOpacity>
          <View style={[styles.headerTitleWrap, { height: 44, top: headerTop }]} pointerEvents="none">
            <Text style={styles.titleHeaderText}>Detalhes</Text>
          </View>
          <View style={styles.headerRightPlaceholder} />
        </View>

        {/* Hero Image */}
        {loading ? (
          <View style={[styles.heroImage, { alignItems: 'center', justifyContent: 'center' }]}>
            <ActivityIndicator size="large" color="#6B46C1" />
          </View>
        ) : (
          <Image source={photoUri ? { uri: photoUri } : tesouraImg} style={styles.heroImage} />
        )}

        {/* Title */}
        <View style={styles.titleRow}>
          <Text style={styles.title}>{name}</Text>
        </View>

        {/* 1. Resumo (usa o campo `resume` quando disponível, senão `description`) */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Resumo</Text>
          <Text style={styles.sectionText}>{resumo}</Text>
        </View>

        {/* 2. Função Principal */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Função Principal</Text>
          <Text style={styles.sectionText}>{instrument?.main_functions ?? 'Não disponível'}</Text>
        </View>

        {/* 3. Tipos e Variações */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Tipos e Variações</Text>
          <Text style={styles.sectionText}>{instrument?.types ?? longDescription ?? 'Não disponível'}</Text>
        </View>

        {/* 4. Aplicações Comuns */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Aplicações Comuns</Text>
          <Text style={styles.sectionText}>{instrument?.application ?? 'Não disponível'}</Text>
        </View>

        {/* 5. Lâmina e Uso */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Lâmina e Uso</Text>
          <Text style={styles.sectionText}>{instrument?.blade_and_usage ?? 'Não disponível'}</Text>
        </View>

        {/* 6. Similares (Opcional) */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Instrumentos Similares</Text>
          <Text style={styles.sectionText}>{instrument?.similars ?? 'Não disponível'}</Text>
        </View>

      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Home' }] })}>
          <Image source={navCasaSelectedIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Instruments')}>
          <Image source={instrumentoIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Quiz')}>
          <Image source={quizIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Settings')}>
          <Image source={settingsIcon} style={styles.navIcon} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { paddingHorizontal: 20, paddingBottom: 20 },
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
    justifyContent: 'center',
  },
  backImage: {
    width: 35,
    height: 35,
    resizeMode: 'contain',
  },
  titleHeaderText: {
    fontSize: 20,
    fontWeight: '700',
    color: 'rgb(74,80,85)',
    textAlign: 'center',
    fontFamily: 'Poppins',
  },
  headerTitleWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRightPlaceholder: { width: 44, height: 44 },
  hero: { height: Math.min(316, height * 0.35), backgroundColor: '#F7DFAE', borderRadius: 8, marginTop: 8, marginBottom: 16 },
  heroImage: { height: Math.min(316, height * 0.35), width: '100%', borderRadius: 8, marginTop: 8, marginBottom: 16, resizeMode: 'cover' },
  titleRow: { marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '600', color: 'rgb(74,80,85)', fontFamily: 'Poppins' },
  section: { marginTop: 12 },
  sectionHeader: { fontSize: 16, fontWeight: '600', color: 'rgb(74,80,85)', fontFamily: 'Poppins', marginBottom: 8 },
  sectionText: { fontSize: 14, color: 'rgb(111,121,128)', fontFamily: 'Poppins', lineHeight: 20 },
  subHeader: { fontSize: 14, fontWeight: '700', color: 'rgb(111,121,128)', fontFamily: 'Poppins', marginTop: 8, marginBottom: 6 },
  metaSection: { marginTop: 12 },
  metaLabel: { fontSize: 14, fontWeight: '600', color: 'rgb(74,80,85)', marginTop: 8 },
  metaValue: { fontSize: 14, color: 'rgb(111,121,128)', marginBottom: 6 },
  bottomNav: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgb(255,255,255)', paddingHorizontal: 24, borderTopColor: 'rgb(95,189,255)', marginTop: 'auto', gap: 46 },
  navItem: { padding: 8 },
  navIcon: { width: 40, height: 40, resizeMode: 'contain' },
});

export default InstrumentDetailScreen;
