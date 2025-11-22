import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, Animated, Alert } from 'react-native';
import API from '@/config/api';
import { useAuthStore } from '@/store/authStore';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import Svg, { Circle } from 'react-native-svg';

const returnIcon = require('../../assets/images/Return.png');

type RootStackParamList = {
  Quiz: undefined;
  QuizResult: { score: number; total: number; xp: number };
};

type Props = StackScreenProps<RootStackParamList, 'QuizResult'>;

const AnimatedCircle: any = Animated.createAnimatedComponent(Circle as any);

const QuizResultScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);
  const { score = 0, total = 1, xp = 0 } = route.params || {};
  const trialAttemptId = (route.params && (route.params as any).trialAttemptId) || null;
  const trialQuizzes = (route.params && (route.params as any).trialQuizzes) || null;
  const token = useAuthStore((s: any) => s.token);
  // support backend report param
  const report = (route.params && (route.params as any).report) || null;
  const quiz = (route.params && (route.params as any).quiz) || null;
  const [loadingNext, setLoadingNext] = React.useState(false);
  const [trialIdResolved, setTrialIdResolved] = React.useState<number | null>(null);
  let percent = Math.round((score / Math.max(1, total)) * 100);
  let correct = score;
  let incorrect = 0;
  let skipped = 0;
  if (report) {
    percent = Math.round((report.percent ?? 0) || 0);
    correct = report.correct_count ?? (report.total_correct ?? 0);
    incorrect = report.incorrect_count ?? 0;
    skipped = report.skipped_count ?? 0;
  }

  // derive display values
  const displayCorrect = correct ?? 0;
  let displayTotal = total ?? 1;
  if (report) {
    const countsTotal = (report.correct_count ?? 0) + (report.incorrect_count ?? 0) + (report.skipped_count ?? 0);
    if (countsTotal > 0) {
      displayTotal = countsTotal;
    } else if (Array.isArray(report.per_question) && report.per_question.length > 0) {
      displayTotal = report.per_question.length;
    }
  }

  const radius = 96;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;
  const animated = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animated, { toValue: percent, duration: 800, useNativeDriver: false }).start();
  }, [percent]);

  const strokeDashoffset = animated.interpolate({
    inputRange: [0, 100],
    outputRange: [circumference, 0],
  }) as any;

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.headerRow, { paddingTop: headerTop, paddingHorizontal: 20, minHeight: headerTop + 44 }]}> 
        <TouchableOpacity accessibilityLabel="Voltar" style={[styles.backButton, { position: 'absolute', left: 20, top: headerTop }]} onPress={() => navigation.goBack()}>
          <Image source={returnIcon} style={styles.backImage} />
        </TouchableOpacity>
        <View style={[styles.headerTitleWrap, { height: 44, top: headerTop }]} pointerEvents="none">
          <Text style={styles.title}>Quizzers</Text>
        </View>
        <View style={styles.headerRightPlaceholder} />
      </View>

  <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 120 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.cardWrap}>
          <Text style={styles.leadText}>
            Parabéns pelo seu resultado!
          </Text>

          <View style={styles.progressCircleWrap}>
            <View style={styles.progressBadge}><Text style={styles.progressBadgeText}>✓</Text></View>
            <View style={{ width: 220, height: 220, alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={220} height={220} viewBox="0 0 220 220" style={{ transform: [{ rotate: '-90deg' }] }}>
                <Circle
                  cx="110"
                  cy="110"
                  r={radius}
                  stroke="rgba(123,102,255,0.12)"
                  strokeWidth={strokeWidth}
                  fill="transparent"
                />
                <AnimatedCircle
                  cx="110"
                  cy="110"
                  r={radius}
                  stroke="rgb(95,189,255)"
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={strokeDashoffset}
                  fill="transparent"
                />
              </Svg>
              <View style={styles.progressInner} pointerEvents="none">
                <Text style={styles.percentText}>{percent}%</Text>
                <Text style={styles.smallText}>{displayCorrect}/{displayTotal}</Text>
                <Text style={styles.smallText}>Questões</Text>
              </View>
            </View>
            <View style={styles.xpPill}><Text style={styles.xpText}>+{xp} XP</Text></View>
          </View>

          {/* If this quiz belongs to a trial attempt, offer actions: go back to TrackDetail or start next quiz if available */}
          {trialAttemptId ? (
            <View style={{ width: '100%' }}>
              <TouchableOpacity style={[styles.playAgainButton, { marginBottom: 12 }]} onPress={async () => {
                // resolve trial id if we don't have it
                let resolvedId: number | null = trialIdResolved ?? null;
                try {
                  setLoadingNext(true);
                  if (!resolvedId) {
                    try {
                      const headers: any = { 'Accept': 'application/json' };
                      if (token) headers['Authorization'] = `Bearer ${token}`;
                      const resp = await fetch(`${API}/trials/attempts/${trialAttemptId}`, { headers });
                      if (resp.ok) {
                        const ta = await resp.json();
                        resolvedId = ta.trial_id ?? null;
                        setTrialIdResolved(resolvedId);
                      }
                    } catch (e) {
                      // ignore
                    }
                  }
                } catch (e) {
                  // ignore
                } finally {
                  setLoadingNext(false);
                  navigation.navigate('TrackDetail', { trail: { id: resolvedId ?? null }, trialAttemptId, trialQuizzes });
                }
              }}>
                <Text style={styles.playAgainText}>Voltar para a trilha</Text>
              </TouchableOpacity>

              {(() => {
                // determine next quiz from trialQuizzes
                if (!Array.isArray(trialQuizzes) || !quiz) return null;
                const idx = trialQuizzes.findIndex((tq: any) => Number(tq.id) === Number(quiz.id) || Number(tq.quiz_id) === Number(quiz.id));
                if (idx === -1) return null;
                const next = trialQuizzes[idx + 1];
                if (!next) return null;
                const nextQuiz = (typeof next === 'object') ? (next.quiz ?? next) : null;
                const nextQuizPayload = nextQuiz || { id: next.id ?? next.quiz_id, title: next.title ?? next.name ?? 'Próximo Quiz' };
                return (
                  <TouchableOpacity style={[styles.playAgainButton, { backgroundColor: 'rgb(123,102,255)' }]} onPress={async () => {
                    // navigate to QuizStart for next quiz inside the same trial attempt
                    navigation.navigate('QuizStart', { quiz: nextQuizPayload, trialAttemptId, trialQuizzes });
                  }}>
                    <Text style={styles.playAgainText}>Responder próximo quiz</Text>
                  </TouchableOpacity>
                );
              })()}
            </View>
          ) : (
            <TouchableOpacity style={styles.playAgainButton} onPress={() => {
              // After the quiz statistics screen, always return to the quiz list screen
              navigation.navigate('Quiz');
            }}>
              <Text style={styles.playAgainText}>Voltar</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.reportTouch} onPress={() => navigation.navigate('QuizReportProblem')}>
            <Text style={styles.reportText}>Relatar Problema</Text>
          </TouchableOpacity>
          {/* Answer key / gabarito */}
          {report && Array.isArray(report.per_question) && quiz && Array.isArray(quiz.questions) && (
            <View style={[styles.cardWrap, { marginTop: 18, paddingVertical: 12 }]}>
              <Text style={[styles.leadText, { marginBottom: 8 }]}>Gabarito</Text>
              {report.per_question.map((pq: any, idx: number) => {
                const qid = pq.question_id;
                const q = quiz.questions.find((x: any) => x.id === qid) || null;
                const opts = q ? (q.options || []) : [];
                return (
                  <View key={qid} style={{ marginBottom: 12, alignSelf: 'stretch' }}>
                    <Text style={{ fontWeight: '700', marginBottom: 6 }}>{idx + 1}. {q ? q.text : `Questão ${qid}`}</Text>
                    {(opts.length > 0 ? opts : [{ text: 'Opções não disponíveis' }]).map((o: any) => {
                      const isCorrect = o.id === pq.correct_answer_id;
                      const isSelected = o.id === pq.selected_answer_id;
                      const rowStyle: any = { padding: 10, borderRadius: 8, marginBottom: 6, backgroundColor: '#fff' };
                      const textStyle: any = { color: 'rgb(30,30,30)' };
                      if (isCorrect) {
                        rowStyle.backgroundColor = 'rgba(76,175,80,0.12)';
                        textStyle.color = 'rgb(34,99,51)';
                      }
                      if (isSelected && !isCorrect) {
                        rowStyle.backgroundColor = 'rgba(255,59,48,0.08)';
                        textStyle.color = 'rgb(153,33,33)';
                      }
                      return (
                        <View key={o.id || Math.random()} style={rowStyle}>
                          <Text style={textStyle}>{o.text}{isCorrect ? '  ✅' : ''}{isSelected && !isCorrect ? '  ❌' : ''}</Text>
                        </View>
                      );
                    })}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgb(255,255,255)'
},
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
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
  backImage: {
    width: 35,
    height: 35,
    resizeMode: 'contain'
},
  headerTitleWrap: { position: 'absolute', left: 0, right: 0, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '700', color: 'rgb(74,80,85)', textAlign: 'center', fontFamily: 'Poppins' },
  headerRightPlaceholder: { width: 44, height: 44 },

  content: { paddingHorizontal: 20, paddingBottom: 40, alignItems: 'center' },
  cardWrap: { width: '100%', maxWidth: 337, alignItems: 'center', marginTop: 12 },
  leadText: { fontSize: 16, color: 'rgb(30,30,30)', lineHeight: 24, textAlign: 'left', alignSelf: 'stretch', marginBottom: 24 },

  progressCircleWrap: { alignItems: 'center', width: '100%', marginBottom: 28 },
  progressInner: { position: 'absolute', width: 220, height: 220, alignItems: 'center', justifyContent: 'center' },
  percentText: { fontSize: 36, fontWeight: '700', color: 'rgb(74,80,85)' },
  smallText: { fontSize: 16, color: 'rgb(74,80,85)', marginTop: 4 },
  progressBadge: { position: 'absolute', top: -18, width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgb(95,189,255)', alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  progressBadgeText: { color: '#fff', fontSize: 20, fontWeight: '700' },
  xpPill: { position: 'absolute', bottom: -18, backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, elevation: 4 },
  xpText: { color: 'rgb(95,189,255)', fontWeight: '700' },

  playAgainButton: { marginTop: 36, width: '100%', maxWidth: 337, backgroundColor: 'rgb(95,189,255)', paddingVertical: 16, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  playAgainText: { color: '#fff', fontSize: 18, fontWeight: '700' },

  reportTouch: { marginTop: 90},
  reportText: { color: 'rgb(255,59,48)', fontSize: 16, fontWeight: '500' },
});

export default QuizResultScreen;
