import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, Image, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Dimensions, BackHandler } from 'react-native';
import API from '@/config/api';
import { useAuthStore } from '@/store/authStore';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';

const banner = require('../../assets/images/Frame 1171.png'); // usar mesma imagem do QuizStartScreen
const logoPlaceholder = require('../../assets/images/Logo.png');
const returnIcon = require('../../assets/images/Return.png');
//const heartIcon = require('../../assets/images/Badges Favorite Search.png');
// usersIcon removed per UI request
const playIcon = require('../../assets/images/play button.png');
// certIcon removed per UI request

const TrackDetailScreen: React.FC<any> = ({ navigation, route }: any) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);
  // Accept a `trail` object via navigation params. Use defaults when absent.
  const initialTrail = route?.params?.trail ?? {
    title: 'Titulo da Trilha',
    summary: 'Resumo da trilha com informações importantes sobre o conteúdo e objetivos.',
    category: 'Hemostasia',
    banner: banner,
    students: 120,
    quizzes: [
      { id: 'q1', title: 'Nome do Quiz', difficulty: 'Fácil', questions: 10, completed: 10 },
      { id: 'q2', title: 'Nome do Quiz', difficulty: 'Médio', questions: 12, completed: 3 },
      { id: 'q3', title: 'Nome do Quiz', difficulty: 'Médio', questions: 10, completed: 0 },
      { id: 'q4', title: 'Nome do Quiz', difficulty: 'Difícil', questions: 15, completed: 0 }
    ],
    status: 'Finalizado'
  };

  const token = useAuthStore((s: any) => s.token);
  const userRole = useAuthStore((s: any) => s.user?.role ?? null);
  const [remoteTrail, setRemoteTrail] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const trialAttemptId = route?.params?.trialAttemptId ?? null;
  const trialQuizzes = route?.params?.trialQuizzes ?? null;
  const [attemptData, setAttemptData] = useState<any | null>(null);

  // If we have an id, attempt to fetch fresh trail details from the backend.
  useEffect(() => {
    const id = route?.params?.trail?.id ?? initialTrail.id;
    if (!id) return;
    let mounted = true;
    const fetchTrail = async () => {
      setLoading(true);
      try {
        // If we have a trialAttemptId, try to resolve attempt data first (gives trial_id and quizzes/progress)
        let attemptQuizzes: any[] | null = null;
        let resolvedTrialId: number | null = null;
        const taId = route?.params?.trialAttemptId ?? null;
        if (taId) {
          try {
            const taHeaders: any = { 'Accept': 'application/json' };
            if (token) taHeaders['Authorization'] = `Bearer ${token}`;
            const taResp = await fetch(`${API}/trials/attempts/${taId}`, { headers: taHeaders });
            if (taResp.ok) {
              const taData = await taResp.json();
              resolvedTrialId = taData.trial_id ?? null;
              attemptQuizzes = taData.quizzes ?? null;
            }
          } catch (e) {
            // ignore attempt fetch failures and continue to fetch trial by provided id
          }
        }

        const fetchId = resolvedTrialId ?? id;
        // If user is admin/manager, use admin endpoint; otherwise use public endpoint to avoid 403
        const managers = ['super_admin','prof_saude','estagiario'];
        const isManager = userRole && managers.includes(userRole);
        const url = isManager ? `${API}/trials/${fetchId}` : `${API}/public/trials/${fetchId}`;
        const headers: any = { 'Accept': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const resp = await fetch(url, { method: 'GET', headers });
        if (!mounted) return;
        if (resp.ok) {
          const data = await resp.json();
          console.log('[TrackDetail] fetched trial data.quizzes ->', data.quizzes);
          // normalize backend fields to match UI expectations
          const rawBanner = data.image ?? data.banner ?? null;
          const resolvedBanner = (() => {
            if (!rawBanner) return null;
            if (typeof rawBanner === 'number') return rawBanner; // local asset
            if (typeof rawBanner === 'string') {
              if (rawBanner.startsWith('http') || rawBanner.startsWith('data:')) return rawBanner;
              // prefix with API host if backend returns a relative path like '/static/...'
              try {
                const host = API.toString ? API.toString() : String(API);
                return host.replace(/\/$/, '') + (rawBanner.startsWith('/') ? rawBanner : '/' + rawBanner);
              } catch (e) {
                return rawBanner;
              }
            }
            return null;
          })();

          const normalized = {
            id: data.id,
            title: data.name ?? data.title,
            summary: data.resume ?? data.summary,
            category: data.category,
            banner: resolvedBanner,
            students: data.num_students ?? data.students ?? 0,
            quizzes: (data.quizzes || []).map((q: any) => ({ id: q.id, title: q.title, difficulty: 'Fácil', questions: getQuestionCount(q), completed: 0 })) ,
            status: data.status ?? (data.is_active ? 'Ativa' : 'Não iniciada')
          };
          // If this view was reached from a trial attempt, prefer the `trialQuizzes` passed via navigation
          try {
            const passed = route?.params?.trialQuizzes;
            const passedAttempt = route?.params?.trialAttemptId;
            const dataQuizById: Record<string | number, any> = {};
            if (Array.isArray(data.quizzes)) {
              for (const dq of data.quizzes) dataQuizById[dq.id] = dq;
            }
            if (Array.isArray(passed) && passed.length > 0 && passedAttempt) {
                normalized.quizzes = passed.map((q: any) => {
                  const id = q.id ?? q.quiz_id;
                  const fallback = dataQuizById[id] ?? null;
                  const title = q.title ?? q.name ?? (fallback ? (fallback.title ?? fallback.name ?? '') : '');
                  const questions = getQuestionCount(q) || (fallback ? getQuestionCount(fallback) : 0);
                  return { id, title, difficulty: 'Fácil', questions, completed: 0 };
                });
            } else if ((Array.isArray(normalized.quizzes) && normalized.quizzes.length === 0) && Array.isArray(passed) && passed.length > 0) {
              // fallback: if no trialAttemptId provided, only use passed quizzes when remote is empty
              normalized.quizzes = passed.map((q: any) => {
                const id = q.id ?? q.quiz_id;
                const fallback = dataQuizById[id] ?? null;
                const title = q.title ?? q.name ?? (fallback ? (fallback.title ?? fallback.name ?? '') : '');
                const questions = getQuestionCount(q) || (fallback ? getQuestionCount(fallback) : 0);
                return { id, title, difficulty: 'Fácil', questions, completed: 0 };
              });
            }
          } catch (e) {}
          setRemoteTrail(normalized);
        } else {
          // unauthorized or not found: silently fallback to provided data
          setRemoteTrail(null);
          // If admin route failed (for example 401/403), try the public endpoint as a fallback
          try {
            const pubUrl = `${API}/public/trials/${id}`;
            const pubResp = await fetch(pubUrl, { method: 'GET', headers: { 'Accept': 'application/json' } });
            if (!mounted) return;
            if (pubResp.ok) {
              const pdata = await pubResp.json();
              console.log('[TrackDetail] fetched public trial pdata.quizzes ->', pdata.quizzes);
              const rawBanner = pdata.image ?? pdata.banner ?? null;
              const resolvedBanner = (() => {
                if (!rawBanner) return null;
                if (typeof rawBanner === 'number') return rawBanner;
                if (typeof rawBanner === 'string') {
                  if (rawBanner.startsWith('http') || rawBanner.startsWith('data:')) return rawBanner;
                  try {
                    const host = API.toString ? API.toString() : String(API);
                    return host.replace(/\/$/, '') + (rawBanner.startsWith('/') ? rawBanner : '/' + rawBanner);
                  } catch (e) {
                    return rawBanner;
                  }
                }
                return null;
              })();

              const normalized = {
                id: pdata.id,
                title: pdata.name ?? pdata.title,
                summary: pdata.resume ?? pdata.summary,
                category: pdata.category,
                banner: resolvedBanner,
                students: pdata.num_students ?? pdata.students ?? 0,
                quizzes: (pdata.quizzes || []).map((q: any) => ({ id: q.id, title: q.title, difficulty: 'Fácil', questions: getQuestionCount(q), completed: 0 })),
                status: pdata.status ?? (pdata.is_active ? 'Ativa' : 'Não iniciada')
              };
              // Prefer quizzes from the trial attempt when available — simplified fallback
              // attemptQuizzes and passed quizzes (from navigation params) are best-effort sources
                if (Array.isArray(attemptQuizzes) && attemptQuizzes.length > 0) {
                normalized.quizzes = attemptQuizzes.map((q: any) => ({ id: q.id ?? q.quiz_id, title: q.title ?? q.name ?? '', difficulty: 'Fácil', questions: getQuestionCount(q), completed: 0 }));
              }
              setRemoteTrail(normalized);
            }
          } catch (e) {
            setRemoteTrail(null);
          }
        }
      } catch (e) {
        setRemoteTrail(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchTrail();
    return () => { mounted = false; };
  }, [route?.params?.trail?.id, token]);

  // If we have a trial attempt id, fetch attempt progress so we can display per-quiz progress
  useEffect(() => {
    let mounted = true;
    const fetchAttempt = async () => {
      if (!trialAttemptId) {
        setAttemptData(null);
        return;
      }
      try {
        const headers: any = { 'Accept': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const resp = await fetch(`${API}/trials/attempts/${trialAttemptId}`, { headers });
        if (!mounted) return;
        if (resp.ok) {
          const data = await resp.json();
          console.log('[TrackDetail] fetched attempt data.quizzes ->', data.quizzes);
          setAttemptData(data);
        } else {
          setAttemptData(null);
        }
      } catch (e) {
        setAttemptData(null);
      }
    };
    fetchAttempt();
    return () => { mounted = false; };
  }, [trialAttemptId, token]);

  const trail = remoteTrail ?? initialTrail;
  const WINDOW_WIDTH = Dimensions.get('window').width;
  // Helper: reduz um título às primeiras N palavras (usado apenas nesta tela)
  const summarizeTitle = (t: string | undefined | null, maxWords = 6) => {
    if (!t || typeof t !== 'string') return '';
    const parts = t.trim().split(/\s+/);
    if (parts.length <= maxWords) return t;
    return parts.slice(0, maxWords).join(' ') + '...';
  };
  // Helper: derive question count from various possible backend shapes
  const getQuestionCount = (q: any) => {
    const src = q && q.quiz ? q.quiz : q;
    if (!src) return 0;
    if (typeof src.num_questions === 'number') return src.num_questions;
    if (typeof src.questions === 'number') return src.questions;
    if (Array.isArray(src.questions)) return src.questions.length;
    if (typeof src.questions_count === 'number') return src.questions_count;
    return 0;
  };
  const renderItem = (q: any) => {
    const title = q.title;
    const difficulty = q.difficulty ?? 'Fácil';
    // total points fallback: prefer report.max_score, then questions (1pt each)
    let totalPoints = q.questions ?? 0;
    let symbol = 'X';
    let scoreText = `0 / ${totalPoints}`;
    try {
      if (attemptData && Array.isArray(attemptData.quizzes)) {
        const found = attemptData.quizzes.find((tq: any) => Number(tq.quiz_id) === Number(q.id));
        if (found) {
          // try to get max/total points from report if present
          const rep = found.report || {};
          const maxFromReport = (rep && typeof rep === 'object' && (rep.max_score != null)) ? Number(rep.max_score) : null;
          if (maxFromReport !== null && !isNaN(maxFromReport) && maxFromReport > 0) totalPoints = maxFromReport;
          // if quiz was graded (score present), show OK and score
          if (found.score != null) {
            symbol = 'OK';
            scoreText = `${Number(found.score)} / ${totalPoints}`;
          } else if (found.report && typeof found.report === 'object' && found.report.total_score != null) {
            symbol = 'OK';
            scoreText = `${Number(found.report.total_score)} / ${totalPoints}`;
          } else {
            // not done yet
            symbol = 'X';
            scoreText = `0 / ${totalPoints}`;
          }
        }
      }
    } catch (e) {
      // fallback stays
    }

    const completed = symbol === 'OK';
    // Debug: log quizzes that still resolve to zero questions so we can inspect backend shape
    try {
      const qc = getQuestionCount(q);
      if (qc === 0) {
        console.log('[TrackDetail] quiz has 0 questions ->', q);
      }
    } catch (e) {}

    return (
      <View style={styles.item}>
        <View style={styles.itemLeft}>
          <View style={styles.itemLetterBox}>
            <Text style={styles.itemLetter}>D</Text>
          </View>

          <View style={styles.itemContentColumn}>
            <Text style={styles.itemTitle} numberOfLines={2} ellipsizeMode="tail">{title}</Text>
            <View style={styles.metaCenter}>
              <Text style={styles.itemMeta}>Dificuldade: <Text style={styles.itemMetaValue}>{difficulty}</Text></Text>
              <View style={styles.metaRight}>
                <Text style={[styles.statusSymbol, completed ? styles.statusGreen : styles.statusWarning]}>{completed ? '✓' : '!'}</Text>
                <View style={styles.pill}><Text style={styles.pillText}>{scoreText}</Text></View>
              </View>
            </View>
          </View>
        </View>

        {/* status symbol moved into the meta row to appear left of the question-count pill */}
      </View>
    );
  };
  // Handler que executa PATCH para marcar a tentativa como 'aborted'
  const abortTrialAttempt = async () => {
    if (!trialAttemptId) return false;
    try {
      const headers: any = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const resp = await fetch(`${API}/trials/attempts/${trialAttemptId}`, { method: 'PATCH', headers, body: JSON.stringify({ status: 'aborted' }) });
      if (!resp.ok) {
        try {
          const err = await resp.json();
          const msg = err?.detail ? (typeof err.detail === 'string' ? err.detail : JSON.stringify(err.detail)) : 'Não foi possível encerrar a trilha.';
          Alert.alert('Erro', msg);
        } catch (e) {
          Alert.alert('Erro', 'Não foi possível encerrar a trilha.');
        }
        return false;
      }
      // Atualiza estado local para refletir que tentativa foi abortada
  setAttemptData((prev: any) => ({ ...(prev || {}), status: 'aborted' }));
      return true;
    } catch (e) {
      Alert.alert('Erro', 'Falha ao encerrar a trilha.');
      return false;
    }
  };

  // Handler do botão de voltar da UI
  const handleBackPress = () => {
    // Se estamos dentro de uma tentativa em andamento, confirmar antes de voltar
    if (trialAttemptId) {
      const status = attemptData?.status ?? null;
      if (!status || status === 'in_progress') {
        Alert.alert(
          'Encerrar trilha?',
          'Deseja encerrar (abortar) esta tentativa da trilha? Ao confirmar, a tentativa será encerrada e não poderá ser retomada.',
          [
            { text: 'Continuar', style: 'cancel' },
            { text: 'Encerrar trilha', style: 'destructive', onPress: async () => {
              const ok = await abortTrialAttempt();
              if (ok) {
                // voltar para lista de trilhas
                navigation.replace('Tracks');
              }
            } }
          ]
        );
        return;
      }
    }
    navigation.goBack();
  };

  // Intercepta botão físico 'back' do Android enquanto a tentativa está em progresso
  useEffect(() => {
    const onHardwareBack = () => {
      if (trialAttemptId) {
        const status = attemptData?.status ?? null;
        if (!status || status === 'in_progress') {
          Alert.alert(
            'Encerrar trilha?',
            'Deseja encerrar (abortar) esta tentativa da trilha? Ao confirmar, a tentativa será encerrada e não poderá ser retomada.',
            [
              { text: 'Continuar', style: 'cancel' },
              { text: 'Encerrar trilha', style: 'destructive', onPress: async () => {
                const ok = await abortTrialAttempt();
                if (ok) navigation.replace('Tracks');
              } }
            ]
          );
          return true; // consumed
        }
      }
      return false; // default behavior
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onHardwareBack);
    return () => { try { sub.remove(); } catch (e) {} };
  }, [trialAttemptId, attemptData, token]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 160 }} showsVerticalScrollIndicator={false}>
          <View style={[styles.headerRow, { paddingTop: headerTop, paddingHorizontal: 20, minHeight: headerTop + 44 }]}> 
            <TouchableOpacity accessibilityLabel="Voltar" style={[styles.backButton, { position: 'absolute', left: 20, top: headerTop }]} onPress={() => handleBackPress()}>
              <Image source={returnIcon} style={styles.backImage} />
            </TouchableOpacity>
            <View style={[styles.headerTitleWrap, { height: 44, top: headerTop }]} pointerEvents="none">
              <Text style={styles.title}>Detalhes da Trilha</Text>
            </View>
          </View>

          <View style={styles.topSection}>
            <View style={styles.titleRow}>
              <Text style={styles.trackTitle}>{trail.title}</Text>
                {/* Heart icon (favoritar) - aparece no canto direito ao lado do título da trilha */}
                {/*
                <TouchableOpacity style={styles.heartInline} onPress={() => {}}>
                  <Image source={heartIcon} style={styles.heartImage} />
                </TouchableOpacity>
                */}
            </View>

            {/* summary + category */}
            <Text style={[styles.trackSubtitle, { marginBottom: 8 }]}>{trail.summary}</Text>
            <Text style={styles.trackSubtitle}>Conteúdo de <Text style={styles.hemoText}>{trail.category}</Text></Text>

            {trail.banner ? (
              typeof trail.banner === 'number' ? (
                <Image source={trail.banner} style={styles.banner} />
              ) : (
                <Image source={{ uri: trail.banner }} style={styles.banner} />
              )
            ) : (
              <View style={[styles.bannerContainer, styles.bannerPlaceholder]}>
                <Image source={logoPlaceholder} style={styles.placeholderLogo} resizeMode="contain" />
              </View>
            )}

            <View style={[styles.statsRow, { justifyContent: 'center' }]}>
              <View style={styles.statRowItemCenter}>
                <View style={styles.statRowItemCenterInner}>
                  <Image source={playIcon} style={styles.statIcon} />
                  <Text style={styles.statText}><Text style={styles.statNumber}>{trail.quizzes?.length ?? 0}</Text> Quizzes</Text>
                </View>
                <View style={styles.activeUnderline} />
              </View>
            </View>
          </View>

          <View style={styles.quizzesWrapper}>
            {trail.quizzes && trail.quizzes.length > 0 ? (
              trail.quizzes.map((q: any) => (
                <View key={q.id} style={{ marginBottom: 8 }}>
                  {/* quiz cards are NOT clickable when viewing a trail; only 'Iniciar Trilha' starts the sequence */}
                  {renderItem(q)}
                </View>
              ))
            ) : (
              <Text style={{ textAlign: 'center', color: 'rgb(111,121,128)' }}>Nenhum quiz encontrado para esta trilha.</Text>
            )}
          </View>
          {/* Abandonar trilha (aparece quando há uma tentativa em progresso) */}
          {trialAttemptId && ((attemptData?.status ?? 'in_progress') === 'in_progress') && (
            <TouchableOpacity style={styles.abandonButton} onPress={() => handleBackPress()}>
              <Text style={styles.abandonText}>Abandonar Trilha</Text>
            </TouchableOpacity>
          )}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: headerTop ? headerTop : 16, alignItems: 'center' }]}> 
          <TouchableOpacity style={[styles.startButtonFooter, { alignSelf: 'center', minWidth: 220 }]} onPress={async () => {
            // determine progress
            const total = Array.isArray(trail.quizzes) ? trail.quizzes.length : 0;
            let completed = 0;
            if (attemptData && Array.isArray(attemptData.quizzes)) {
              for (const tq of attemptData.quizzes) {
                if (tq && (tq.score != null || (tq.report && Object.keys(tq.report).length > 0))) completed += 1;
              }
            }

            const labelNoneDone = 'Começar Trilha';
            const labelContinue = 'Continuar Trilha';
            const labelFinish = 'Finalizar Trilha';

            // helper to open QuizStart screen (the QuizStartScreen will create/handle attempts)
            // optional taOverride and tqList allow passing the just-created trialAttemptId and quizzes
            const createAndOpenQuiz = async (quizId: number | string, taOverride?: number | null, tqList?: any[] | null) => {
              // Instead of creating the attempt here, navigate to QuizStartScreen where the user
              // sees the start page; that screen will create/resume the attempt and navigate to questions.
              navigation.navigate('QuizStart', { quiz: { id: quizId }, trialAttemptId: (taOverride ?? trialAttemptId), trialQuizzes: (tqList ?? trialQuizzes) });
            };

            // decide action
            if (completed === total && total > 0 && trialAttemptId) {
              // Finalizar trilha: ensure we have the latest trial attempt rows and assemble per_quiz_reports
              try {
                if (!trialAttemptId) return;
                let taData = attemptData;
                // if we don't have attemptData or it lacks quizzes, fetch fresh data from server
                if (!taData || !Array.isArray(taData.quizzes) || taData.quizzes.length === 0) {
                  try {
                    const headersGet: any = { Accept: 'application/json' };
                    if (token) headersGet['Authorization'] = `Bearer ${token}`;
                    const r = await fetch(`${API}/trials/attempts/${trialAttemptId}`, { headers: headersGet });
                    if (r.ok) {
                      taData = await r.json();
                      setAttemptData(taData);
                    }
                  } catch (e) {
                    // ignore and proceed to build best-effort perReports below
                  }
                }

                const perReports: any[] = [];
                // ensure attempt is in progress before trying to finish
                const taStatus = taData?.status ?? null;
                if (taStatus && taStatus !== 'in_progress') {
                  // attempt already finished or aborted — surface helpful message and redirect appropriately
                  if (taStatus === 'finished') {
                    // if server already finished, show result screen if available
                    const trialId = taData?.trial_id ?? trail.id ?? route?.params?.trail?.id ?? null;
                    const finalReport = taData?.report ?? taData?.report_json ?? null;
                    if (finalReport) {
                      navigation.replace('TrialResult', { trialAttemptId, trialId, trialQuizzes, trialReport: finalReport });
                      return;
                    }
                    Alert.alert('Atenção', 'Esta tentativa já foi finalizada.');
                    navigation.replace('TrackDetail', { trail: { id: trialId }, trialAttemptId, trialQuizzes });
                    return;
                  }
                  if (taStatus === 'aborted') {
                    Alert.alert('Atenção', 'Esta tentativa foi abortada e não pode ser finalizada.');
                    navigation.replace('Tracks');
                    return;
                  }
                }

                if (taData && Array.isArray(taData.quizzes) && taData.quizzes.length > 0) {
                  for (const tq of taData.quizzes) {
                    perReports.push({ quiz_id: tq.quiz_id, score: tq.score ?? (tq.report?.total_score ?? 0), report_json: tq.report ?? null });
                  }
                } else {
                  // fallback: build perReports from trialQuizzes with zero scores to satisfy backend validation
                  if (Array.isArray(trialQuizzes) && trialQuizzes.length > 0) {
                    for (const tq of trialQuizzes) {
                      const qid = tq.id ?? tq.quiz_id;
                      perReports.push({ quiz_id: qid, score: 0, report_json: null });
                    }
                  }
                }

                // If still empty, abort with message
                if (!Array.isArray(perReports) || perReports.length === 0) {
                  Alert.alert('Erro', 'Não foi possível finalizar a trilha: não há dados de quizzes para enviar.');
                  return;
                }

                const headersFinish: any = { 'Content-Type': 'application/json' };
                if (token) headersFinish['Authorization'] = `Bearer ${token}`;
                const resp = await fetch(`${API}/trials/attempts/${trialAttemptId}/finish`, { method: 'POST', headers: headersFinish, body: JSON.stringify({ per_quiz_reports: perReports }) });
                if (!resp.ok) {
                  // try to surface server message
                  try {
                    const err = await resp.json();
                    const msg = err?.detail ? (typeof err.detail === 'string' ? err.detail : JSON.stringify(err.detail)) : 'Não foi possível finalizar a trilha.';
                    Alert.alert('Erro', msg);
                  } catch (e) {
                    Alert.alert('Erro', 'Não foi possível finalizar a trilha.');
                  }
                  return;
                }
                const finalReport = await resp.json();
                const trialId = trail.id ?? route?.params?.trail?.id ?? null;
                navigation.replace('TrialResult', { trialAttemptId, trialId, trialQuizzes, trialReport: finalReport });
                return;
              } catch (e) {
                Alert.alert('Erro', 'Falha ao finalizar a trilha.');
                return;
              }
            }

            // If none done: start from first quiz (either via existing trialAttempt or create a trial attempt)
            if (completed === 0) {
              // if we have a trialAttemptId, start first incomplete quiz; else start trial
              if (trialAttemptId) {
                // find first incomplete
                let targetQuizId: number | null = null;
                if (attemptData && Array.isArray(attemptData.quizzes) && attemptData.quizzes.length > 0) {
                  const found = attemptData.quizzes.find((tq: any) => !tq.report && tq.score == null);
                  if (found) targetQuizId = found.quiz_id;
                }
                if (!targetQuizId && Array.isArray(trialQuizzes) && trialQuizzes.length > 0) {
                  targetQuizId = trialQuizzes[0].id ?? trialQuizzes[0].quiz_id;
                }
                if (!targetQuizId) {
                  Alert.alert('Erro', 'Nenhum quiz disponível para iniciar.');
                  return;
                }
                await createAndOpenQuiz(targetQuizId);
                return;
              }

              // no trialAttemptId: create trial attempt and start first quiz
              const id = trail.id ?? route?.params?.trail?.id ?? initialTrail.id;
              if (!id) {
                Alert.alert('Erro', 'ID da trilha inválido');
                return;
              }
              try {
                const headers: any = { 'Content-Type': 'application/json' };
                if (token) headers['Authorization'] = `Bearer ${token}`;
                const resp = await fetch(`${API}/trials/${id}/start`, { method: 'POST', headers });
                if (!resp.ok) {
                  Alert.alert('Erro', 'Não foi possível iniciar a trilha');
                  return;
                }
                const data = await resp.json();
                const taId = data.trial_attempt_id ?? data.trialAttemptId ?? null;
                const quizzes = data.quizzes ?? [];
                if (!taId || !Array.isArray(quizzes) || quizzes.length === 0) {
                  Alert.alert('Erro', 'Resposta inválida ao iniciar a trilha');
                  return;
                }
                const first = quizzes[0];
                const firstQuizId = first.id ?? first.quiz_id;
                // create single-quiz attempt for the first quiz and pass trialAttemptId + quizzes so QuizQuestion continues the trial
                await createAndOpenQuiz(firstQuizId, taId, quizzes);
                return;
              } catch (e) {
                Alert.alert('Erro', 'Falha ao iniciar a trilha');
                return;
              }
            }

            // Otherwise some done but not all: continue to next incomplete
            try {
              // find next incomplete
              let targetQuizId: number | null = null;
              if (attemptData && Array.isArray(attemptData.quizzes) && attemptData.quizzes.length > 0) {
                const found = attemptData.quizzes.find((tq: any) => !tq.report && tq.score == null);
                if (found) targetQuizId = found.quiz_id;
              }
              if (!targetQuizId && Array.isArray(trialQuizzes) && trialQuizzes.length > 0) {
                // fallback to first
                targetQuizId = trialQuizzes[0].id ?? trialQuizzes[0].quiz_id;
              }
              if (!targetQuizId) {
                Alert.alert('Erro', 'Nenhum quiz disponível para continuar.');
                return;
              }
              await createAndOpenQuiz(targetQuizId);
            } catch (e) {
              Alert.alert('Erro', 'Falha ao continuar a trilha.');
            }
          }}>
            <Text style={{ color: '#fff', fontWeight: '700' }}>{(() => {
              const total = Array.isArray(trail.quizzes) ? trail.quizzes.length : 0;
              let completed = 0;
              if (attemptData && Array.isArray(attemptData.quizzes)) {
                for (const tq of attemptData.quizzes) {
                  if (tq && (tq.score != null || (tq.report && Object.keys(tq.report).length > 0))) completed += 1;
                }
              }
              if (total > 0 && completed === total) return 'Finalizar Trilha';
              if (completed === 0) return 'Começar Trilha';
              return 'Continuar Trilha';
            })()}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 12
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center'
  },
  backImage: { width: 35, height: 35, resizeMode: 'contain' },
  headerTitleWrap: { position: 'absolute', left: 0, right: 0, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '700', color: 'rgb(74,80,85)', textAlign: 'center' },
  heartButton: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  heartImage: { width: 28, height: 28, resizeMode: 'contain' },
  heartWrap: { width: 44, height: 44 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 6 },
  heartInline: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  /* Heart icon appears here (favorite action) */
  topSection: { paddingHorizontal: 16 },
  trackTitle: { fontSize: 16, fontWeight: '700', marginTop: 8 },
  trackSubtitle: { color: 'rgb(88, 100, 112)', marginBottom: 12 },
  hemoText: { fontWeight: '700', fontSize: 14, lineHeight: 24, color: '#7B66FF' },
  bannerContainer: { width: '100%', height: 140, borderRadius: 12, overflow: 'hidden', backgroundColor: '#ccc' },
  banner: { width: '100%', height: 140, borderRadius: 12, resizeMode: 'cover', backgroundColor: '#ccc' },
  bannerPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgb(244,241,255)' },
  placeholderLogo: { width: 140, height: 140 },
  statusSymbol: { fontSize: 20, marginRight: 12, fontWeight: '700' },
  statusGreen: { color: 'rgb(52,199,89)' },
  statusRed: { color: 'rgb(231,76,60)' },
  statusWarning: { color: 'rgb(255,193,7)' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingHorizontal: 8 },
  statRowItem: { flexDirection: 'row', alignItems: 'center' },
  statIcon: { width: 18, height: 18, tintColor: 'rgb(95,189,255)', resizeMode: 'contain' },
  statNumber: { fontWeight: '700', color: 'rgb(59, 130, 246)' },
  statText: { marginLeft: 8, fontSize: 14, color: 'rgb(47, 52, 58)' },
  statRowItemCenter: { flexDirection: 'column', alignItems: 'center', justifyContent: 'center' },
  statRowItemCenterInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  activeUnderline: { height: 3, backgroundColor: 'rgb(95,189,255)', width: 80, borderRadius: 2, marginTop: 6 },
  statLabel: { fontSize: 12, color: 'rgb(102,102,102)' },
  quizzesWrapper: { backgroundColor: 'rgb(242,243,245)', borderRadius: 16, padding: 12, marginTop: 16, marginHorizontal: 16 },
  item: { backgroundColor: '#fff', borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  itemLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  itemLetterBox: { width: 64, height: 64, borderRadius: 12, backgroundColor: 'rgb(244,241,255)', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  itemLetter: { fontSize: 28, fontWeight: '700', color: 'rgb(123,102,255)' },
  itemInfo: { flex: 1, marginLeft: 8 },
  itemContentColumn: { flex: 1, marginLeft: 8, justifyContent: 'center' },
  metaCenter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginLeft: 12 },
  metaRight: { flexDirection: 'row', alignItems: 'center' },
  itemTitle: { fontSize: 16, fontWeight: '600', color: 'rgb(47, 52, 58)' },
  itemMeta: { fontSize: 12, color: 'rgb(111,121,128)' },
  itemMetaValue: { color: 'rgb(52,199,89)', fontWeight: '700' },
  itemRight: { marginLeft: 8, flexDirection: 'row', alignItems: 'center' },
  pill: { backgroundColor: 'rgb(94,179,255)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  pillText: { color: '#fff', fontWeight: '700' },
  abandonButton: { marginHorizontal: 16, marginTop: 16, borderRadius: 24, borderWidth: 1, borderColor: 'rgb(231,76,60)', paddingVertical: 12, alignItems: 'center' },
  abandonText: { color: '#4A5055', fontWeight: '600', fontFamily: 'Inter', fontSize: 17, lineHeight: 21 },
  footer: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: '#FFFFFF', borderTopWidth: 0 },
  startButtonFooter: { backgroundColor: 'rgb(95,189,255)', paddingVertical: 12, paddingHorizontal: 18, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});

export default TrackDetailScreen;