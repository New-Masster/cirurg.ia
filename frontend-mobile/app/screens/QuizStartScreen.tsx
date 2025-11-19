import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StackScreenProps } from '@react-navigation/stack';
import API from '@/config/api';
import { useAuthStore } from '@/store/authStore';
import MESSAGES from '../utils/messages';
import { useToast } from '../components/ToastProvider';

const placeholderImg = require('../../assets/images/Frame 1171.png');
const returnIcon = require('../../assets/images/Return.png');

type RootStackParamList = {
  Quiz: undefined;
  QuizStart: { quiz?: any } | undefined;
  QuizQuestion: undefined;
};

type Props = StackScreenProps<RootStackParamList, 'QuizStart'>;

const QuizStartScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);
  const token = useAuthStore((s) => s.token);
  const { showToast } = useToast();

  const passedQuiz = route?.params?.quiz;
  const [quiz, setQuiz] = useState<any | null>(passedQuiz ?? null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (quiz) return;
      // if passedQuiz absent, we expect navigation to include quiz id in params.quiz_id or similar
      const qid = route?.params?.quiz?.id;
      if (!qid) return;
      setLoading(true);
      try {
        const resp = await fetch(`${API}/public/quizzes/${qid}`);
        if (!mounted) return;
        if (resp.ok) {
          const data = await resp.json();
          setQuiz(data);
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
            <Text style={styles.title}>{quiz?.title ?? 'Titulo do Quiz'}</Text>
          </View>
          <View style={styles.headerRightPlaceholder} />
        </View>

        <LinearGradient colors={['rgb(208,228,255)', 'rgb(240,248,255)']} start={[0,0]} end={[1,1]} style={styles.cardWrap}>
          <Text style={styles.cardTitle}>{quiz?.title ?? 'Título do Quiz'}</Text>
          <Image source={placeholderImg} style={styles.heroImage} />
          <Text style={styles.description}>
            Breve resume sobre o quiz: Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
          </Text>

          <TouchableOpacity style={styles.startButton} onPress={async () => {
            // criar tentativa e navegar para a tela de questões
            if (!token) {
              Alert.alert('Autenticação necessária', 'Você precisa estar logado para iniciar um quiz.', [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Entrar', onPress: () => navigation.navigate('Login') }
              ]);
              return;
            }
            if (!quiz || !quiz.id) {
              showToast({ title: MESSAGES.titles.invalid, message: 'Quiz inválido.', type: 'error' });
              return;
            }
            try {
              setLoading(true);
              // create attempt
              const body = { quiz_id: quiz?.id };
              const headers: any = { 'Content-Type': 'application/json' };
              headers['Authorization'] = `Bearer ${token}`;
              const resp = await fetch(`${API}/attempts`, { method: 'POST', headers, body: JSON.stringify(body) });
              if (!resp.ok) {
                if (resp.status === 401) {
                  Alert.alert('Sessão expirada', 'Sua sessão expirou. Faça login novamente.', [
                    { text: 'OK', onPress: () => navigation.navigate('Login') }
                  ]);
                  return;
                }
                showToast({ title: MESSAGES.titles.invalid, message: `Não foi possível iniciar o quiz (${resp.status})`, type: 'error' });
                return;
              }
              const data = await resp.json();
              const attemptId = data.id;
              navigation.navigate('QuizQuestion', { attemptId, quiz });
            } catch (e) {
              showToast({ title: MESSAGES.titles.invalid, message: 'Falha ao iniciar tentativa', type: 'error' });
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
  title: { fontSize: 20, fontWeight: '700', color: 'rgb(74,80,85)', textAlign: 'center' },
  headerRightPlaceholder: { width: 44, height: 44 },
  cardWrap: { alignSelf: 'center', width: '100%', maxWidth: 337, borderRadius: 24, paddingTop: 18, paddingHorizontal: 16, paddingBottom: 24, marginTop: 12, shadowColor: 'rgb(123,102,255)', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 8, elevation: 6 },
  cardTitle: { fontSize: 18, fontWeight: '500', color: 'rgb(74,80,85)', marginBottom: 12 },
  heroImage: { width: '100%', height: 196, borderRadius: 20, backgroundColor: '#E6F3FF', marginBottom: 16, resizeMode: 'cover' },
  description: { fontSize: 16, color: 'rgb(30,30,30)', lineHeight: 22, marginBottom: 28 },
  startButton: { backgroundColor: 'rgb(95,189,255)', paddingVertical: 14, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  startButtonText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});

export default QuizStartScreen;
