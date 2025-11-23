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
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '@/store/authStore';
import API from '@/config/api';
import { Feather, MaterialIcons, Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

// Ícones das estatísticas
const targetIcon = require('../../assets/images/Target.png');
const alarmClockIcon = require('../../assets/images/Alarm Clock.png');
const increaseIcon = require('../../assets/images/Increase.png');
const roundIcon = require('../../assets/images/Round.png');
const dianeIcon = require('../../assets/images/Diane Carolina.png');
const lupaIcon = require('../../assets/images/Lupa.png');
const cameraIcon = require('../../assets/images/Câmera.png');

// Ícones da navegação
const navCasaIcon = require('../../assets/images/Nav-casa.png');
const navCasaSelectedIcon = require('../../assets/images/Nav-casa selecionado.png');
const instrumentoIcon = require('../../assets/images/Instrumento.png');
const quizIcon = require('../../assets/images/Quiz.png');
const settingsIcon = require('../../assets/images/Settings.png');
// imagens de instrumentos usadas no histórico
const tesouraMetImg = require('../../assets/images/Tesoura Metzenbaum1.png');
const crileImg = require('../../assets/images/Pinça Crile1.png');
const backhausImg = require('../../assets/images/Pinça Backhaus1.png');
const anatomicaImg = require('../../assets/images/Pinça Anatômica1.png');

// Reutilizamos a tipagem de navegação
type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  Instruments: undefined;
  InstrumentDetail: { id?: string; name?: string; description?: string } | undefined;
  InstrumentNotFound: { imageUri?: string } | undefined;
  Settings: undefined;
  ChangePassword: undefined;
  CameraSearch: undefined;
  Quiz: undefined;
  // Adicione outras telas autenticadas aqui
};

// (rota de detalhe já incluída em `RootStackParamList` acima)

type HomeScreenProps = StackScreenProps<RootStackParamList, 'Home'>;

const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const setToken = useAuthStore((state) => state.setToken);
  const setUser = useAuthStore((state: any) => state.setUser);
  const avatarUri = useAuthStore((state) => state.avatarUri);
  const user = useAuthStore((state: any) => state.user);

  // saudação dinâmica baseada no horário local
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Bom dia';
    if (hour >= 12 && hour < 18) return 'Boa tarde';
    return 'Boa noite';
  };

  const [greeting, setGreeting] = useState<string>(getGreeting);
  useEffect(() => {
    const id = setInterval(() => setGreeting(getGreeting()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const [activeTab, setActiveTab] = useState<'meus' | 'historico'>('meus');

  // report modal state
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [selectedReport, setSelectedReport] = useState<any | null>(null);

  const formatScore = (val: any) => {
    if (val == null) return '0%';
    const n = Number(val);
    if (Number.isNaN(n)) return String(val);
    return Number.isInteger(n) ? `${n}%` : `${n.toFixed(2)}%`;
  };

  const openReport = (report: any) => {
    setSelectedReport(report);
    setReportModalVisible(true);
  };

  const openReportForQuiz = (quizId: string | number) => {
    const arr = attemptsByQuiz[String(quizId)] || [];
    if (arr.length === 0) {
      openReport(null);
      return;
    }
    arr.sort((a: any, b: any) => {
      const fa = a.finished_at ? new Date(a.finished_at).getTime() : 0;
      const fb = b.finished_at ? new Date(b.finished_at).getTime() : 0;
      return fb - fa;
    });
    const latest = arr[0];
    const r = latest.report_json || {};
    const correct = r.correct_count != null ? r.correct_count : null;
    const incorrect = r.incorrect_count != null ? r.incorrect_count : null;
    const total = r.per_question ? r.per_question.length : ((correct != null || incorrect != null) ? ((correct || 0) + (incorrect || 0) + (r.skipped_count || 0)) : null);
    const score = r.percent != null ? r.percent : (latest.total_score && latest.max_score ? Math.round((latest.total_score / latest.max_score) * 100) : null);
    const time_ms = latest.time_spent_ms != null ? latest.time_spent_ms : (r.time_total_ms != null ? r.time_total_ms : null);
    const reportObj = {
      correct: correct,
      incorrect: incorrect,
      total: total,
      score: score,
      time_ms: time_ms,
      attempts: arr.length,
    };
    openReport(reportObj);
  };

  const closeReport = () => {
    setReportModalVisible(false);
    setSelectedReport(null);
  };

  // quizzes state populated from backend attempts aggregation
  const [quizzes, setQuizzes] = useState<Array<any>>([]);
  const [attemptsByQuiz, setAttemptsByQuiz] = useState<Record<string, any[]>>({});
  const [overallPercent, setOverallPercent] = useState<number | null>(null);
  const [overallAvgTimeMs, setOverallAvgTimeMs] = useState<number | null>(null);

  // Busca: texto e filtros locais (ativada ao clicar na lupa)
  const [searchText, setSearchText] = useState<string>('');
  const [filteredScans, setFilteredScans] = useState<Array<any> | null>(null);
  const [filteredQuizzes, setFilteredQuizzes] = useState<Array<any> | null>(null);

  const handleSearch = async () => {
    const q = (searchText || '').trim().toLowerCase();
    if (!q) {
      // limpar filtros — volta ao comportamento padrão
      setFilteredScans(null);
      setFilteredQuizzes(null);
      return;
    }

    if (activeTab === 'historico') {
      // filtrar scans locais por instrument_name / result_label / instrument_resume
      try {
        const matches = (scans || []).filter((s: any) => {
          const name = (s.instrument_name || s.result_label || '').toLowerCase();
          const resume = (s.instrument_resume || '').toLowerCase();
          return name.includes(q) || resume.includes(q);
        });

        // também procurar quizzes com título correspondente e incluí-los no resultado
        const quizMatches = (quizzes || []).filter((qq: any) => (qq.title || '').toLowerCase().includes(q));
        const quizAsItems = quizMatches.map((qm: any) => ({ __type: 'quiz', id: qm.id, title: qm.title, avg_percent: qm.avg_percent }));

        const combined = [...matches.map((m: any) => ({ ...m, __type: 'instrument' })), ...quizAsItems];
        setFilteredScans(combined);
      } catch (e) {
        console.error('Erro ao filtrar histórico', e);
        setFilteredScans([]);
      }
    } else {
      // meus quizzes: filtrar lista agregada `quizzes`
      try {
        const matches = (quizzes || []).filter((qq: any) => (qq.title || '').toLowerCase().includes(q));
        // Ensure displayed numeric fields come from the original `quizzes` state
        const enriched = matches.map((m: any) => {
          // find original quiz object from state to avoid accidental mutated values
          const original = (quizzes || []).find((qq: any) => String(qq.id) === String(m.id)) || m;
          try {
            const arr = attemptsByQuiz[String(original.id)] || [];
            if (arr.length > 0) {
              arr.sort((a: any, b: any) => {
                const fa = a.finished_at ? new Date(a.finished_at).getTime() : 0;
                const fb = b.finished_at ? new Date(b.finished_at).getTime() : 0;
                return fb - fa;
              });
              const latest = arr[0];
              return { ...original, latestAttempt: latest };
            }
          } catch (e) {
            // ignore
          }
          return { ...original };
        });
        setFilteredQuizzes(enriched);
      } catch (e) {
        console.error('Erro ao filtrar quizzes', e);
        setFilteredQuizzes([]);
      }
    }
  };

  // limpar filtros automaticamente quando usuário apaga o texto
  useEffect(() => {
    if ((searchText || '').trim().length === 0) {
      setFilteredScans(null);
      setFilteredQuizzes(null);
    }
  }, [searchText]);

  // histórico de buscas (scans)
  const [scans, setScans] = useState<Array<any>>([]);
  const [scansLoading, setScansLoading] = useState<boolean>(false);
  const [scansError, setScansError] = useState<string | null>(null);

  // Fetch finished attempts and aggregate per quiz: average percent and average time
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const token = (useAuthStore.getState() as any).token;
        const headers: any = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;
        const resp = await fetch(`${API}/attempts?status=finished`, { headers });
        if (!resp.ok) {
          console.warn('Failed to load attempts', resp.status);
          return;
        }
        const items = await resp.json();
        const map: Record<string, { quiz_id: number; quiz_title: string; attempts: number; avg_percent: number; avg_time_ms: number }>= {};
        const attemptsMap: Record<string, any[]> = {};
        let total_correct = 0;
        let total_questions = 0;
        let total_time_ms = 0;
        let time_count = 0;
        for (const a of items) {
          const qid = String(a.quiz_id);
          attemptsMap[qid] = attemptsMap[qid] || [];
          attemptsMap[qid].push(a);
          const r = a.report_json || {};
          const correct = (r.correct_count != null) ? Number(r.correct_count) : (r.percent != null && r.max_score != null ? Math.round((Number(r.percent)/100) * Number(r.max_score)) : null);
          const incorrect = (r.incorrect_count != null) ? Number(r.incorrect_count) : null;
          const skipped = (r.skipped_count != null) ? Number(r.skipped_count) : 0;
          const per_q_len = r.per_question ? r.per_question.length : null;
          const total_q = (per_q_len != null) ? per_q_len : ((correct != null || incorrect != null) ? ((correct || 0) + (incorrect || 0) + (skipped || 0)) : null);
          if (correct != null && total_q != null) {
            total_correct += Number(correct);
            total_questions += Number(total_q);
          }
          const time_ms = a.time_spent_ms != null ? Number(a.time_spent_ms) : (r.time_total_ms != null ? Number(r.time_total_ms) : null);
          if (time_ms != null) {
            total_time_ms += time_ms;
            time_count += 1;
          }
          const percent = a.report_json && a.report_json.percent != null ? Number(a.report_json.percent) : (a.total_score && a.max_score ? (a.total_score / a.max_score * 100) : null);
          const time_ms_for_avg = a.time_spent_ms != null ? Number(a.time_spent_ms) : (a.report_json && a.report_json.time_total_ms != null ? Number(a.report_json.time_total_ms) : null);
          if (!map[qid]) {
            map[qid] = { quiz_id: a.quiz_id, quiz_title: a.quiz_title || `Quiz ${a.quiz_id}`, attempts: 0, avg_percent: 0, avg_time_ms: 0 };
          }
          if (percent != null) {
            map[qid].avg_percent = map[qid].avg_percent * map[qid].attempts + percent;
          }
          if (time_ms_for_avg != null) {
            map[qid].avg_time_ms = map[qid].avg_time_ms * map[qid].attempts + time_ms_for_avg;
          }
          map[qid].attempts += 1;
        }

        const out: Array<any> = [];
        for (const k of Object.keys(map)) {
          const v = map[k];
          const attempts = v.attempts || 1;
          let questions: number | null = null;
          const arr = attemptsMap[k] || [];
          if (arr.length > 0) {
            arr.sort((a: any, b: any) => {
              const fa = a.finished_at ? new Date(a.finished_at).getTime() : 0;
              const fb = b.finished_at ? new Date(b.finished_at).getTime() : 0;
              return fb - fa;
            });
            const latest = arr[0];
            const r = latest.report_json || {};
            if (r.per_question && Array.isArray(r.per_question)) questions = r.per_question.length;
          }
          out.push({
            id: String(v.quiz_id),
            title: v.quiz_title,
            avg_percent: attempts ? Math.round((v.avg_percent / attempts) * 100) / 100 : null,
            avg_time_ms: attempts ? Math.round(v.avg_time_ms / attempts) : null,
            attempts: attempts,
            questions: questions,
            difficulty: 'Fácil',
          });
        }
        const overallP = (total_questions > 0) ? Math.round((total_correct / total_questions) * 10000) / 100 : null;
        const overallTime = (time_count > 0) ? Math.round(total_time_ms / time_count) : null;
        if (mounted) {
          setQuizzes(out);
          setAttemptsByQuiz(attemptsMap);
          setOverallPercent(overallP);
          setOverallAvgTimeMs(overallTime);
        }
      } catch (e) {
        console.error('Error loading quiz aggregates', e);
      }
    };
    load();
    return () => { mounted = false };
  }, []);

  // Carrega scans ao ativar a aba de histórico
  useEffect(() => {
    let mounted = true;
    const loadScans = async () => {
      setScansLoading(true);
      let abortController: AbortController | null = null;
      let timeoutId: any = null;
      // clear previous error
      try {
        setScansError && setScansError(null);
      } catch (_) {}
      try {
        const token = (useAuthStore.getState() as any).token;
        const headers: any = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;

        // use AbortController to avoid hangs in mobile network
        abortController = new AbortController();
        const signal = abortController.signal;
        // timeout after 8 seconds
        timeoutId = setTimeout(() => {
          try {
            abortController && abortController.abort();
          } catch (_) {}
        }, 8000);

        const resp = await fetch(`${API}/scans/`, { headers, signal });
        if (!resp.ok) {
          console.warn('Failed to load scans', resp.status);
          if (mounted) {
            try { setScansError && setScansError('Falha ao carregar histórico'); } catch (_) {}
          }
          return;
        }
        const items = await resp.json();
        if (mounted) setScans(items || []);
      } catch (e) {
        console.error('Error loading scans', e);
        if (mounted) {
          // Preserve previous scans on transient errors; just record an error message
          try { setScansError && setScansError('Falha ao carregar histórico'); } catch (_) {}
        }
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
        if (mounted) setScansLoading(false);
        // cleanup abort controller reference
        abortController = null;
      }
    };
    if (activeTab === 'historico') loadScans();
    return () => { mounted = false };
  }, [activeTab]);

  const handleLogout = async () => {
    await setToken(null);
    try {
      if (setUser) await setUser(null);
      console.log('Token de usuário removido. Realizando logout.');
    } catch (e) {
      console.error('Failed to clear user data', e);
    }
  };
  return (
    <SafeAreaView style={styles.container}>
      <RNStatusBar barStyle="dark-content" backgroundColor="#FFFFFF" translucent={false} />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        {/* Header com perfil */}
        <View style={styles.header}>
          <View style={styles.profileSection}>
            <Image 
              source={ avatarUri ? { uri: avatarUri } : (user?.avatar ? { uri: user.avatar } : { uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name ?? 'Usuário')}&background=E9D9FF&color=6B46C1&rounded=true` }) }
              style={styles.profileImage}
            />
            <View style={styles.greetingSection}>
              <Text style={styles.greetingText}>{greeting},</Text>
              <Text style={styles.userName}>{user?.name ?? 'Usuário'}</Text>
            </View>
          </View>
          {/*
            Notification (bell) icon - aparece ao lado do nome do usuário, canto direito.
            Comentado para remover visualmente; mantenho o bloco para possível restauração.

            <TouchableOpacity style={styles.notificationButton}>
              <Image source={roundIcon} style={styles.notificationIcon} />
            </TouchableOpacity>
          */}
        </View>

        {/* Resumo Quizzes */}
        <Text style={styles.sectionTitle}>Resumo Quizzes</Text>
        
        {/* Cards de estatísticas */}
        <View style={styles.statsWrapper}>
          <View style={styles.statsContainer}>
            <View style={[styles.statsCard, styles.successCard]}>
              <View style={styles.statsContent}>
                <Text style={styles.statsPercentage}>{overallPercent != null ? `${overallPercent}%` : '—'}</Text>
                <Text style={styles.statsLabel}>De acerto nos Quizzes</Text>
              </View>
              <View style={styles.statsIcon}>
                <Image source={targetIcon} style={styles.iconImage} />
              </View>
            </View>

            <View style={[styles.statsCard, styles.timeCard]}>
              <View style={styles.statsContent}>
                <View style={styles.timeContainer}>
                  <Text style={styles.statsTime}>{overallAvgTimeMs != null ? `${Math.floor((overallAvgTimeMs/1000)/60)}:${String(Math.floor((overallAvgTimeMs/1000)%60)).padStart(2,'0')}` : '—'}</Text>
                  <Text style={styles.minutesLabel}>Minutos</Text>
                </View>
                <Text style={styles.statsLabel}>Tempo médio</Text>
              </View>
              <View style={styles.statsIcon}>
                <Image source={alarmClockIcon} style={styles.iconImage} />
              </View>
            </View>
          </View>
          {/* chart card removed intentionally */}
        </View>

        {/* Pesquisar instrumento */}
        <View style={styles.searchSection}>
                {/* Escopo de busca: Instrumentos ou Meus Quizzes */}
                <View style={styles.searchRow}>
                  <View style={styles.searchContainer}>
                    <TextInput
                      style={styles.searchInput}
                      placeholder={'Pesquisar'}
                      placeholderTextColor="rgb(136, 136, 143)"
                      value={searchText}
                      onChangeText={setSearchText}
                      returnKeyType="search"
                      onSubmitEditing={handleSearch}
                    />
                    <TouchableOpacity onPress={handleSearch} accessibilityLabel="Pesquisar">
                      <Image source={lupaIcon} style={styles.lupaIcon} />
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

        {/* Tabs: Meus Quizzes / Histórico de pesquisa (layout igual ao QuizScreen) */}
        <View style={styles.tabsWrapper}>
          <View style={styles.tabsContainer}>
            <View style={styles.tabPill}>
              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'meus' && styles.tabButtonActive]}
                onPress={() => setActiveTab('meus')}
              >
                <Text style={[styles.tabText, activeTab === 'meus' && styles.tabTextActive]}>Meus Quizzes</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'historico' && styles.tabButtonActive]}
                onPress={() => setActiveTab('historico')}
              >
                <Text style={[styles.tabText, activeTab === 'historico' && styles.tabTextActive]}>Histórico de pesquisa</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* removed divider below tabs as requested */}

          {activeTab === 'meus' ? (
            <View style={{ paddingVertical: 12 }}>
              {/* Mostrar 3 attempts mais recentes (data e score) */}
              <View style={styles.quizzesList}>
                {filteredQuizzes !== null ? (
                  filteredQuizzes.length === 0 ? (
                    <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                      <Text style={{ color: 'rgb(111,121,128)' }}>Nenhum quiz encontrado.</Text>
                    </View>
                  ) : (
                    filteredQuizzes.map((q: any, idx: number) => {
                      // Prefer showing data from latestAttempt when available (keeps tile identical to non-filtered list)
                      const latest = q.latestAttempt;
                      let displayPercent: number | null = null;
                      let displayAttempts: number | null = null;
                      if (latest) {
                        const r = latest.report_json || {};
                        if (r.percent != null) displayPercent = Math.round(Number(r.percent));
                        else if (latest.total_score != null && latest.max_score != null) displayPercent = Math.round((Number(latest.total_score) / Number(latest.max_score)) * 100);
                        displayAttempts = 1;
                      } else {
                        displayPercent = (q.avg_percent != null) ? Math.round(Number(q.avg_percent)) : null;
                        displayAttempts = q.attempts != null ? q.attempts : null;
                      }

                      return (
                        <React.Fragment key={String(q.id)}>
                          <View style={styles.quizCard}>
                            <View style={styles.quizLeft}>
                              <View style={styles.avatarCircle}>
                                <Text style={styles.avatarLetter}>{(q.title || 'Q').charAt(0).toUpperCase()}</Text>
                              </View>
                              <View style={styles.quizInfo}>
                                <Text style={styles.quizTitle}>{q.title}</Text>
                                <Text style={styles.quizMeta}>
                                  Média: <Text style={styles.diffText}>{displayPercent != null ? `${displayPercent}%` : '—'}</Text>{'\n'}
                                  Tentativas: <Text style={styles.diffText}>{displayAttempts != null ? displayAttempts : '—'}</Text>
                                </Text>
                              </View>
                            </View>

                            <View style={styles.quizActions}>
                              <TouchableOpacity style={styles.reportButton} onPress={() => {
                                if (latest) {
                                  // build report from latestAttempt (same as non-filtered "Relatório" action)
                                  const r = latest.report_json || {};
                                  const correct = r.correct_count != null ? r.correct_count : null;
                                  const incorrect = r.incorrect_count != null ? r.incorrect_count : null;
                                  const total = r.per_question ? r.per_question.length : ((correct != null || incorrect != null) ? ((correct || 0) + (incorrect || 0) + (r.skipped_count || 0)) : null);
                                  const scoreVal = r.percent != null ? r.percent : (latest.total_score && latest.max_score ? Math.round((latest.total_score / latest.max_score) * 100) : null);
                                  const time_ms = latest.time_spent_ms != null ? latest.time_spent_ms : (r.time_total_ms != null ? r.time_total_ms : null);
                                  openReport({ correct, incorrect, total, score: scoreVal, time_ms, attempts: 1 });
                                  return;
                                }
                                openReportForQuiz(q.id);
                              }}>
                                <Text style={styles.reportText}>Relatório</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                          {idx < filteredQuizzes.length - 1 && <View style={styles.quizDivider} />}
                        </React.Fragment>
                      );
                    })
                  )
                ) : (
                  (() => {
                    const flat: any[] = [];
                    for (const k of Object.keys(attemptsByQuiz)) {
                      for (const a of attemptsByQuiz[k]) flat.push(a);
                    }
                    flat.sort((a, b) => {
                      const fa = a.finished_at ? new Date(a.finished_at).getTime() : 0;
                      const fb = b.finished_at ? new Date(b.finished_at).getTime() : 0;
                      return fb - fa;
                    });
                    const recent = flat.slice(0, 3);
                    if (recent.length === 0) {
                      return (
                        <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                          <Text style={{ color: 'rgb(111,121,128)' }}>Nenhum quiz finalizado recentemente.</Text>
                        </View>
                      );
                    }

                    return recent.map((it: any, idx: number) => {
                      const quizTitle = it.quiz_title || `Quiz ${it.quiz_id}`;
                      const finished = it.finished_at ? new Date(it.finished_at) : null;
                      const dateLabel = finished ? finished.toLocaleDateString() : '—';
                      const score = (it.report_json && it.report_json.percent != null) ? Math.round(it.report_json.percent) : (it.total_score != null && it.max_score != null ? Math.round((it.total_score / it.max_score) * 100) : null);
                      return (
                        <React.Fragment key={String(it.id)}>
                          <View style={styles.quizCard}>
                            <View style={styles.quizLeft}>
                              <View style={styles.avatarCircle}>
                                <Text style={styles.avatarLetter}>{(quizTitle || 'Q').charAt(0).toUpperCase()}</Text>
                              </View>
                              <View style={styles.quizInfo}>
                                <Text style={styles.quizTitle}>{quizTitle}</Text>
                                <Text style={styles.quizMeta}>
                                  Feito dia: <Text style={styles.diffText}>{dateLabel}</Text>{'\n'}
                                  Score: <Text style={styles.diffText}>{score != null ? `${score}%` : '—'}</Text>
                                </Text>
                              </View>
                            </View>

                            <View style={styles.quizActions}>
                              <TouchableOpacity style={styles.reportButton} onPress={() => {
                                const r = it.report_json || {};
                                const correct = r.correct_count != null ? r.correct_count : null;
                                const incorrect = r.incorrect_count != null ? r.incorrect_count : null;
                                const total = r.per_question ? r.per_question.length : ((correct != null || incorrect != null) ? ((correct || 0) + (incorrect || 0) + (r.skipped_count || 0)) : null);
                                const scoreVal = r.percent != null ? r.percent : (it.total_score && it.max_score ? Math.round((it.total_score / it.max_score) * 100) : null);
                                const time_ms = it.time_spent_ms != null ? it.time_spent_ms : (r.time_total_ms != null ? r.time_total_ms : null);
                                openReport({ correct, incorrect, total, score: scoreVal, time_ms, attempts: 1 });
                              }}>
                                <Text style={styles.reportText}>Relatório</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                          {idx < recent.length - 1 && <View style={styles.quizDivider} />}
                        </React.Fragment>
                      );
                    });
                  })()
                )}
              </View>
            </View>
          ) : (
            <>
              <View style={styles.historyContainer}>
                {scansLoading ? (
                  <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                    <Text style={{ color: 'rgb(111,121,128)' }}>Carregando histórico...</Text>
                  </View>
                ) : scansError ? (
                  <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                    <Text style={{ color: 'rgb(111,121,128)' }}>{scansError}</Text>
                  </View>
                ) : ( (filteredScans !== null ? filteredScans : scans).length === 0 ? (
                  <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                    <Text style={{ color: 'rgb(111,121,128)' }}>Nenhum histórico de busca ainda.</Text>
                  </View>
                ) : (
                  (filteredScans !== null ? filteredScans : scans).map((it: any) => {
                    // if item is a quiz entry produced by search, render accordingly
                    if (it.__type === 'quiz') {
                      return (
                        <TouchableOpacity
                          key={`quiz-${String(it.id)}`}
                          style={styles.historyCard}
                          onPress={() => openReportForQuiz(it.id)}
                        >
                          <View style={styles.historyContent}>
                            <View style={[styles.historyIcon, { alignItems: 'center', justifyContent: 'center' }]}>
                              <Text style={{ fontWeight: '700', color: '#6B46C1' }}>{(it.title || 'Q').charAt(0).toUpperCase()}</Text>
                            </View>
                            <View style={styles.historyTextContainer}>
                              <Text style={styles.historyTitle}>{it.title}</Text>
                              <Text style={styles.historySubtitle}>{it.avg_percent != null ? `Média: ${it.avg_percent}%` : ''}</Text>
                            </View>
                          </View>
                          <View style={styles.historyDivider} />
                        </TouchableOpacity>
                      );
                    }

                    const title = it.instrument_name || it.result_label || '—';
                    const subtitle = it.instrument_resume || (it.result_label ? `Resultado: ${it.result_label} (${Math.round((it.result_confidence || 0) * 100)}%)` : 'Descrição não disponível');
                    const getScanImage = (row: any) => {
                      if (row.instrument_photo) return { uri: row.instrument_photo };
                      const label = (row.instrument_name || row.result_label || '').toLowerCase();
                      if (label.includes('metzenbaum') || label.includes('tesoura')) return tesouraMetImg;
                      if (label.includes('crile')) return crileImg;
                      if (label.includes('backhaus')) return backhausImg;
                      if (label.includes('anatômica') || label.includes('anatomica')) return anatomicaImg;
                      return tesouraMetImg;
                    };
                    return (
                      <TouchableOpacity
                        key={String(it.id)}
                        style={styles.historyCard}
                        onPress={() => {
                          const paramsToPass: any = {
                            id: it.instrument_id ? String(it.instrument_id) : undefined,
                            name: it.instrument_name ?? it.result_label ?? undefined,
                            description: it.instrument_resume ?? it.instrument_description ?? undefined,
                            resume: it.instrument_resume ?? undefined,
                            photo: it.instrument_photo ?? it.photo ?? undefined,
                            main_functions: it.main_functions ?? undefined,
                            types: it.types ?? undefined,
                            application: it.application ?? undefined,
                            blade_and_usage: it.blade_and_usage ?? undefined,
                            similars: it.similars ?? undefined,
                          };

                          if (it.instrument_id) {
                            navigation.navigate('InstrumentDetail', paramsToPass);
                            return;
                          }
                          if (it.instrument_name) {
                            navigation.navigate('InstrumentDetail', paramsToPass);
                            return;
                          }
                          navigation.navigate('InstrumentNotFound', { imageUri: paramsToPass.photo ?? undefined });
                        }}
                      >
                        <View style={styles.historyContent}>
                          <Image source={getScanImage(it)} style={styles.historyIcon} resizeMode="contain" />
                          <View style={styles.historyTextContainer}>
                            <Text style={styles.historyTitle}>{title}</Text>
                            <Text style={styles.historySubtitle}>{subtitle}</Text>
                          </View>
                        </View>
                        <View style={styles.historyDivider} />
                      </TouchableOpacity>
                    );
                  })
                ))}
              </View>
            </>
          )}
        </View>

        {/* Botão temporário de logout - removeremos depois */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.logoutButtonText}>Sair</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Report modal */}
      <Modal visible={reportModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Relatório do Quiz</Text>
            {selectedReport ? (
              <View style={styles.modalBody}>
                {/* If the report has detailed fields (correct/incorrect/total) show them, otherwise show aggregated score/time */}
                {selectedReport.correct != null || selectedReport.incorrect != null ? (
                  <>
                    <Text style={styles.modalLine}>Acertos: <Text style={styles.modalValue}>{selectedReport.correct ?? 0}</Text></Text>
                    <Text style={styles.modalLine}>Erros: <Text style={styles.modalValue}>{selectedReport.incorrect ?? 0}</Text></Text>
                    <Text style={styles.modalLine}>Total: <Text style={styles.modalValue}>{selectedReport.total ?? 0}</Text></Text>
                  </>
                ) : null}

                {selectedReport.score != null ? (
                  <Text style={styles.modalLine}>Nota final: <Text style={styles.modalValue}>{formatScore(selectedReport.score)}</Text></Text>
                ) : null}

                {selectedReport.time_ms != null ? (
                  <Text style={styles.modalLine}>Tempo: <Text style={styles.modalValue}>{`${Math.floor((selectedReport.time_ms/1000)/60)}:${String(Math.floor((selectedReport.time_ms/1000)%60)).padStart(2,'0')}`}</Text></Text>
                ) : null}

                {selectedReport.attempts != null ? (
                  <Text style={styles.modalLine}>Tentativas: <Text style={styles.modalValue}>{selectedReport.attempts}</Text></Text>
                ) : null}
              </View>
            ) : (
              <Text style={styles.modalLine}>Nenhum relatório disponível.</Text>
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCloseButton} onPress={closeReport}>
                <Text style={styles.modalCloseText}>Fechar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem}>
          <Image source={navCasaSelectedIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => navigation.navigate('Instruments')}
        >
          <Image source={instrumentoIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Quiz')}>
          <Image source={quizIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => navigation.navigate('Settings')}
        >
          <Image source={require('../../assets/images/Settings.png')} style={styles.navIcon} />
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 20,
    gap: 105,
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  profileImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  greetingSection: {
    flexDirection: 'column',
  },
  greetingText: {
    fontSize: 15,
    color: '#4A5055',
    fontWeight: '300',
    fontFamily: 'Poppins',
  },
  userName: {
    fontSize: 15,
    color: '#4A5055',
    fontWeight: 'bold',
    fontFamily: 'Poppins',
  },
  notificationButton: {
    padding: 8,
  },
  notificationIcon: {
    width: 45,
    height: 45,
    resizeMode: 'contain',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgb(74, 80, 85)',
    fontFamily: 'Poppins',
    marginBottom: 16,
    marginTop: 10,
  },
  statsWrapper: {
    backgroundColor: 'rgb(179, 223, 255)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  statsCard: {
    borderRadius: 12,
    padding: 8,
    flexDirection: 'column',
    justifyContent: 'flex-start',
    position: 'relative',
  },
  successCard: {
    backgroundColor: '#FFFFFF80',
    flex: 0.65,
  },
  timeCard: {
    backgroundColor: '#FFFFFF80',
    flex: 0.40,
  },
  chartCard: {
    backgroundColor: '#FFFFFF80',
    marginBottom: 20,
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  statsContent: {
    flex: 1,
  },
  statsPercentage: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#4A5055',
    fontFamily: 'Poppins',
  },
  statsTime: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#4A5055',
    fontFamily: 'Poppins',
  },
  timeContainer: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  minutesLabel: {
    fontSize: 6,
    fontWeight: '600',
    color: '#4A5055',
    fontFamily: 'Poppins',
  },
  statsLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6F7980',
    fontFamily: 'Poppins',
    marginTop: 2,
  },
  statsIcon: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  iconImage: {
    width: 30,
    height: 30,
    resizeMode: 'contain',
  },
  chartIconImage: {
    width: 30,
    height: 30,
    resizeMode: 'contain',
  },
  chartPlaceholder: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 8,
    gap: 4,
  },
  chartBar: {
    width: 12,
    borderRadius: 0,
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    width: '100%',
    gap: 24,
  },
  chartLeftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  chartLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6F7980',
    fontFamily: 'Poppins',
    lineHeight: 22,
  },
  chartBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
  searchSection: {
    marginBottom: 20,
    marginTop: 10,
  },
  tabsWrapper: {
    marginBottom: 12,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    borderRadius: 12,
    overflow: 'hidden',
  },
  tabPill: {
    width: '100%',
    maxWidth: 336,
    backgroundColor: 'rgb(242,242,243)',
    borderRadius: 12,
    flexDirection: 'row',
    padding: 6,
    alignSelf: 'center'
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
  tabTextActive: {
    color: 'rgb(74,80,85)',
    fontWeight: '600',
  },
  tabText: {
    fontSize: 14,
    color: '#6F7980',
    fontFamily: 'Poppins',
    fontWeight: '600',
  },
  
  tabsDivider: {
    height: 1,
    backgroundColor: 'rgba(60,60,67,0.08)',
    marginTop: 12,
    marginBottom: 12,
  },
  searchTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#4A5055',
    fontFamily: 'Poppins',
    marginBottom: 12,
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
  /* removed search-scope / results styles (now single-field search) */
  historyContainer: {
    gap: 0,
    paddingBottom: 20,
  },
  historyCard: {
    backgroundColor: 'rgb(255, 255, 255)',
    paddingVertical: 8,
    flexDirection: 'column',
  },
  historyContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 0,
    paddingVertical: 8,
  },
  historyIcon: {
    width: 60,
    height: 60,
    backgroundColor: 'rgb(255, 255, 255)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  historyTextContainer: {
    flex: 1,
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '400',
    color: 'rgb(74, 80, 85)',
    fontFamily: 'Poppins',
    marginBottom: 0,
  },
  historySubtitle: {
    fontSize: 12,
    fontWeight: '400',
    color: 'rgb(111, 121, 128)',
    fontFamily: 'Poppins',
    lineHeight: 18,
  },
  historyDivider: {
    height: 1,
    backgroundColor: 'rgb(60, 60, 67)',
    width: '100%',
    opacity: 0.1,
  },
  /* Meus Quizzes styles */
  quizzesList: {
    paddingBottom: 8,
  },
  quizCard: {
    // Removido fundo arredondado para que o divisor fique fora do "balão"
    backgroundColor: 'transparent',
    borderRadius: 0,
    paddingVertical: 12,
    paddingHorizontal: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 0,
  },
  quizLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#E9D9FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarLetter: {
    fontSize: 20,
    fontWeight: '700',
    color: '#6B46C1',
  },
  quizInfo: {
    flex: 1,
  },
  quizTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgb(74,80,85)',
    marginBottom: 6,
  },
  quizMeta: {
    fontSize: 13,
    color: 'rgb(111,121,128)',
    lineHeight: 18,
  },
  diffText: {
    color: 'rgb(70, 183, 109)',
    fontWeight: '600'
  },
  quizActions: {
    marginLeft: 12,
    alignItems: 'flex-end',
    justifyContent: 'center'
  },
  continueButton: {
    backgroundColor: 'rgb(95,189,255)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 18,
    marginBottom: 8,
  },
  continueText: {
    color: '#fff',
    fontWeight: '700',
  },
  abandonButton: {
    backgroundColor: 'rgb(255,95,95)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 18,
  },
  abandonText: {
    color: '#fff',
    fontWeight: '600',
  },
  reportButton: {
    backgroundColor: 'rgb(95,189,255)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportText: {
    color: '#fff',
    fontWeight: '700',
  },
  quizDivider: {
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
  /* Modal styles for report */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: 'rgb(74,80,85)',
    marginBottom: 12,
  },
  modalBody: {
    marginBottom: 16,
  },
  modalLine: {
    fontSize: 15,
    color: 'rgb(74,80,85)',
    marginBottom: 6,
  },
  modalValue: {
    fontWeight: '700',
    color: 'rgb(74,80,85)'
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalCloseButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: 'rgb(95,189,255)'
  },
  modalCloseText: {
    color: '#fff',
    fontWeight: '700',
  },
});

export default HomeScreen;