import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, Image, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import API from '@/config/api';
import { useAuthStore } from '@/store/authStore';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';

const banner = require('../../assets/images/Frame 1171.png'); // usar mesma imagem do QuizStartScreen
const returnIcon = require('../../assets/images/Return.png');
const heartIcon = require('../../assets/images/Badges Favorite Search.png');
const usersIcon = require('../../assets/images/users 1.png');
const playIcon = require('../../assets/images/play button.png');
const certIcon = require('../../assets/images/certificate.png');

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
        const url = `${API}/trials/${id}`;
        const headers: any = { 'Accept': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const resp = await fetch(url, { method: 'GET', headers });
        if (!mounted) return;
        if (resp.ok) {
          const data = await resp.json();
          // normalize backend fields to match UI expectations
          const normalized = {
            id: data.id,
            title: data.name ?? data.title,
            summary: data.resume ?? data.summary,
            category: data.category,
            banner: data.image ?? data.banner,
            students: data.num_students ?? data.students ?? 0,
            quizzes: (data.quizzes || []).map((q: any) => ({ id: q.id, title: q.title, difficulty: 'Fácil', questions: q.num_questions ?? q.num_questions, completed: 0 })) ,
            status: data.status ?? (data.is_active ? 'Ativa' : 'Não iniciada')
          };
          setRemoteTrail(normalized);
        } else {
          // unauthorized or not found: silently fallback to provided data
          setRemoteTrail(null);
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
  const renderItem = (title: string, difficulty: string, questions: number, progressText: string) => (
    <View style={styles.item}>
      <View style={styles.itemLeft}>
        <View style={styles.itemLetterBox}>
          <Text style={styles.itemLetter}>D</Text>
        </View>
        <View style={styles.itemInfo}>
          <Text style={styles.itemTitle}>{title}</Text>
          <Text style={styles.itemMeta}>Dificuldade: <Text style={styles.itemMetaValue}>{difficulty}</Text></Text>
          <Text style={styles.itemMeta}>Questões: <Text style={styles.itemMetaValue}>{questions}</Text></Text>
        </View>
      </View>
      <View style={styles.itemRight}> 
        <View style={styles.pill}><Text style={styles.pillText}>{progressText}</Text></View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 160 }} showsVerticalScrollIndicator={false}>
          <View style={[styles.headerRow, { paddingTop: headerTop, paddingHorizontal: 20, minHeight: headerTop + 44 }]}> 
            <TouchableOpacity accessibilityLabel="Voltar" style={[styles.backButton, { position: 'absolute', left: 20, top: headerTop }]} onPress={() => navigation.goBack()}>
              <Image source={returnIcon} style={styles.backImage} />
            </TouchableOpacity>
            <View style={[styles.headerTitleWrap, { height: 44, top: headerTop }]} pointerEvents="none">
              <Text style={styles.title}>Detalhes da Trilha</Text>
            </View>
          </View>

          <View style={styles.topSection}>
            <View style={styles.titleRow}>
              <Text style={styles.trackTitle}>{trail.title}</Text>
              <TouchableOpacity style={styles.heartInline} onPress={() => {/* placeholder for favorite action */}}>
                <Image source={heartIcon} style={styles.heartImage} />
              </TouchableOpacity>
            </View>

            {/* summary + category */}
            <Text style={[styles.trackSubtitle, { marginBottom: 8 }]}>{trail.summary}</Text>
            <Text style={styles.trackSubtitle}>Conteúdo de <Text style={styles.hemoText}>{trail.category}</Text></Text>

            <Image source={typeof trail.banner === 'number' ? trail.banner : { uri: trail.banner }} style={styles.banner} />

            <View style={styles.statsRow}>
              <View style={styles.statRowItem}>
                <Image source={usersIcon} style={styles.statIcon} />
                <Text style={styles.statText}><Text style={styles.statNumber}>{trail.students ?? 0}</Text> Alunos</Text>
              </View>

              <View style={styles.statRowItemCenter}>
                <View style={styles.statRowItemCenterInner}>
                  <Image source={playIcon} style={styles.statIcon} />
                  <Text style={styles.statText}><Text style={styles.statNumber}>{trail.quizzes?.length ?? 0}</Text> Quizzes</Text>
                </View>
                <View style={styles.activeUnderline} />
              </View>

              <View style={styles.statRowItem}>
                <Image source={certIcon} style={styles.statIcon} />
                <Text style={styles.statText}>{trail.status ?? 'Não iniciado'}</Text>
              </View>
            </View>
          </View>

          <View style={styles.quizzesWrapper}>
            {trail.quizzes && trail.quizzes.length > 0 ? (
              trail.quizzes.map((q: any) => (
                <View key={q.id} style={{ marginBottom: 8 }}>
                  {/* quiz cards are NOT clickable when viewing a trail; only 'Iniciar Trilha' starts the sequence */}
                  {renderItem(
                    q.title,
                    q.difficulty ?? 'Fácil',
                    q.questions ?? 0,
                    ((): string => {
                      try {
                        if (attemptData && Array.isArray(attemptData.quizzes)) {
                          const found = attemptData.quizzes.find((tq: any) => Number(tq.quiz_id) === Number(q.id));
                          if (found && found.report) return 'Concluído';
                        }
                      } catch (e) {}
                      return `${String(0).padStart(2,'0')} / ${q.questions ?? 0}`;
                    })()
                  )}
                </View>
              ))
            ) : (
              <Text style={{ textAlign: 'center', color: 'rgb(111,121,128)' }}>Nenhum quiz encontrado para esta trilha.</Text>
            )}
          </View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: headerTop ? headerTop : 16 }]}> 
          {trialAttemptId ? (
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity style={[styles.abandonButton, { borderColor: '#e74c3c' }]} onPress={async () => {
                // abort trial attempt
                try {
                  const headers: any = { 'Content-Type': 'application/json' };
                  if (token) headers['Authorization'] = `Bearer ${token}`;
                  const resp = await fetch(`${API}/trials/attempts/${trialAttemptId}`, { method: 'PATCH', headers, body: JSON.stringify({ status: 'aborted' }) });
                  if (resp.ok) {
                    navigation.navigate('Tracks');
                    return;
                  }
                  Alert.alert('Erro', 'Não foi possível abortar a trilha.');
                } catch (e) {
                  Alert.alert('Erro', 'Falha ao abortar a trilha.');
                }
              }}>
                <Text style={[styles.abandonText, { color: '#e74c3c' }]}>Abortar Trilha</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.startButtonFooter]} onPress={async () => {
                // continue trail: find next incomplete quiz from attemptData or start from first
                try {
                  const headers: any = { 'Accept': 'application/json' };
                  if (token) headers['Authorization'] = `Bearer ${token}`;
                  // If we have attemptData, find first quiz without report
                  let targetQuizId: number | null = null;
                  if (attemptData && Array.isArray(attemptData.quizzes) && attemptData.quizzes.length > 0) {
                    const found = attemptData.quizzes.find((tq: any) => !tq.report);
                    if (found) targetQuizId = found.quiz_id;
                    else if (attemptData.quizzes.length > 0) targetQuizId = attemptData.quizzes[0].quiz_id;
                  }
                  if (!targetQuizId && Array.isArray(trialQuizzes) && trialQuizzes.length > 0) {
                    targetQuizId = trialQuizzes[0].id ?? trialQuizzes[0].quiz_id;
                  }
                  if (!targetQuizId) {
                    Alert.alert('Erro', 'Nenhum quiz disponível para continuar.');
                    return;
                  }
                  // create a new single-quiz attempt for the target quiz
                  const createResp = await fetch(`${API}/attempts`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ quiz_id: targetQuizId }) });
                  if (!createResp.ok) {
                    Alert.alert('Erro', 'Não foi possível iniciar o quiz.');
                    return;
                  }
                  const created = await createResp.json();
                  // navigate directly into the question flow
                  navigation.navigate('QuizQuestion', { attemptId: created.id, quiz: { id: targetQuizId }, trialAttemptId, trialQuizzes });
                } catch (e) {
                  Alert.alert('Erro', 'Falha ao continuar a trilha.');
                }
              }}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>Continuar Trilha</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={[styles.startButtonFooter]} onPress={async () => {
              // start a new trial attempt and immediately start the first quiz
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
                // create single-quiz attempt for the first quiz
                const createResp = await fetch(`${API}/attempts`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ quiz_id: firstQuizId }) });
                if (!createResp.ok) {
                  Alert.alert('Erro', 'Não foi possível iniciar o primeiro quiz da trilha');
                  return;
                }
                const created = await createResp.json();
                navigation.navigate('QuizQuestion', { attemptId: created.id, quiz: { id: firstQuizId }, trialAttemptId: taId, trialQuizzes: quizzes });
              } catch (e) {
                Alert.alert('Erro', 'Falha ao iniciar a trilha');
              }
            }}>
              <Text style={{ color: '#fff', fontWeight: '700' }}>Iniciar Trilha</Text>
            </TouchableOpacity>
          )}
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
  topSection: { paddingHorizontal: 16 },
  trackTitle: { fontSize: 16, fontWeight: '700', marginTop: 8 },
  trackSubtitle: { color: 'rgb(88, 100, 112)', marginBottom: 12 },
  hemoText: { fontWeight: '700', fontSize: 14, lineHeight: 24, color: '#7B66FF' },
  banner: { width: '100%', height: 140, borderRadius: 12, resizeMode: 'cover', backgroundColor: '#ccc' },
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
  itemInfo: { flex: 1 },
  itemTitle: { fontSize: 16, fontWeight: '600', color: 'rgb(47, 52, 58)' },
  itemMeta: { fontSize: 12, color: 'rgb(111,121,128)' },
  itemMetaValue: { color: 'rgb(52,199,89)', fontWeight: '700' },
  itemRight: { marginLeft: 8 },
  pill: { backgroundColor: 'rgb(94,179,255)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  pillText: { color: '#fff', fontWeight: '700' },
  abandonButton: { marginHorizontal: 16, marginTop: 16, borderRadius: 24, borderWidth: 1, borderColor: 'rgb(231,76,60)', paddingVertical: 12, alignItems: 'center' },
  abandonText: { color: '#4A5055', fontWeight: '600', fontFamily: 'Inter', fontSize: 17, lineHeight: 21 },
  footer: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: '#FFFFFF', borderTopWidth: 0 },
  startButtonFooter: { backgroundColor: 'rgb(95,189,255)', paddingVertical: 12, paddingHorizontal: 18, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});

export default TrackDetailScreen;
