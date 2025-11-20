import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import API from '@/config/api';
import { useAuthStore } from '@/store/authStore';

const TrialResultScreen: React.FC<any> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);
  const trialAttemptId = route?.params?.trialAttemptId ?? null;
  const trialId = route?.params?.trialId ?? route?.params?.trialId ?? null;
  const passedReport = route?.params?.trialReport ?? null;
  const token = useAuthStore((s: any) => s.token);

  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<any | null>(passedReport);
  const [attempt, setAttempt] = useState<any | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!trialAttemptId) return;
      if (passedReport) return;
      setLoading(true);
      try {
        const headers: any = { Accept: 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const resp = await fetch(`${API}/trials/attempts/${trialAttemptId}`, { headers });
        if (!mounted) return;
        if (resp.ok) {
          const data = await resp.json();
          setAttempt(data);
          if (data.report) setReport(data.report);
        }
      } catch (e) {
        // ignore
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [trialAttemptId, token]);

  if (loading) return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator />
    </View>
  );

  const totalScore = report?.total_score ?? attempt?.total_score ?? 0;
  const maxScore = report?.max_score ?? attempt?.max_score ?? 0;
  const percent = report?.percent ?? (maxScore ? Math.round((totalScore / maxScore) * 100) : 0);

  return (
    <SafeAreaView style={styles.container}>
      <View style={{ paddingTop: headerTop, paddingHorizontal: 20, height: headerTop + 44, justifyContent: 'center' }}>
        <Text style={styles.title}>Resultado da Trilha</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View style={styles.card}>
          <Text style={styles.lead}>Resumo</Text>
          <Text style={styles.big}>{percent}%</Text>
          <Text style={styles.small}>{totalScore} / {maxScore} pontos</Text>
        </View>

        <View style={[styles.card, { marginTop: 12 }]}> 
          <Text style={styles.lead}>Por Quiz</Text>
          {Array.isArray(report?.per_quiz) ? (
            report.per_quiz.map((pq: any, idx: number) => (
              <View key={pq.quiz_id || idx} style={styles.row}>
                <Text style={{ fontWeight: '700' }}>{idx + 1}. Quiz {pq.quiz_id}</Text>
                <Text>{pq.score ?? 0} pts</Text>
              </View>
            ))
          ) : (
            <Text style={{ color: '#666' }}>Detalhes não disponíveis</Text>
          )}
        </View>

        <TouchableOpacity style={styles.button} onPress={() => {
          // go back to TrackDetail so user can inspect the trail
          if (trialId) {
            navigation.replace('TrackDetail', { trail: { id: trialId }, trialAttemptId });
            return;
          }
          navigation.navigate('Tracks');
        }}>
          <Text style={styles.buttonText}>Voltar para a Trilha</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  title: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  lead: { fontSize: 16, color: '#333', marginBottom: 8 },
  big: { fontSize: 42, fontWeight: '700', color: '#2B6CB0' },
  small: { fontSize: 14, color: '#666' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f2f2f2' },
  button: { marginTop: 18, backgroundColor: '#5FBDFE', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '700' }
});

export default TrialResultScreen;
