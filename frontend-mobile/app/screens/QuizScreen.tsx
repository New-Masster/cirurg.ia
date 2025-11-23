import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, Image, ScrollView, TouchableOpacity, Animated, TextInput, Modal, TouchableWithoutFeedback, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import API from '@/config/api';
import { StackScreenProps } from '@react-navigation/stack';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, G } from 'react-native-svg';
import { BlurView } from 'expo-blur';
import FilterScreen from './FilterScreen';


const navCasaIcon = require('../../assets/images/Nav-casa.png');
const instrumentoIcon = require('../../assets/images/Instrumento.png');
const quizIconSelected = require('../../assets/images/Quiz selecionado.png');
const settingsIcon = require('../../assets/images/Settings.png');
const lupaIcon = require('../../assets/images/Lupa.png');
const filterIcon = require('../../assets/images/SVG.png');


type RootStackParamList = {
  Home: undefined;
  Instruments: undefined;
  Quiz: undefined;
  QuizStart: undefined;
  Tracks: undefined;
  Settings: undefined;
  CameraSearch: undefined;
};

type Props = StackScreenProps<RootStackParamList, 'Quiz'>;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const QuizScreen: React.FC<Props> = ({ navigation }) => {
  const [showFilter, setShowFilter] = useState(false);
  const [activeTab, setActiveTab] = useState<'quizzes' | 'tracks'>('quizzes');
  const [searchText, setSearchText] = useState<string>('');
  const [filteredQuizzes, setFilteredQuizzes] = useState<any[]>([]);
  const [filteredTrials, setFilteredTrials] = useState<any[]>([]);
  const size = 84;
  const strokeWidth = 12; 
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const animated = useRef(new Animated.Value(0)).current;

  

  const strokeDashoffset = animated.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });


  const token = useAuthStore((s) => s.token);

  const sampleQuizzes = [
    { id: 1, title: 'Anatomia básica', num_questions: 10 },
    { id: 2, title: 'Instrumentos cirúrgicos', num_questions: 8 },
    { id: 3, title: 'Técnicas estéreis', num_questions: 12 },
  ];

  const [quizzes, setQuizzes] = useState<any[]>(sampleQuizzes);
  const [trials, setTrials] = useState<any[]>([]);
  const [trialsLoading, setTrialsLoading] = useState<boolean>(true);
  const [inProgressAttempts, setInProgressAttempts] = useState<any[]>([]);
  const [showStartModal, setShowStartModal] = useState(false);
  const [selectedTrail, setSelectedTrail] = useState<any | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const headers: any = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;
  const resp = await fetch(`${API}/public/quizzes`, { headers });
        if (!mounted) return;
        if (resp.ok) {
          const data = await resp.json();
          // normalize to expected shape
          const mapped = (data || []).map((q: any) => ({ id: q.id, title: q.title, num_questions: q.num_questions || q.questions_count || 0, category: q.category || null, resume: q.resume || null }));
          setQuizzes(mapped.length ? mapped : sampleQuizzes);
        } else {
          // fallback static sample (endpoint may be admin-only)
          setQuizzes(sampleQuizzes);
        }
      } catch (e) {
        setQuizzes(sampleQuizzes);
      }
    };
    load();
    return () => { mounted = false; };
  }, [token]);

  // limpar filtros quando o campo de busca fica vazio
  useEffect(() => {
    if ((searchText || '').trim() === '') {
      setFilteredQuizzes([]);
      setFilteredTrials([]);
    }
  }, [searchText]);

  const handleSearch = () => {
    const q = (searchText || '').trim().toLowerCase();
    if (!q) {
      setFilteredQuizzes([]);
      setFilteredTrials([]);
      return;
    }

    // filtra quizzes carregados
    try {
      const qRes = (quizzes || []).filter((qq: any) => {
        const title = (qq.title || '').toString().toLowerCase();
        const resume = (qq.resume || '').toString().toLowerCase();
        const category = (qq.category || '').toString().toLowerCase();
        return title.includes(q) || resume.includes(q) || category.includes(q);
      });
      setFilteredQuizzes(qRes);
    } catch (e) {
      setFilteredQuizzes([]);
    }

    // filtra trilhas carregadas
    try {
      const tRes = (trials || []).filter((t: any) => {
        const name = (t.name || t.title || '').toString().toLowerCase();
        const resume = (t.resume || t.description || '').toString().toLowerCase();
        const tags = Array.isArray(t.tags) ? t.tags.join(' ').toLowerCase() : (t.tags || '').toString().toLowerCase();
        return name.includes(q) || resume.includes(q) || tags.includes(q);
      });
      setFilteredTrials(tRes);
    } catch (e) {
      setFilteredTrials([]);
    }
  };

  useEffect(() => {
    let mounted = true;
    const loadTrials = async () => {
      try {
        setTrialsLoading(true);
        const headers: any = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const resp = await fetch(`${API}/public/trials`, { headers });
        if (!mounted) return;
        if (resp.ok) {
          const data = await resp.json();
          try { console.log('[QuizScreen] /public/trials ->', JSON.stringify(data)); } catch (e) {}
          setTrials(Array.isArray(data) ? data : []);
        } else {
          setTrials([]);
        }
      } catch (e) {
        setTrials([]);
      } finally {
        if (mounted) setTrialsLoading(false);
      }
    };
    loadTrials();
    return () => { mounted = false; };
  }, [token]);

  // choose a resume attempt and its quiz info (used to render the main card)
  const resumeAttempt = (inProgressAttempts && inProgressAttempts.length) ? inProgressAttempts[0] : null;
  const resumeQuiz = resumeAttempt ? quizzes.find((qq: any) => qq.id === resumeAttempt.quiz_id) : (quizzes && quizzes.length ? quizzes[0] : undefined);

  // load user's in-progress attempts so we can offer resume from the main card
  useEffect(() => {
    let mounted = true;
    const loadAttempts = async () => {
      if (!token) {
        setInProgressAttempts([]);
        return;
      }
      try {
        const headers: any = { Authorization: `Bearer ${token}` };
        const resp = await fetch(`${API}/attempts?status=in_progress`, { headers });
        if (!mounted) return;
        if (resp.ok) {
          const data = await resp.json();
          if (Array.isArray(data) && data.length) {
            // choose the most recently-updated attempt (fallback to started_at or id)
            const chosen = data.reduce((best: any, cur: any) => {
              const bestTime = (best && (best.updated_at || best.started_at)) || best?.id || 0;
              const curTime = (cur && (cur.updated_at || cur.started_at)) || cur?.id || 0;
              return (curTime > bestTime) ? cur : best;
            }, data[0]);
            setInProgressAttempts([chosen]);
          } else {
            setInProgressAttempts([]);
          }
        } else {
          setInProgressAttempts([]);
        }
      } catch (e) {
        setInProgressAttempts([]);
      }
    };
    loadAttempts();
    return () => { mounted = false; };
  }, [token, quizzes]);

  // animate to current main-card progress (based on in-progress attempt for the main quiz)
  useEffect(() => {
    let mounted = true;
    const mainQuiz = quizzes && quizzes.length ? quizzes[0] : undefined;
    let toValue = 0.0;
    try {
      if (mainQuiz && inProgressAttempts && inProgressAttempts.length) {
        const attemptForQuiz = inProgressAttempts.find((a: any) => a.quiz_id === mainQuiz.id);
        if (attemptForQuiz && attemptForQuiz.answers_json && Array.isArray(attemptForQuiz.answers_json.answers) && mainQuiz.num_questions) {
          toValue = Math.min(1, attemptForQuiz.answers_json.answers.length / Math.max(1, mainQuiz.num_questions));
        }
      }
    } catch (e) {
      toValue = 0;
    }
    if (mounted) {
      Animated.timing(animated, {
        toValue,
        duration: 700,
        useNativeDriver: false,
      }).start();
    }
    return () => { mounted = false; };
  }, [animated, inProgressAttempts, quizzes]);

  const renderQuizItem = (q: any) => (
    <View key={String(q.id)} style={styles.listItem}>
      <View style={styles.listLeft}>
        <View style={styles.letterBox}>
          <Text style={styles.letter}>{(q.title || 'Quiz').charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.listInfo}>
          <Text style={styles.listTitle}>{q.title || 'Quiz sem título'}</Text>
          <View style={styles.metaColumn}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Dificuldade:</Text>
              <Text style={styles.metaValue}>Fácil</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Questões:</Text>
              <Text style={styles.metaValue}>{q.num_questions ?? 10}</Text>
            </View>
          </View>
        </View>
      </View>
  <TouchableOpacity style={styles.playButton} onPress={() => navigation.navigate('QuizStart', { quiz: q })}>
        <Text style={styles.playButtonText}>Jogar</Text>
      </TouchableOpacity>
    </View>
  );

  const renderTrackItem = (t: any) => (
    <View key={String(t.id)} style={styles.listItem}>
      <View style={styles.listLeft}>
        <View style={[styles.letterBox, { backgroundColor: 'rgb(244,241,255)' }] }>
          <Text style={[styles.letter, { color: 'rgb(123,102,255)', fontSize: 28 }]}>{(t.name || 'Trilha').charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.listInfo}>
          <Text style={[styles.listTitle, { fontWeight: '500' }]}>{t.name || 'Nome da Trilha'}</Text>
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
    {/* status bar removed (design uses SafeArea / native status) */}

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        <Text style={styles.title}>Quiz</Text>
        <Text style={styles.subtitle}>Continue de onde parou</Text>

        {/* Card principal com LinearGradient como BACKGROUND */}
        {resumeAttempt ? (
          <LinearGradient
            colors={['rgba(150,239,255,0.7)', 'rgba(95,189,255,0.7)']}
            start={[0.5, 0]}
            end={[0.5, 1]}
            style={styles.card}
          >
            <View style={styles.cardRow}>
              <View style={styles.cardLeft}>
                <Text style={styles.category}>{resumeQuiz?.category ?? 'Categoria'}</Text>
                <Text style={styles.quizTitle}>{resumeQuiz?.title ?? 'Título do Quiz'}</Text>

                <TouchableOpacity onPress={() => {
                  // resume the found attempt
                  if (token && resumeAttempt && resumeQuiz) {
                    navigation.navigate('QuizQuestion', { attemptId: resumeAttempt.id, quiz: resumeQuiz });
                    return;
                  }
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

              {/* Círculo animado */}
              <View style={styles.diagram}>
                <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                  <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
                    <Circle
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      stroke="rgba(255,255,255,0.35)"
                      strokeWidth={strokeWidth}
                      fill="none"
                    />
                    <AnimatedCircle
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      stroke="rgba(255,255,255,0.95)"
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
                    if (resumeQuiz && resumeAttempt && resumeAttempt.answers_json && Array.isArray(resumeAttempt.answers_json.answers) && resumeQuiz.num_questions) {
                      const pct = Math.round((resumeAttempt.answers_json.answers.length / Math.max(1, resumeQuiz.num_questions)) * 100);
                      return <Text style={styles.percent}>{pct}%</Text>;
                    }
                    return <Text style={styles.percent}>0%</Text>;
                  })()}
                </View>
              </View>
            </View>

            {/* Paginação */}
            <View style={styles.paginationRow}>
              <View style={[styles.pageDot, styles.pageDotActive]} />
              <View style={styles.pageDot} />
              <View style={styles.pageDot} />
            </View>
          </LinearGradient>
        ) : (
          <View style={[styles.card, { alignItems: 'center', justifyContent: 'center' }]}> 
            <Text style={{ fontSize: 16, color: 'rgb(111,121,128)', marginBottom: 8 }}>Nenhum quiz em progresso</Text>
            <TouchableOpacity onPress={() => {
              const mainQuiz = quizzes && quizzes.length ? quizzes[0] : undefined;
              if (mainQuiz) navigation.navigate('QuizStart', { quiz: mainQuiz });
            }}>
              <LinearGradient
                colors={['rgb(180,141,255)', 'rgb(123,102,255)']}
                start={[0, 0]}
                end={[1, 1]}
                style={styles.continueBtn}
              >
                <Text style={styles.continueText}>Iniciar</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {/* Seção de Busca/Filtro - Estilo copiado do InstrumentoScreen.tsx */}
        <Text style={styles.sectionTitle}>Quizzes</Text>
        {/* Controle segmentado: Todos Quizzes / Trilhas */}
        <View style={styles.tabsContainer}>
          <View style={styles.tabPill}>
            <TouchableOpacity
              style={[styles.tabButton, activeTab === 'quizzes' ? styles.tabButtonActive : null]}
              onPress={() => setActiveTab('quizzes')}
            >
              <Text style={[styles.tabText, activeTab === 'quizzes' ? styles.tabTextActive : null]}>Todos Quizzes</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabButton, activeTab === 'tracks' ? styles.tabButtonActive : null]}
              onPress={() => setActiveTab('tracks')}
            >
              <Text style={[styles.tabText, activeTab === 'tracks' ? styles.tabTextActive : null]}>Trilhas</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.searchRow}>
          <View style={styles.searchContainer}>
            {/* Lupa à esquerda dentro do campo - agora botão */}
            <TouchableOpacity onPress={handleSearch} style={{ paddingRight: 8 }}>
              <Image source={lupaIcon} style={styles.lupaIconLeft} />
            </TouchableOpacity>

            <TextInput
              style={styles.searchInput}
              placeholder="Pesquisar quiz"
              placeholderTextColor="rgb(136, 136, 143)"
              underlineColorAndroid="transparent"
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
            />

            {/* Botão de filtro embutido à direita dentro do campo */}
            <TouchableOpacity onPress={() => setShowFilter(true)} style={styles.searchFilterButton}>
              <Image source={filterIcon} style={styles.filterIconIn} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Lista de quizzes / trilhas (wrapper cinza conforme design) */}
        <View style={styles.quizzesWrapper}>
          {activeTab === 'quizzes' ? (
            <>
              { (searchText || '').trim() !== '' ? (
                // Quando há uma busca ativa, mostrar os resultados filtrados (mesmo que vazios)
                filteredQuizzes && filteredQuizzes.length > 0 ? (
                  filteredQuizzes.map((q) => renderQuizItem(q))
                ) : (
                  <Text style={{ textAlign: 'center', color: 'rgb(111,121,128)', paddingVertical: 12 }}>Nenhum quiz encontrado.</Text>
                )
              ) : (
                // Sem busca ativa, mostrar todos os quizzes carregados
                quizzes && quizzes.length > 0 ? (
                  quizzes.map((q) => renderQuizItem(q))
                ) : (
                  <Text style={{ textAlign: 'center', color: 'rgb(111,121,128)', paddingVertical: 12 }}>Nenhum quiz disponível.</Text>
                )
              )}
            </>
          ) : (
            <>
                {trialsLoading ? (
                  <View style={{ paddingVertical: 12 }}>
                    <ActivityIndicator />
                  </View>
                ) : (
                  (searchText || '').trim() !== '' ? (
                    filteredTrials && filteredTrials.length > 0 ? (
                      filteredTrials.map((t) => renderTrackItem(t))
                    ) : (
                      <Text style={{ textAlign: 'center', color: 'rgb(111,121,128)', paddingVertical: 12 }}>Nenhuma trilha encontrada.</Text>
                    )
                  ) : (
                    (trials && trials.length > 0) ? trials.map((t) => renderTrackItem(t)) : (
                      <Text style={{ textAlign: 'center', color: 'rgb(111,121,128)', paddingVertical: 12 }}>Nenhuma trilha disponível.</Text>
                    )
                  )
                )}
            </>
          )}
        </View>

      </ScrollView>

      {/* Bottom Navigation - Ajustado para alinhar com InstrumentoScreen.tsx */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Home')}>
          <Image source={navCasaIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Instruments')}>
          <Image source={instrumentoIcon} style={styles.navIcon} />
        </TouchableOpacity>
        {/* Ícone Quiz Selecionado */}
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Quiz')}>
          <Image source={quizIconSelected} style={[styles.navIcon, styles.navIconActive]} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Settings')}>
          <Image source={settingsIcon} style={styles.navIcon} />
        </TouchableOpacity>
      </View>

      {/* Filter modal (reused from InstrumentsScreen) */}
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
                    onClear={() => { /* optional */ }}
                  />
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </BlurView>
      </Modal>

      {/* Confirmation modal to start a trail (same as TracksScreen) */}
      <Modal visible={showStartModal} animationType="fade" transparent>
        <BlurView intensity={80} tint="light" style={{ flex: 1 }}>
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
            <View style={{ width: '100%', maxWidth: 360, backgroundColor: '#fff', borderRadius: 14, padding: 20 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 8 }}>Deseja iniciar a Trilha</Text>
              <Text style={{ fontSize: 16, color: 'rgb(80,80,80)', marginBottom: 18 }}>{selectedTrail?.name ?? selectedTrail?.title}</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12 }}>
                <TouchableOpacity onPress={() => { setShowStartModal(false); setSelectedTrail(null); }} style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, minWidth: 72, height: 36, justifyContent: 'center', alignItems: 'center' }}>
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
                }} style={{ backgroundColor: 'rgb(123,102,255)', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, minWidth: 72, height: 36, justifyContent: 'center', alignItems: 'center' }}>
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
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
}, 
  scrollView: { flex: 1, paddingHorizontal: 20 },
  content: { paddingBottom: 20 }, 
  
  
  /* status header removed - native status bar / SafeArea used */

  title: { fontSize: 20, fontWeight: '500', color: 'rgb(74,80,85)', textAlign: 'center', marginTop: 16, marginBottom: 12 },
  subtitle: { fontSize: 14, color: 'rgb(74,80,85)', marginBottom: 8 },

  // Card principal
  card: {
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginBottom: 12,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 336,
    backgroundColor: '#FFFFFF',
    shadowColor: 'rgb(123,102,255)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 20 }, 
  cardLeft: { flex: 1 },
  category: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
  quizTitle: { fontSize: 28, fontWeight: '800', color: '#FFFFFF', marginTop: 4, marginBottom: 8 }, 
  
  // Botão Continuar
  continueBtn: { marginTop: 12, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, alignSelf: 'flex-start' },
  continueText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  
  // Diagrama circular
  diagram: { width: 84, height: 84, justifyContent: 'center', alignItems: 'center' },
  percentWrap: { position: 'absolute', width: 84, height: 84, justifyContent: 'center', alignItems: 'center' },
  percentInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  percentInnerContent: { position: 'absolute', justifyContent: 'center', alignItems: 'center' },
  percent: { fontSize: 16, fontWeight: '700', color: 'rgb(123,102,255)' }, 
  
  // Paginação
  paginationRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 },
  pageDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF', marginHorizontal: 4 },
  pageDotActive: { backgroundColor: 'rgb(123,102,255)' },

  // Seção de Quizzes e Busca 
  sectionTitle: { fontSize: 16,
    fontWeight: '500',
    color: 'rgb(74,80,85)',
    marginTop: 6,
    marginBottom: 8
},
  
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16, 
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
    fontWeight: '600',
    paddingVertical: 0,
  },
  lupaIcon: {
    width: 30, 
    height: 30,
    resizeMode: 'contain',
  },
  lupaIconLeft: {
    width: 20,
    height: 20,
    marginRight: 10,
    resizeMode: 'contain',
  },
  filterIcon: {
    width: 24,
    height: 24,
    resizeMode: 'contain',
    marginLeft: 8,
  },
  filterIconIn: {
    width: 20,
    height: 20,
    resizeMode: 'contain',
  },
  searchFilterButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: 'transparent',
  },
  cameraIconImage: {
    width: 30,
    height: 30,
    resizeMode: 'contain',
  },
  
  
  
  
  // Item da Lista
  listItem: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    paddingRight: 96,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    maxWidth: 336,
    marginBottom: 10, 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  listLeft: { flexDirection: 'row', alignItems: 'center' },
  letterBox: { width: 56, height: 56, borderRadius: 12, backgroundColor: 'rgb(255,237,208)', justifyContent: 'center', alignItems: 'center', marginRight: 12 }, 
  letter: { fontSize: 24, fontWeight: '700', color: 'rgb(255,190,94)' },
  listInfo: { flex: 1, justifyContent: 'center' },
  listTitle: { fontSize: 16, fontWeight: '600', color: 'rgb(74,80,85)', marginBottom: 6 },
  metaColumn: { flexDirection: 'column' },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  metaLabel: { fontSize: 12, color: 'rgb(111,121,128)', marginRight: 6 },
  metaValue: { fontSize: 12, color: 'rgb(52,199,89)', fontWeight: '600', marginRight: 8 }, 
  
  // Botão Jogar
  playButton: {
    backgroundColor: 'rgb(95,189,255)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 72,
    height: 36,
    justifyContent: 'center',
    position: 'absolute',
    right: 16,
    top: '50%',
    transform: [{ translateY: -6 }],
  },
  playButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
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
  navItem: { padding: 8 },
  navIcon: { width: 40, height: 40, resizeMode: 'contain' },
  navIconActive: { tintColor: 'rgb(123,102,255)' },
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
  tabsContainer: {
    marginVertical: 12,
    alignItems: 'center',
  },
  tabPill: {
    width: '100%',
    maxWidth: 336,
    backgroundColor: 'rgb(242,242,243)',
    borderRadius: 12,
    flexDirection: 'row',
    padding: 6,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabButtonActive: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    color: 'rgb(74,80,85)',
    fontWeight: '500',
  },
  tabTextActive: {
    color: 'rgb(74,80,85)',
    fontWeight: '600',
  },
  quizzesWrapper: {
    backgroundColor: 'rgb(242,243,245)',
    borderRadius: 16,
    padding: 12,
    width: '100%',
    maxWidth: 336,
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  viewButton: { backgroundColor: 'rgb(123,102,255)', alignItems: 'center', paddingVertical: 8, borderRadius: 20, minWidth: 72, height: 36, justifyContent: 'center', position: 'absolute', right: 16, top: '50%', transform: [{ translateY: -8 }] },
  viewButtonText: { color: '#fff', fontWeight: '600', fontSize: 14 },
});

export default QuizScreen;