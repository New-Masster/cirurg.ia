import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, Image, ScrollView, TouchableOpacity, Animated, TextInput, Modal, TouchableWithoutFeedback, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, G } from 'react-native-svg';
import { BlurView } from 'expo-blur';
import FilterScreen from './FilterScreen';
import { useAuthStore } from '@/store/authStore';
import API from '@/config/api';
import { ActivityIndicator } from 'react-native';


const lupaIcon = require('../../assets/images/Lupa.png');
const filterIcon = require('../../assets/images/SVG.png');
const navCasaIcon = require('../../assets/images/Nav-casa.png');
const instrumentoIcon = require('../../assets/images/Instrumento.png');
const quizIconSelected = require('../../assets/images/Quiz selecionado.png');
const settingsIcon = require('../../assets/images/Settings.png');

type RootStackParamList = {
  Home: undefined;
  Instruments: undefined;
  Quiz: undefined;
  Tracks: undefined;
  Settings: undefined;
  CameraSearch: undefined;
};

type Props = StackScreenProps<RootStackParamList, 'Tracks'>;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const TracksScreen: React.FC<Props> = ({ navigation }) => {
  const [showFilter, setShowFilter] = useState(false);
  const progress = 0.75; // 75%
  const size = 84;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const animated = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animated, {
      toValue: progress,
      duration: 700,
      useNativeDriver: false,
    }).start();
  }, [animated]);

  const strokeDashoffset = animated.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  const token = useAuthStore((s) => s.token);
  const [trials, setTrials] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [inProgressTrialAttempt, setInProgressTrialAttempt] = useState<any | null>(null);
  const [loadingTrialAttempt, setLoadingTrialAttempt] = useState<boolean>(false);
  const [showStartModal, setShowStartModal] = useState(false);
  const [selectedTrail, setSelectedTrail] = useState<any | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setLoading(true);
        const headers: any = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const resp = await fetch(`${API}/public/trials`, { headers });
        if (!mounted) return;
        if (resp.ok) {
          const data = await resp.json();
          // debug: log returned data so we can inspect on the device/emulator
          try { console.log('[TracksScreen] /public/trials ->', JSON.stringify(data)); } catch (e) {}
          setTrials(Array.isArray(data) ? data : []);
        } else {
          setTrials([]);
        }
      } catch (e) {
        setTrials([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [token]);

  // load user's in-progress trial attempts so we can offer resume from the main card
  useEffect(() => {
    let mounted = true;
    const loadAttempts = async () => {
      if (!token) {
        setInProgressTrialAttempt(null);
        return;
      }
      try {
        setLoadingTrialAttempt(true);
        const headers: any = { Authorization: `Bearer ${token}` };
        const resp = await fetch(`${API}/trials/attempts?status=in_progress`, { headers });
        if (!mounted) return;
        if (resp.ok) {
          const data = await resp.json();
          if (Array.isArray(data) && data.length) {
            // pick most recent
            const chosen = data[0];
            setInProgressTrialAttempt(chosen);
          } else {
            setInProgressTrialAttempt(null);
          }
        } else {
          setInProgressTrialAttempt(null);
        }
      } catch (e) {
        setInProgressTrialAttempt(null);
      } finally {
        if (mounted) setLoadingTrialAttempt(false);
      }
    };
    loadAttempts();
    return () => { mounted = false; };
  }, [token]);

  const renderTrackItem = (t: any) => (
    <View key={String(t.id)} style={styles.listItem}>
      <View style={styles.listLeft}>
        <View style={styles.letterBox}>
          <Text style={styles.letter}>{(t.name || 'T').charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.listInfo}>
          <Text style={styles.listTitle}>{t.name || 'Trilha sem título'}</Text>
          <View style={styles.metaColumn}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Dificuldade:</Text>
              <Text style={styles.metaValue}>Fácil</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Quizzes:</Text>
              <Text style={styles.metaValue}>{t.num_quizzes ?? '—'}</Text>
            </View>
          </View>
        </View>
      </View>
      <TouchableOpacity
        style={[styles.viewButton, !t.is_active ? { backgroundColor: '#ccc' } : null]}
        onPress={() => {
          if (!t.is_active) return;
          setSelectedTrail(t);
          setShowStartModal(true);
        }}
        disabled={!t.is_active}
      >
        <Text style={styles.viewButtonText}>{t.is_active ? 'Ver' : 'Indisponível'}</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        <Text style={styles.title}>Trilhas</Text>
        <Text style={styles.subtitle}>Continue de onde parou</Text>

        { inProgressTrialAttempt ? (
          <LinearGradient
            colors={['rgb(208,228,255)', 'rgb(240,248,255)']}
            start={[0.1, 0.1]}
            end={[1, 1]}
            style={styles.card}
          >
            <View style={styles.cardRow}>
              <View style={styles.cardLeft}>
                <Text style={styles.category}>{inProgressTrialAttempt.trial_title || 'Trilha'}</Text>
                <Text style={styles.quizTitle}>{inProgressTrialAttempt.trial_title || 'Título da Trilha'}</Text>

                <TouchableOpacity onPress={() => {
                  // navigate to TrackDetail with the attempt id
                  navigation.navigate('TrackDetail', { trail: { id: inProgressTrialAttempt.trial_id }, trialAttemptId: inProgressTrialAttempt.id, trialQuizzes: inProgressTrialAttempt.quizzes });
                }}>
                  <LinearGradient
                    colors={['rgb(180,141,255)', 'rgb(123,102,255)']}
                    start={[0, 0]}
                    end={[1, 1]}
                    style={styles.continueBtn}
                  >
                    <Text style={styles.continueText}>Continuar</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              <View style={styles.diagram}>
                <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                  <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
                    <Circle
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      stroke="rgba(255,255,255,0.6)"
                      strokeWidth={strokeWidth}
                      fill="none"
                    />
                    <AnimatedCircle
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      stroke="rgb(123,102,255)"
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      fill="none"
                      strokeDasharray={`${circumference} ${circumference}`}
                      strokeDashoffset={strokeDashoffset}
                    />
                  </G>
                </Svg>
                <View style={styles.percentWrap} pointerEvents="none">
                  {(() => {
                    try {
                      const quizzes = Array.isArray(inProgressTrialAttempt.quizzes) ? inProgressTrialAttempt.quizzes : [];
                      const total = quizzes.length || 0;
                      if (total === 0) return <Text style={styles.percent}>0%</Text>;
                      const done = quizzes.filter((q: any) => (q.score != null) || (q.report && Object.keys(q.report || {}).length > 0)).length;
                      const pct = Math.round((done / total) * 100);
                      return <Text style={styles.percent}>{pct}%</Text>;
                    } catch (e) {
                      return <Text style={styles.percent}>0%</Text>;
                    }
                  })()}
                </View>
              </View>
            </View>

            <View style={styles.paginationRow}>
              <View style={[styles.pageDot, styles.pageDotActive]} />
              <View style={styles.pageDot} />
              <View style={styles.pageDot} />
            </View>
          </LinearGradient>
        ) : (
          <LinearGradient
            colors={['rgb(208,228,255)', 'rgb(240,248,255)']}
            start={[0.1, 0.1]}
            end={[1, 1]}
            style={styles.card}
          >
            <View style={{ alignItems: 'center', paddingVertical: 24 }}>
              <Text style={{ fontSize: 16, color: 'rgb(111,121,128)' }}>{loadingTrialAttempt ? 'Carregando...' : 'Nenhuma trilha em progresso'}</Text>
            </View>
          </LinearGradient>
        )}

        {/* Section header + tabs */}
        <Text style={styles.sectionTitle}>Trilhas</Text>
        <View style={styles.tabsContainer}>
          <View style={styles.tabPill}>
            <TouchableOpacity style={styles.tabButton} onPress={() => { navigation.navigate('Quiz'); }}>
              <Text style={styles.tabText}>Todos Quizzes</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.tabButton, styles.tabButtonActive]} onPress={() => { /* já em Trilhas */ }}>
              <Text style={[styles.tabText, styles.tabTextActive]}>Trilhas</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchContainer}>
            <Image source={lupaIcon} style={styles.lupaIconLeft} />
            <TextInput
              style={styles.searchInput}
              placeholder="Pesquisar trilha"
              placeholderTextColor="rgb(136, 136, 143)"
              underlineColorAndroid="transparent"
            />
            <TouchableOpacity onPress={() => setShowFilter(true)} style={styles.searchFilterButton}>
              <Image source={filterIcon} style={styles.filterIconIn} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.quizzesWrapper}>
          {loading ? (
            <View style={{ paddingVertical: 12 }}>
              <ActivityIndicator />
            </View>
          ) : (
            (trials && trials.length > 0) ? trials.map((t) => renderTrackItem(t)) : (
              <Text style={{ textAlign: 'center', color: 'rgb(111,121,128)', paddingVertical: 12 }}>Nenhuma trilha disponível.</Text>
            )
          )}
        </View>

      </ScrollView>

      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Home')}>
          <Image source={navCasaIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Instruments')}>
          <Image source={instrumentoIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Quiz')}>
          <Image source={quizIconSelected} style={[styles.navIcon, styles.navIconActive]} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Settings')}>
          <Image source={settingsIcon} style={styles.navIcon} />
        </TouchableOpacity>
      </View>

      <Modal visible={showFilter} animationType="slide" transparent>
        <BlurView intensity={80} tint="light" style={{ flex: 1 }}>
          <TouchableWithoutFeedback onPress={() => setShowFilter(false)}>
            <View style={{ flex: 1, justifyContent: 'flex-end' }}>
              <TouchableWithoutFeedback onPress={() => {}}>
                <View style={styles.sheetContainer}>
                  <FilterScreen
                    onClose={() => setShowFilter(false)}
                    onApply={() => setShowFilter(false)}
                    onClear={() => {}}
                  />
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </BlurView>
      </Modal>

      {/* Confirmation modal to start a trail */}
      <Modal visible={showStartModal} animationType="fade" transparent>
        <BlurView intensity={80} tint="light" style={{ flex: 1 }}>
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
            <View style={{ width: '100%', maxWidth: 360, backgroundColor: '#fff', borderRadius: 14, padding: 20 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 8 }}>Deseja iniciar a Trilha</Text>
              <Text style={{ fontSize: 16, color: 'rgb(80,80,80)', marginBottom: 18 }}>{selectedTrail?.name ?? selectedTrail?.title}</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12 }}>
                <TouchableOpacity onPress={() => { setShowStartModal(false); setSelectedTrail(null); }} style={{ paddingVertical: 8, paddingHorizontal: 14 }}>
                  <Text style={{ color: 'rgb(80,80,80)', fontWeight: '600' }}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={async () => {
                  if (!selectedTrail) return;
                  setShowStartModal(false);
                  try {
                    const headers: any = { 'Content-Type': 'application/json' };
                    if (token) headers['Authorization'] = `Bearer ${token}`;
                    const resp = await fetch(`${API}/trials/${selectedTrail.id}/start`, { method: 'POST', headers });
                    if (!resp.ok) {
                      if (resp.status === 401) {
                        Alert.alert('Sessão expirada', 'Faça login novamente.', [{ text: 'OK', onPress: () => navigation.navigate('Login') }]);
                        return;
                      }
                      Alert.alert('Erro', `Não foi possível iniciar a trilha (${resp.status})`);
                      return;
                    }
                    const data = await resp.json();
                    navigation.navigate('TrackDetail', { trail: selectedTrail, trialAttemptId: data.trial_attempt_id, trialQuizzes: data.quizzes });
                  } catch (e) {
                    Alert.alert('Erro', 'Falha ao iniciar a trilha');
                  } finally {
                    setSelectedTrail(null);
                  }
                }} style={{ backgroundColor: 'rgb(123,102,255)', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 }}>
                  <Text style={{ color: '#fff', fontWeight: '700' }}>Iniciar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </BlurView>
      </Modal>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  scrollView: { flex: 1, paddingHorizontal: 20 },
  subtitle: { fontSize: 14, color: 'rgb(74,80,85)', marginBottom: 8 },
  /* status header removed - native status bar / SafeArea used */
  title: { fontSize: 20, fontWeight: '500', color: 'rgb(74,80,85)', textAlign: 'center', marginTop: 16, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '500', color: 'rgb(74,80,85)', marginTop: 6, marginBottom: 8 },

  tabsContainer: { marginVertical: 12, alignItems: 'center' },
  tabPill: { width: '100%', maxWidth: 336, backgroundColor: 'rgb(242,242,243)', borderRadius: 12, flexDirection: 'row', padding: 6 },
  tabButton: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tabButtonActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  tabText: { fontSize: 14, color: 'rgb(74,80,85)', fontWeight: '500' },
  tabTextActive: { color: 'rgb(74,80,85)', fontWeight: '600' },

  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  searchContainer: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#5FBDFF10', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 8, height: 44 },
  searchInput: { flex: 1, fontSize: 16, color: '#4A5055', fontWeight: '600', paddingVertical: 0 },
  lupaIconLeft: { width: 20, height: 20, marginRight: 10, resizeMode: 'contain' },
  filterIconIn: { width: 20, height: 20, resizeMode: 'contain' },
  searchFilterButton: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center', borderRadius: 10, backgroundColor: 'transparent' },

  quizzesWrapper: { backgroundColor: 'rgb(242,243,245)', borderRadius: 16, padding: 16, width: '100%', maxWidth: 336, alignSelf: 'center', marginTop: 12, marginBottom: 12 },

  // Card (same as Quiz screen)
  card: {
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginBottom: 12,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 336,
    shadowColor: 'rgb(123,102,255)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 20 },
  cardLeft: { flex: 1 },
  category: { fontSize: 14, fontWeight: '600', color: 'rgb(74,80,85)' },
  quizTitle: { fontSize: 24, fontWeight: '700', color: 'rgb(74,80,85)', marginTop: 4, marginBottom: 8 },
  continueBtn: { marginTop: 12, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, alignSelf: 'flex-start' },
  continueText: { color: '#fff', fontWeight: '700' },
  diagram: { width: 84, height: 84, justifyContent: 'center', alignItems: 'center' },
  percentWrap: { position: 'absolute', width: 84, height: 84, justifyContent: 'center', alignItems: 'center' },
  percent: { fontSize: 16, fontWeight: '700', color: 'rgb(123,102,255)' },
  paginationRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 },
  pageDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(123,102,255,0.3)', marginHorizontal: 4 },
  pageDotActive: { backgroundColor: 'rgb(123,102,255)' },

  listItem: { backgroundColor: '#fff', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 16, paddingRight: 96, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', maxWidth: 336, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  listLeft: { flexDirection: 'row', alignItems: 'center' },
  letterBox: { width: 64, height: 64, borderRadius: 14, backgroundColor: 'rgb(244,241,255)', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  letter: { fontSize: 28, fontWeight: '700', color: 'rgb(123,102,255)' },
  listInfo: { flex: 1, justifyContent: 'center' },
  listTitle: { fontSize: 16, fontWeight: '500', color: 'rgb(74,80,85)', marginBottom: 6 },
  metaColumn: { flexDirection: 'column' },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  metaLabel: { fontSize: 12, color: 'rgb(111,121,128)', marginRight: 6 },
  metaValue: { fontSize: 12, color: 'rgb(52,199,89)', fontWeight: '600', marginRight: 8 },

  viewButton: { backgroundColor: 'rgb(123,102,255)', alignItems: 'center', paddingVertical: 8, borderRadius: 20, minWidth: 72, height: 36, justifyContent: 'center', position: 'absolute', right: 16, top: '50%', transform: [{ translateY: -8 }] },
  viewButtonText: { color: '#fff', fontWeight: '600', fontSize: 14 },

  bottomNav: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgb(255, 255, 255)', paddingHorizontal: 24, borderTopColor: 'rgb(95, 189, 255)', marginTop: 'auto', gap: 46 },
  navItem: { padding: 8 },
  navIcon: { width: 40, height: 40, resizeMode: 'contain' },
  navIconActive: { tintColor: 'rgb(123,102,255)' },

  sheetContainer: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, height: 480, maxHeight: '75%', shadowColor: 'rgba(0,0,0,0.25)', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 70, elevation: 10, paddingTop: 8 },
});

export default TracksScreen;
