import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Dimensions } from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StackScreenProps } from '@react-navigation/stack';
import API from '@/config/api';
import { useAuthStore } from '@/store/authStore';

const placeholderImg = require('../../assets/images/Frame 1171.png');
const returnIcon = require('../../assets/images/Return.png');

type RootStackParamList = {
  Quiz: undefined;
  QuizStart: { quiz?: any, trialAttemptId?: number, trialQuizzes?: any } | undefined;
  QuizQuestion: undefined;
};

type Props = StackScreenProps<RootStackParamList, 'QuizStart'>;

const QuizStartScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);
  const token = useAuthStore((s) => s.token);

  const passedQuiz = route?.params?.quiz;
  const trialAttemptId = route?.params?.trialAttemptId ?? null;
  const trialQuizzes = route?.params?.trialQuizzes ?? null;
  const [quiz, setQuiz] = useState<any | null>(passedQuiz ?? null);
  const [loading, setLoading] = useState(false);

  // Helper: reduz um título às primeiras N palavras (usado apenas nesta tela)
  const summarizeTitle = (t: string | undefined | null, maxWords = 4) => {
    if (!t || typeof t !== 'string') return '';
    const parts = t.trim().split(/\s+/);
    if (parts.length <= maxWords) return t;
    return parts.slice(0, maxWords).join(' ') + '...';
  };

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      // Fetch public quiz details when we don't have full data locally.
      // Previously we only fetched when resume was missing; that prevented
      // fetching when the passed quiz had a resume but no image. Now we
      // fetch unless we already have both resume AND image.
      const qid = route?.params?.quiz?.id;
      if (!qid) return;
      if (quiz && quiz.resume != null && quiz.image != null) return;
      setLoading(true);
      try {
        const resp = await fetch(`${API}/public/quizzes/${qid}`);
        if (!mounted) return;
        if (resp.ok) {
          const data = await resp.json();
          // merge into existing quiz object if present, prefer already provided fields
          setQuiz((prev: any) => ({ ...(prev || {}), ...data }));
        }
      } catch (e) {
        // ignore
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  return (
    <LinearGradient colors={['rgb(208,228,255)', 'rgb(240,248,255)']} start={[0,0]} end={[0,1]} style={{ flex: 1 }}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={[styles.headerRow, { paddingTop: headerTop, paddingHorizontal: 20, minHeight: headerTop + 44 }]}> 
          <TouchableOpacity accessibilityLabel="Voltar" style={[styles.backButton, { position: 'absolute', left: 20, top: headerTop }]} onPress={() => navigation.goBack()}>
            <Image source={returnIcon} style={styles.backImage} />
          </TouchableOpacity>
          <View style={[styles.headerTitleWrap, { height: 44, top: headerTop }]} pointerEvents="none">
            <Text style={styles.title} numberOfLines={1} ellipsizeMode="tail">{summarizeTitle(quiz?.title ?? 'Titulo do Quiz', 3)}</Text>
          </View>
          <View style={styles.headerRightPlaceholder} />
        </View>

        <LinearGradient colors={['rgb(208,228,255)', 'rgb(240,248,255)']} start={[0,0]} end={[1,1]} style={styles.cardWrap}>
          <Text style={styles.cardTitle}>{summarizeTitle(quiz?.title ?? 'Título do Quiz', 6)}</Text>
          {/* show quiz cover when available. Prefer dedicated `quiz.image`, then question.photo, then legacy `quiz.resume` when it contains a path/URL */}
          {(() => {
            const maybeImage = quiz ? (quiz.image || quiz.photo || quiz.resume) : null;
            let uri: string | null = null;
            if (typeof maybeImage === 'string' && maybeImage) {
              const v = maybeImage.trim();
              if (v.startsWith('/static/') || v.startsWith('static/')) uri = `${API}${v}`;
              else if (v.startsWith('http://') || v.startsWith('https://') || v.startsWith('data:')) uri = v;
            }
            return uri ? <Image source={{ uri }} style={styles.heroImage} /> : <Image source={placeholderImg} style={styles.heroImage} />;
          })()}

          <Text style={styles.description}>
            {(() => {
              const r = quiz?.resume;
              if (!r) return 'Breve resumo sobre o quiz não disponível.';
              // If resume looks like a path/URL/data URL, we treat it as image (legacy) and don't show as text
              if (typeof r === 'string') {
                const s = r.trim();
                if (s.startsWith('/static/') || s.startsWith('static/') || s.startsWith('http://') || s.startsWith('https://') || s.startsWith('data:')) return '';
                return s;
              }
              // fallback: show stringified value
              return String(r);
            })()}
          </Text>

          <TouchableOpacity style={styles.startButton} onPress={async () => {
            // Ao iniciar, garantir que só exista UMA tentativa em progresso por usuário.
            // Se houver uma tentativa em progresso diferente desta, avisar e oferecer:
            //  - Retomar a tentativa em progresso
            //  - Abandonar a tentativa em progresso e iniciar nova
            //  - Cancelar
            if (!token) {
              Alert.alert('Autenticação necessária', 'Você precisa estar logado para iniciar um quiz.', [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Entrar', onPress: () => navigation.navigate('Login') }
              ]);
              return;
            }
            if (!quiz || !quiz.id) {
              Alert.alert('Erro', 'Quiz inválido.');
              return;
            }

            setLoading(true);
            try {
              const headers: any = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };
              // consultar tentativas em progresso
              const inResp = await fetch(`${API}/attempts?status=in_progress`, { headers });
              if (inResp.ok) {
                const attempts = await inResp.json();
                if (Array.isArray(attempts) && attempts.length > 0) {
                  const existing = attempts[0];
                  // se a tentativa em progresso for do mesmo quiz, só retomar
                  if (existing.quiz_id === quiz.id) {
                    navigation.navigate('QuizQuestion', { attemptId: existing.id, quiz, trialAttemptId, trialQuizzes });
                    return;
                  }

                  // caso seja de outro quiz: se estamos dentro de uma trilha, não permitimos abandonar/alterar
                  if (trialAttemptId) {
                    Alert.alert('Atenção', 'Existe uma tentativa em progresso de outro quiz. Não é possível abandonar ou iniciar outra tentativa enquanto estiver dentro de uma trilha. Volte para a tela da trilha.');
                    return;
                  }

                  // caso seja de outro quiz e não estivermos em trilha, perguntar ao usuário o que deseja fazer
                  Alert.alert(
                    'Quiz em progresso',
                    'Você já tem um quiz em progresso. Deseja retomar, abandonar e iniciar este quiz, ou cancelar?',
                    [
                      { text: 'Cancelar', style: 'cancel' },
                      { text: 'Retomar', onPress: () => {
                        // navegar para a tentativa existente
                        navigation.navigate('QuizQuestion', { attemptId: existing.id, quiz: { id: existing.quiz_id, title: existing.quiz_title ?? 'Quiz' }, trialAttemptId, trialQuizzes });
                      }},
                      { text: 'Abandonar e iniciar novo', style: 'destructive', onPress: async () => {
                        try {
                          // marcar existente como aborted
                          await fetch(`${API}/attempts/${existing.id}`, { method: 'PATCH', headers, body: JSON.stringify({ status: 'aborted' }) });
                        } catch (e) {
                          // ignore; still try to create new
                        }
                        // criar nova tentativa
                        try {
                          const body = { quiz_id: quiz.id };
                          const resp = await fetch(`${API}/attempts`, { method: 'POST', headers, body: JSON.stringify(body) });
                          if (!resp.ok) {
                            if (resp.status === 401) {
                              Alert.alert('Sessão expirada', 'Sua sessão expirou. Faça login novamente.', [
                                { text: 'OK', onPress: () => navigation.navigate('Login') }
                              ]);
                              return;
                            }
                            Alert.alert('Erro', `Não foi possível iniciar o quiz (${resp.status})`);
                            return;
                          }
                          const data = await resp.json();
                          navigation.navigate('QuizQuestion', { attemptId: data.id, quiz, trialAttemptId, trialQuizzes });
                        } catch (e) {
                          Alert.alert('Erro', 'Falha ao iniciar tentativa');
                        }
                      }}
                    ],
                    { cancelable: true }
                  );
                  return;
                }
              }

              // sem tentativa em progresso -> criar normalmente
              const body = { quiz_id: quiz.id };
              const createResp = await fetch(`${API}/attempts`, { method: 'POST', headers, body: JSON.stringify(body) });
                if (!createResp.ok) {
                if (createResp.status === 401) {
                  Alert.alert('Sessão expirada', 'Sua sessão expirou. Faça login novamente.', [
                    { text: 'OK', onPress: () => navigation.navigate('Login') }
                  ]);
                  return;
                }
                if (createResp.status === 409) {
                  // conflito: outra tentativa em progresso (race). Ler detalhe e oferecer opções.
                  try {
                    const det = await createResp.json();
                    const existing = det && det.attempt ? det.attempt : null;
                      if (existing) {
                        // If we're inside a trial, do not offer to abandon the other attempt
                        if (trialAttemptId && existing.quiz_id !== quiz.id) {
                          Alert.alert('Atenção', 'Já existe uma tentativa em progresso de outro quiz. Não é possível abandonar ela enquanto estiver em uma trilha. Volte para a trilha para continuar.');
                          return;
                        }
                        Alert.alert(
                          'Quiz em progresso',
                          `Já existe uma tentativa em progresso: ${existing.quiz_title ?? 'Quiz'}. Deseja retomar ou abandonar e iniciar novo?`,
                          [
                            { text: 'Cancelar', style: 'cancel' },
                            { text: 'Retomar', onPress: () => navigation.navigate('QuizQuestion', { attemptId: existing.id, quiz: { id: existing.quiz_id, title: existing.quiz_title }, trialAttemptId, trialQuizzes }) },
                            { text: 'Abandonar e iniciar novo', style: 'destructive', onPress: async () => {
                              try {
                                await fetch(`${API}/attempts/${existing.id}`, { method: 'PATCH', headers, body: JSON.stringify({ status: 'aborted' }) });
                              } catch (e) {}
                              try {
                                const r2 = await fetch(`${API}/attempts`, { method: 'POST', headers, body: JSON.stringify(body) });
                                if (r2.ok) {
                                  const d2 = await r2.json();
                                  navigation.navigate('QuizQuestion', { attemptId: d2.id, quiz, trialAttemptId, trialQuizzes });
                                  return;
                                }
                              } catch (e) {}
                              Alert.alert('Erro', 'Não foi possível iniciar nova tentativa');
                            }}
                          ],
                          { cancelable: true }
                        );
                        return;
                      }
                  } catch (e) {
                    // fallthrough
                  }
                }
                Alert.alert('Erro', `Não foi possível iniciar o quiz (${createResp.status})`);
                return;
              }
              const data = await createResp.json();
              navigation.navigate('QuizQuestion', { attemptId: data.id, quiz, trialAttemptId, trialQuizzes });

            } catch (e) {
              Alert.alert('Erro', 'Falha ao iniciar tentativa');
            } finally {
              setLoading(false);
            }
          }}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.startButtonText}>Iniciar Quiz</Text>}
          </TouchableOpacity>
        </LinearGradient>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF'
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 40
  },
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
  backImage: {
    width: 35,
    height: 35,
    resizeMode: 'contain'
  },
  headerTitleWrap: { position: 'absolute', left: 0, right: 0, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '700', color: 'rgb(74,80,85)', textAlign: 'center', maxWidth: Dimensions.get('window').width - 140, marginLeft: 16 },
  headerRightPlaceholder: { width: 44, height: 44 },
  cardWrap: { alignSelf: 'center', width: '100%', maxWidth: 337, borderRadius: 24, paddingTop: 18, paddingHorizontal: 16, paddingBottom: 24, marginTop: 12, shadowColor: 'rgb(123,102,255)', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 8, elevation: 6 },
  cardTitle: { fontSize: 18, fontWeight: '500', color: 'rgb(74,80,85)', marginBottom: 12 },
  heroImage: { width: '100%', height: 196, borderRadius: 20, backgroundColor: '#E6F3FF', marginBottom: 16, resizeMode: 'cover' },
  description: { fontSize: 16, color: 'rgb(30,30,30)', lineHeight: 22, marginBottom: 28 },
  startButton: { backgroundColor: 'rgb(95,189,255)', paddingVertical: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  startButtonText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});

export default QuizStartScreen;
