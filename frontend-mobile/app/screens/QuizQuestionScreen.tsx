import React, { useState } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StackScreenProps } from '@react-navigation/stack';

const heroImg = require('../../assets/images/Frame 1171.png');
const returnIcon = require('../../assets/images/Return.png');

type RootStackParamList = {
  Quiz: undefined;
  QuizStart: undefined;
  QuizQuestion: undefined;
  QuizResult: { score: number; total: number; xp: number };
};

type Props = StackScreenProps<RootStackParamList, 'QuizQuestion'>;

const QuizQuestionScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);

  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const correctIndex = 0;

  const options = ['Opção Correta', 'Opção 2', 'Opção 3', 'Opção Incorreta'];

  function onSelect(i: number) {
    if (revealed) return;
    setSelected(i);
    setRevealed(true);
    // In a real flow we'd proceed or wait for user to continue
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
            <Text style={styles.title}>Titulo do Quiz</Text>
          </View>
          <View style={styles.headerRightPlaceholder} />
        </View>

        <LinearGradient colors={['rgb(208,228,255)', 'rgb(240,248,255)']} start={[0,0]} end={[1,1]} style={styles.cardWrap}>
          <Text style={styles.sectionLabel}>Questão</Text>
          <Image source={heroImg} style={styles.heroImage} />
          <Text style={styles.questionText}>
            Pergunta: Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua
          </Text>

          <View style={styles.optionsRow}>
            {options.map((opt, i) => {
              const isSelected = selected === i;
              const isCorrect = i === correctIndex;
              const styleArr: any[] = [styles.optionButton];
              const textStyle: any[] = [styles.optionText];
              if (revealed) {
                if (isCorrect) {
                  styleArr.push(styles.optionCorrect);
                  textStyle.push(styles.optionTextWhite);
                } else if (isSelected && !isCorrect) {
                  styleArr.push(styles.optionIncorrect);
                  textStyle.push(styles.optionTextWhite);
                } else {
                  styleArr.push(styles.optionNeutral);
                }
              } else if (isSelected) {
                styleArr.push(styles.optionActive);
              }

              return (
                <TouchableOpacity key={i} style={styleArr} onPress={() => onSelect(i)} activeOpacity={0.9}>
                  <Text style={textStyle}>{opt}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.progressRow}>
            <View style={styles.progressBarBg}>
              <View style={styles.progressBarFill} />
            </View>
            <TouchableOpacity style={styles.progressPill} onPress={() => navigation.navigate('QuizResult', { score: 17, total: 20, xp: 50 })}>
              <Text style={styles.progressPillText}>17 de 20</Text>
            </TouchableOpacity>
          </View>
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
});

export default QuizQuestionScreen;
