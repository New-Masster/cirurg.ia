import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Image, ScrollView, TouchableOpacity, Animated, TextInput, Dimensions, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, G } from 'react-native-svg';


const navCasaIcon = require('../../assets/images/Nav-casa.png');
const instrumentoIcon = require('../../assets/images/Instrumento.png');
const instrumentoSelectedIcon = require('../../assets/images/Instrumento selecionado.png');
const quizIcon = require('../../assets/images/Quiz.png');
const quizIconSelected = require('../../assets/images/Quiz selecionado.png');
const settingsIcon = require('../../assets/images/Settings.png');
const lupaIcon = require('../../assets/images/Lupa.png');
const cameraIcon = require('../../assets/images/SVG.png');


type RootStackParamList = {
  Home: undefined;
  Instruments: undefined;
  Quiz: undefined;
  Settings: undefined;
  CameraSearch: undefined;
};

type Props = StackScreenProps<RootStackParamList, 'Quiz'>;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const QuizScreen: React.FC<Props> = ({ navigation }) => {
  const progress = 0.75; // 75%
  const size = 84;
  const strokeWidth = 12; 
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const animated = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animated, {
      toValue: progress,
      duration: 700,
      useNativeDriver: false,
    }).start();
  }, [animated]);

  const strokeDashoffset = animated.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });


  const renderQuizItem = () => (
    <View style={styles.listItem}>
      <View style={styles.listLeft}>
        <View style={styles.letterBox}>
          <Text style={styles.letter}>D</Text>
        </View>
        <View>
          <Text style={styles.listTitle}>Nome do Quiz</Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Dificuldade:</Text>
            <Text style={styles.metaValue}>Fácil</Text>
            <Text style={[styles.metaLabel, { marginLeft: 12 }]}>Questões:</Text>
            <Text style={styles.metaValue}>10</Text>
          </View>
        </View>
      </View>
      <TouchableOpacity style={styles.playButton}>
        <Text style={styles.playButtonText}>Jogar</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Barra de Status (Simulando o 9:41) */}
      <View style={styles.fakeHeader}>
          <Text style={styles.timeText}>9:41</Text>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        <Text style={styles.title}>Quiz</Text>
        <Text style={styles.subtitle}>Continue de onde parou</Text>

        {/* Card principal com LinearGradient como BACKGROUND */}
        <LinearGradient
          colors={['rgb(208,228,255)', 'rgb(240,248,255)']} 
          start={[0.1, 0.1]}
          end={[1, 1]}
          style={styles.card}
        >
          <View style={styles.cardRow}>
            <View style={styles.cardLeft}>
              <Text style={styles.category}>Categoria</Text>
              <Text style={styles.quizTitle}>Título do Quiz</Text>

              <TouchableOpacity onPress={() => { /* iniciar ou continuar quiz */ }}>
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
                    stroke="rgba(255,255,255,0.6)" 
                    strokeWidth={strokeWidth}
                    fill="none"
                  />
                  <AnimatedCircle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke="rgb(123,102,255)"
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={`${circumference} ${circumference}`}
                    strokeDashoffset={strokeDashoffset}
                  />
                </G>
              </Svg>
              <View style={styles.percentWrap} pointerEvents="none">
                <Text style={styles.percent}>75%</Text>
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

        {/* Seção de Busca/Filtro - Estilo copiado do InstrumentoScreen.tsx */}
        <Text style={styles.sectionTitle}>Quizzes</Text>
        <View style={styles.searchRow}>
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Pesquisar quiz"
              placeholderTextColor="rgb(136, 136, 143)" 
            />
            {/* Lupa à direita, conforme InstrumentoScreen.tsx */}
            <Image source={lupaIcon} style={styles.lupaIcon} />
          </View>
          <View style={styles.cameraButton}>
            <Image source={cameraIcon} style={styles.cameraIconImage} />
          </View>
        </View>

        {/* Lista de quizzes */}
        {renderQuizItem()}
        {renderQuizItem()}
        {renderQuizItem()}
        {renderQuizItem()}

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
  
  
  fakeHeader: { 
    height: 30, 
    paddingHorizontal: 20, 
    flexDirection: 'row', 
    justifyContent: 'flex-start', 
    alignItems: 'center',
    backgroundColor: 'rgb(245,250,253)', 
  },
  timeText: {
    fontSize: 15,
    fontWeight: '600',
  },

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
    shadowColor: 'rgb(123,102,255)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 20 }, 
  cardLeft: { flex: 1 },
  category: { fontSize: 14, fontWeight: '600', color: 'rgb(74,80,85)' },
  quizTitle: { fontSize: 24, fontWeight: '700', color: 'rgb(74,80,85)', marginTop: 4, marginBottom: 8 }, 
  
  // Botão Continuar
  continueBtn: { marginTop: 12, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, alignSelf: 'flex-start' },
  continueText: { color: '#fff', fontWeight: '700' },
  
  // Diagrama circular
  diagram: { width: 84, height: 84, justifyContent: 'center', alignItems: 'center' },
  percentWrap: { position: 'absolute', width: 84, height: 84, justifyContent: 'center', alignItems: 'center' },
  percent: { fontSize: 16, fontWeight: '700', color: 'rgb(123,102,255)' }, 
  
  // Paginação
  paginationRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 },
  pageDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(123,102,255,0.3)', marginHorizontal: 4 },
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
  cameraIconImage: {
    width: 30,
    height: 30,
    resizeMode: 'contain',
  },
  
  
  filterButton: {
    width: 10,
    height: 10,
    backgroundColor: '#fff', 
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgb(216, 216, 218)',
  },
  filterIconImage: {
    width: 50, 
    height: 50,
    resizeMode: 'contain',
    tintColor: 'rgb(95,189,255)', // Cor azul do filtro
  },
  
  // Item da Lista
  listItem: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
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
  letterBox: { width: 40, height: 40, borderRadius: 10, backgroundColor: 'rgb(255,237,208)', justifyContent: 'center', alignItems: 'center', marginRight: 12 }, 
  letter: { fontSize: 18, fontWeight: '700', color: 'rgb(255,190,94)' },
  listTitle: { fontSize: 16, fontWeight: '500', color: 'rgb(74,80,85)' },
  metaRow: { flexDirection: 'row', marginTop: 2, alignItems: 'center' },
  metaLabel: { fontSize: 12, color: 'rgb(111,121,128)', marginRight: 4 },
  metaValue: { fontSize: 12, color: 'rgb(52,199,89)', fontWeight: '600', marginRight: 8 }, 
  
  // Botão Jogar
  playButton: {
    backgroundColor: 'rgb(95,189,255)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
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
});

export default QuizScreen;