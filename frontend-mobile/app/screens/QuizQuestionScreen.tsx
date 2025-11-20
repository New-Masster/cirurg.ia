import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StackScreenProps } from '@react-navigation/stack';
import API from '@/config/api';
import { useAuthStore } from '@/store/authStore';

const heroImg = require('../../assets/images/Frame 1171.png');
const returnIcon = require('../../assets/images/Return.png');

type RootStackParamList = {
  Quiz: undefined;
  QuizStart: undefined;
  QuizQuestion: { attemptId: number; quiz: any; trialAttemptId?: number; trialQuizzes?: any } | undefined;
  QuizResult: any;
};

type Props = StackScreenProps<RootStackParamList, 'QuizQuestion'>;

const QuizQuestionScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);

  const { attemptId, quiz, trialAttemptId, trialQuizzes } = (route?.params || {} as any);
  const token = useAuthStore((s) => s.token);

  const [localQuiz, setLocalQuiz] = useState<any | null>(quiz ?? null);
  const [loading, setLoading] = useState(false);

  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<any[]>([]); // { question_id, selected_answer_id, time_spent_ms, answered_at }
  const [questionStartMs, setQuestionStartMs] = useState<number>(Date.now());

  // load quiz if not provided or if provided quiz is only a summary (no questions)
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const needsFetch = !localQuiz || !Array.isArray(localQuiz.questions) || localQuiz.questions.length === 0;
      if (!needsFetch) return;

      try {
        setLoading(true);
        // if we have an attemptId, read it to get the quiz_id; else try to use localQuiz.id
        let qid: number | null = null;
        if (attemptId) {
          const respA = await fetch(`${API}/attempts/${attemptId}`, { headers: token ? { Authorization: `Bearer ${token}` } : undefined });
          if (!mounted) return;
          if (respA.ok) {
            const a = await respA.json();
            qid = a.quiz_id;
            // if the attempt contains saved answers / index, restore them so the user can resume
            try {
              if (a.answers_json) {
                const saved = a.answers_json as any;
                if (Array.isArray(saved.answers) && saved.answers.length > 0) {
                  setAnswers(saved.answers);
                }
                if (typeof saved.current_index === 'number') {
                  // restore index but guard against negative
                  setIndex(Math.max(0, saved.current_index));
                }
                // reset transient UI selection
                setSelected(null);
                setRevealed(false);
                // set question start timestamp to now so time tracking resumes from resume moment
                setQuestionStartMs(Date.now());
              }
            } catch (e) {
              // ignore malformed saved data
            }
          }
        }
        if (!qid && localQuiz && localQuiz.id) {
          qid = localQuiz.id;
        }
        if (!qid) return;
        const respQ = await fetch(`${API}/public/quizzes/${qid}`);
        if (!mounted) return;
        if (respQ.ok) {
          const qdata = await respQ.json();
          setLocalQuiz(qdata);
        }
      } catch (e) {
        // ignore
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [attemptId, localQuiz, token]);

  const options = (localQuiz && localQuiz.questions && localQuiz.questions[index]) ? localQuiz.questions[index].options.map((o: any) => o.text) : [];

  function onSelect(i: number) {
    if (revealed) return;
    setSelected(i);
    setRevealed(true);
    // persist answer and advance
    if (!localQuiz || !localQuiz.questions || !localQuiz.questions[index]) return;
    const q = localQuiz.questions[index];
    const selectedOpt = q.options[i];
    const elapsed = Date.now() - (questionStartMs || Date.now());
    const ans = {
      question_id: q.id,
      selected_answer_id: selectedOpt.id,
      time_spent_ms: elapsed,
      answered_at: new Date().toISOString()
    };
    const newAnswers = [...answers.filter(a => a.question_id !== q.id), ans];
    setAnswers(newAnswers);

    // save to backend
    (async () => {
      try {
        const headers: any = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        // also compute total time_spent_ms as sum of per-answer times (helps sync)
        const totalTime = newAnswers.reduce((acc: number, a: any) => acc + (a.time_spent_ms ? Number(a.time_spent_ms) : 0), 0);
        await fetch(`${API}/attempts/${attemptId}`, { method: 'PATCH', headers, body: JSON.stringify({ answers_json: { answers: newAnswers }, time_spent_ms: totalTime }) });
      } catch (e) {
        // silently ignore; consider notifying user later
      }

      // after a short delay navigate to next question or finish
      setTimeout(async () => {
        const isLast = index >= ((localQuiz.questions?.length ?? 1) - 1);
        if (!isLast) {
          setIndex(index + 1);
          setSelected(null);
          setRevealed(false);
        } else {
          // finish attempt for single quiz
          try {
            const headers: any = { 'Content-Type': 'application/json' };
            if (token) headers['Authorization'] = `Bearer ${token}`;
            const resp = await fetch(`${API}/attempts/${attemptId}/finish`, { method: 'POST', headers });
            if (!resp.ok) {
              Alert.alert('Erro', 'Falha ao finalizar tentativa');
              return;
            }
            const report = await resp.json();

            // If this quiz is part of a trial attempt, persist per-quiz report and optionally finish the trial
            if (trialAttemptId) {
              try {
                // save current quiz report into the trial attempt row
                const saveHeaders: any = { 'Content-Type': 'application/json' };
                if (token) saveHeaders['Authorization'] = `Bearer ${token}`;
                await fetch(`${API}/trials/attempts/${trialAttemptId}/quiz/${localQuiz.id}/save`, { method: 'POST', headers: saveHeaders, body: JSON.stringify({ score: report.total_score, report_json: report }) });

                // fetch trial attempt to determine order and whether this was the last quiz
                const taResp = await fetch(`${API}/trials/attempts/${trialAttemptId}`, { headers: saveHeaders });
                let taData: any = null;
                if (taResp.ok) taData = await taResp.json();

                // build per_quiz_reports from server-side rows so finish aggregation can use existing saved quizzes
                const perReports: any[] = [];
                if (taData && Array.isArray(taData.quizzes)) {
                  for (const tq of taData.quizzes) {
                    perReports.push({ quiz_id: tq.quiz_id, score: tq.score ?? (tq.report?.total_score ?? 0), report_json: tq.report ?? null });
                  }
                } else {
                  // fallback: send only current
                  perReports.push({ quiz_id: localQuiz.id, score: report.total_score, report_json: report });
                }

                // determine if current quiz is last in trialQuizzes
                let isLastInTrial = false;
                if (Array.isArray(trialQuizzes) && trialQuizzes.length > 0) {
                  const idxInTrial = trialQuizzes.findIndex((x: any) => Number(x.id) === Number(localQuiz.id) || Number(x.quiz_id) === Number(localQuiz.id));
                  if (idxInTrial >= 0 && idxInTrial === trialQuizzes.length - 1) {
                    isLastInTrial = true;
                  }
                }

                if (isLastInTrial) {
                  // finish the trial attempt by posting all per_quiz_reports
                  const finishResp = await fetch(`${API}/trials/attempts/${trialAttemptId}/finish`, { method: 'POST', headers: saveHeaders, body: JSON.stringify({ per_quiz_reports: perReports }) });
                  if (finishResp.ok) {
                    // navigate to TrialResult so user sees the aggregated result
                    const final = await finishResp.json();
                    const trialId = taData?.trial_id ?? null;
                    navigation.replace('TrialResult', { trialAttemptId, trialId, trialQuizzes, trialReport: final });
                    return;
                  } else {
                    // if finishing failed, still return to track detail so user can retry finishing
                    const trialId = taData?.trial_id ?? null;
                    navigation.replace('TrackDetail', { trail: { id: trialId }, trialAttemptId, trialQuizzes });
                    return;
                  }
                } else {
                  // not last: persist saved report and immediately start the next quiz in the trial
                  try {
                    // determine current index and next quiz id from trialQuizzes
                    let idxInTrial = -1;
                    if (Array.isArray(trialQuizzes) && trialQuizzes.length > 0) {
                      idxInTrial = trialQuizzes.findIndex((x: any) => Number(x.id ?? x.quiz_id) === Number(localQuiz.id));
                    }
                    const nextIndex = (idxInTrial >= 0) ? idxInTrial + 1 : 0;
                    const nextItem = Array.isArray(trialQuizzes) && trialQuizzes.length > nextIndex ? trialQuizzes[nextIndex] : null;
                    const nextQuizId = nextItem ? (nextItem.id ?? nextItem.quiz_id) : null;

                    if (!nextQuizId) {
                      // fallback: go back to track detail if we cannot find next
                      const trialId = taData?.trial_id ?? null;
                      navigation.replace('TrackDetail', { trail: { id: trialId }, trialAttemptId, trialQuizzes });
                      return;
                    }

                    // create a new single-quiz attempt for the next quiz
                    const headersCreate: any = { 'Content-Type': 'application/json' };
                    if (token) headersCreate['Authorization'] = `Bearer ${token}`;
                    const createResp = await fetch(`${API}/attempts`, { method: 'POST', headers: headersCreate, body: JSON.stringify({ quiz_id: nextQuizId }) });
                    if (!createResp.ok) {
                      // if failed to create attempt, return to track detail
                      const trialId = taData?.trial_id ?? null;
                      navigation.replace('TrackDetail', { trail: { id: trialId }, trialAttemptId, trialQuizzes });
                      return;
                    }
                    const created = await createResp.json();
                    // navigate to next quiz question
                    navigation.replace('QuizQuestion', { attemptId: created.id, quiz: { id: nextQuizId }, trialAttemptId, trialQuizzes });
                    return;
                  } catch (e) {
                    const trialId = taData?.trial_id ?? null;
                    navigation.replace('TrackDetail', { trail: { id: trialId }, trialAttemptId, trialQuizzes });
                    return;
                  }
                }
              } catch (e) {
                // if any of the trial calls fail, return to TrackDetail so user stays in trial flow
                try {
                  const trialId = null;
                  navigation.replace('TrackDetail', { trail: { id: trialId }, trialAttemptId, trialQuizzes });
                  return;
                } catch (e2) {
                  // as last resort, show quiz result
                  navigation.replace('QuizResult', { report, quiz: localQuiz, trialAttemptId, trialQuizzes });
                  return;
                }
              }
            }

            // not a trial: navigate to quiz result as before
            navigation.replace('QuizResult', { report, quiz: localQuiz, trialAttemptId, trialQuizzes });
          } catch (e) {
            Alert.alert('Erro', 'Falha ao finalizar tentativa');
          }
        }
      }, 500);
    })();
  }

  // reset questionStartMs when index changes so we measure time per question
  useEffect(() => {
    setQuestionStartMs(Date.now());
  }, [index]);

  if (loading || !localQuiz || !Array.isArray(localQuiz.questions) || localQuiz.questions.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  const qobj = (localQuiz.questions && localQuiz.questions[index]) ? localQuiz.questions[index] : null;
  if (!qobj) {
    // Defensive fallback: show loader if questions not ready
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <LinearGradient colors={['rgb(208,228,255)', 'rgb(240,248,255)']} start={[0,0]} end={[0,1]} style={{ flex: 1 }}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.headerRow, { paddingTop: headerTop, paddingHorizontal: 20, minHeight: headerTop + 44 }]}> 
          <TouchableOpacity accessibilityLabel="Voltar" style={[styles.backButton, { position: 'absolute', left: 20, top: headerTop }]} onPress={() => navigation.goBack()}>
            <Image source={returnIcon} style={styles.backImage} />
          </TouchableOpacity>
          <View style={[styles.headerTitleWrap, { height: 44, top: headerTop }]} pointerEvents="none">
            <Text style={styles.title}>{localQuiz.title}</Text>
          </View>
          <View style={styles.headerRightPlaceholder} />
        </View>

        <LinearGradient colors={['rgb(208,228,255)', 'rgb(240,248,255)']} start={[0,0]} end={[1,1]} style={styles.cardWrap}>
          <Text style={styles.sectionLabel}>Questão {index + 1} de {localQuiz.questions.length}</Text>
          {(() => {
            let uri: string | null = null;
            if (qobj && qobj.image && typeof qobj.image === 'string') {
              const v = qobj.image;
              if (v.startsWith('/static/') || v.startsWith('static/')) uri = `${API}${v}`;
              else if (v.startsWith('http') || v.startsWith('data:')) uri = v;
            }
            return uri ? <Image source={{ uri }} style={styles.heroImage} /> : <Image source={heroImg} style={styles.heroImage} />;
          })()}
          <Text style={styles.questionText}>{qobj.text}</Text>

          <View style={styles.optionsRow}>
            {(qobj.options || []).map((opt: any, i: number) => {
              const isSelected = selected === i;
              const styleArr: any[] = [styles.optionButton];
              const textStyle: any[] = [styles.optionText];
              if (revealed) {
                // we don't know correct on client; show selected as active
                if (isSelected) {
                  styleArr.push(styles.optionActive);
                } else {
                  styleArr.push(styles.optionNeutral);
                }
              } else if (isSelected) {
                styleArr.push(styles.optionActive);
              }

              return (
                <TouchableOpacity key={i} style={styleArr} onPress={() => onSelect(i)} activeOpacity={0.9}>
                  <Text style={textStyle}>{opt.text}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.progressRow}>
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: `${Math.round(((index+1)/localQuiz.questions.length)*100)}%` }]} />
            </View>
            <TouchableOpacity style={styles.progressPill} onPress={() => {
              // abort confirmation
              Alert.alert('Abortar quiz', 'Tem certeza que deseja abortar a tentativa?', [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Abortar', style: 'destructive', onPress: async () => {
                  try {
                    const headers: any = { 'Content-Type': 'application/json' };
                    if (token) headers['Authorization'] = `Bearer ${token}`;
                    const payload: any = { status: 'aborted', answers_json: { answers: answers, current_index: index } };
                    const totalMs = answers.reduce((acc: number, a: any) => acc + (a.time_spent_ms ? Number(a.time_spent_ms) : 0), 0);
                    payload.time_spent_ms = totalMs;
                    await fetch(`${API}/attempts/${attemptId}`, { method: 'PATCH', headers, body: JSON.stringify(payload) });
                  } catch (e) {}
                  navigation.navigate('Quiz');
                } }
              ]);
            }}>
              <Text style={styles.progressPillText}>{answers.length} / {localQuiz.questions.length}</Text>
            </TouchableOpacity>
          </View>
          {/* Pause / Abandon buttons */}
          {!trialAttemptId && (
          <View style={styles.controlRow}>
            <TouchableOpacity style={styles.pauseButton} onPress={() => {
              Alert.alert('Pausar quiz', 'Deseja pausar o quiz e voltar mais tarde?', [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Pausar', onPress: async () => {
                  // salvar progresso atual no backend antes de sair
                  try {
                    const headers: any = { 'Content-Type': 'application/json' };
                    if (token) headers['Authorization'] = `Bearer ${token}`;
                    const payload: any = { answers_json: { answers: answers, current_index: index } };
                    // compute total time_spent_ms from per-answer times
                    const totalMs = answers.reduce((acc: number, a: any) => acc + (a.time_spent_ms ? Number(a.time_spent_ms) : 0), 0);
                    payload.time_spent_ms = totalMs;
                    await fetch(`${API}/attempts/${attemptId}`, { method: 'PATCH', headers, body: JSON.stringify(payload) });
                  } catch (e) {
                    Alert.alert('Erro', 'Não foi possível salvar o progresso. Tente novamente.');
                    return;
                  }
                  navigation.navigate('Quiz');
                } }
              ]);
            }}>
              <Text style={styles.pauseButtonText}>Pausar quiz</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.abandonButton} onPress={() => {
              Alert.alert('Abandonar quiz', 'Tem certeza que deseja abandonar a tentativa? Isso marcará a tentativa como finalizada como "aborted".', [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Abandonar', style: 'destructive', onPress: async () => {
                  try {
                    const headers: any = { 'Content-Type': 'application/json' };
                    if (token) headers['Authorization'] = `Bearer ${token}`;
                    const payload: any = { status: 'aborted', answers_json: { answers: answers, current_index: index } };
                    const totalMs = answers.reduce((acc: number, a: any) => acc + (a.time_spent_ms ? Number(a.time_spent_ms) : 0), 0);
                    payload.time_spent_ms = totalMs;
                    await fetch(`${API}/attempts/${attemptId}`, { method: 'PATCH', headers, body: JSON.stringify(payload) });
                  } catch (e) {
                    // opcional: notificar erro
                  }
                  navigation.navigate('Quiz');
                } }
              ]);
            }}>
              <Text style={styles.abandonButtonText}>Abandonar quiz</Text>
            </TouchableOpacity>
          </View>
          )}
        </LinearGradient>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, marginBottom: 12 },
  backButton: { width: 44, height: 44, borderRadius: 100, alignItems: 'center', justifyContent: 'center' },
  backImage: { width: 35, height: 35, resizeMode: 'contain' },
  headerTitleWrap: { position: 'absolute', left: 0, right: 0, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '700', color: 'rgb(74,80,85)', textAlign: 'center' },
  headerRightPlaceholder: { width: 44, height: 44 },

  cardWrap: { alignSelf: 'center', width: '100%', maxWidth: 337, borderRadius: 24, paddingTop: 18, paddingHorizontal: 16, paddingBottom: 24, marginTop: 12, shadowColor: 'rgb(123,102,255)', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 8, elevation: 6 },
  sectionLabel: { fontSize: 18, fontWeight: '500', color: 'rgb(74,80,85)', marginBottom: 12 },
  heroImage: { width: '100%', height: 196, borderRadius: 20, backgroundColor: '#E6F3FF', marginBottom: 16, resizeMode: 'cover' },
  questionText: { fontSize: 16, color: 'rgb(30,30,30)', lineHeight: 24, marginBottom: 18 },

  optionsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 24 },
  optionButton: { width: '48%', paddingVertical: 12, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: 'rgba(123,102,255,0.12)', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2, marginBottom: 12 },
  optionText: { color: 'rgb(74,80,85)', fontSize: 16 },
  optionTextWhite: { color: '#fff' },

  optionActive: { borderColor: 'rgba(95,189,255,0.9)' },
  optionNeutral: { opacity: 0.95 },
  optionCorrect: { backgroundColor: 'rgb(95,189,255)', borderWidth: 0, shadowColor: 'rgba(0,0,0,0.12)', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 4 },
  optionIncorrect: { backgroundColor: 'rgb(224,39,83)', borderWidth: 0, shadowColor: 'rgba(0,0,0,0.12)', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 4 },

  progressRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  progressBarBg: { flex: 1, height: 8, borderRadius: 8, backgroundColor: 'rgba(123,102,255,0.12)', marginRight: 12 },
  progressBarFill: { width: '75%', height: 8, borderRadius: 8, backgroundColor: 'rgb(123,102,255)' },
  progressPill: { width: 80, height: 36, borderRadius: 18, backgroundColor: 'rgb(123,102,255)', justifyContent: 'center', alignItems: 'center', marginLeft: 8, shadowColor: 'rgba(0,0,0,0.12)', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 4 },
  progressPillText: { color: '#fff', fontWeight: '600' },
  controlRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  pauseButton: { flex: 1, marginRight: 8, paddingVertical: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: 'rgba(123,102,255,0.18)' },
  pauseButtonText: { color: 'rgb(74,80,85)', fontWeight: '600' },
  abandonButton: { flex: 1, marginLeft: 8, paddingVertical: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgb(224,39,83)', borderWidth: 0 },
  abandonButtonText: { color: '#fff', fontWeight: '600' },
});

export default QuizQuestionScreen;
