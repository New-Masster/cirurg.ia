import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image, ScrollView, Dimensions } from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';

// Assets
const returnIcon = require('../../assets/images/Return.png');
const navCasaIcon = require('../../assets/images/Nav-casa.png');
const navCasaSelectedIcon = require('../../assets/images/Nav-casa selecionado.png');
const instrumentoIcon = require('../../assets/images/Instrumento.png');
const quizIcon = require('../../assets/images/Quiz.png');
const settingsIcon = require('../../assets/images/Settings.png');
const tesouraImg = require('../../assets/images/Tesoura Metzenbaum.png');

const { width, height } = Dimensions.get('window');

type RootStackParamList = {
  Home: undefined;
  Instruments: undefined;
  Quiz: undefined;
  Settings: undefined;
  InstrumentDetail: { name?: string; description?: string } | undefined;
};

type Props = StackScreenProps<RootStackParamList, 'InstrumentDetail'>;

const InstrumentDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);
  const name = route?.params?.name ?? 'Tesoura Metzenbaum';
  const description =
    route?.params?.description ??
    'A Tesoura Metzenbaum é um dos instrumentos de diérese (corte) mais cruciais e utilizados em qualquer procedimento cirúrgico. Ela é a "tesoura delicada" da caixa, projetada especificamente para manipular e cortar tecidos finos e profundos com o mínimo de trauma.';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header with return arrow and centered title (same layout as EditProfileScreen) */}
        <View style={[styles.headerRow, { paddingTop: headerTop, paddingHorizontal: 20, minHeight: headerTop + 44 }]}> 
          <TouchableOpacity accessibilityLabel="Voltar" style={[styles.backButton, { position: 'absolute', left: 20, top: headerTop }]} onPress={() => navigation.goBack()}>
            <Image source={returnIcon} style={styles.backImage} />
          </TouchableOpacity>
          <View style={[styles.headerTitleWrap, { height: 44, top: headerTop }]} pointerEvents="none">
            <Text style={styles.titleHeaderText}>Detalhes</Text>
          </View>
          <View style={styles.headerRightPlaceholder} />
        </View>

  {/* Large image / hero area (uses asset Tesoura Metzenbaum.png) */}
  <Image source={tesouraImg} style={styles.heroImage} />

        {/* Title & chip */}
        <View style={styles.titleRow}>
          <Text style={styles.title}>{name}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Resumo</Text>
          <Text style={styles.sectionText}>{description}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Função Principal e Aplicações</Text>
          <Text style={styles.sectionText}>
            Sua principal função é a dissecção e o corte de tecidos delicados, moles e profundos. Ela permite ao
            cirurgião separar planos teciduais (dissecção romba) ou cortar com precisão estruturas como vasos,
            peritônio, intestino ou aponeuroses finas.
          </Text>
        </View>
        {/* Additional content from Figma design */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Tipos e variações</Text>
          <Text style={styles.sectionText}>
            A Metzenbaum está disponível em uma ampla gama de tamanhos (ex: 12cm, 15cm, 18cm, até 30cm), o que a torna
            versátil para cirurgias superficiais e também para as de grande porte que exigem grande profundidade.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Aplicações comuns</Text>
          <Text style={styles.sectionText}>
            Cirurgia geral (em cavidades profundas).
            {'\n'}Cirurgia plástica.
            {'\n'}Cirurgia ginecológica e urológica.
            {'\n'}Qualquer procedimento que exija precisão e dissecção atraumática.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Lâmina e uso</Text>
          <Text style={styles.sectionText}>
            Lâmina: As pontas e a lâmina são arqueadas.
            {'\n'}Uso: É a mais utilizada, pois o formato curvo acompanha a anatomia dos tecidos, sendo ideal para cortes em
            áreas de difícil acesso e para facilitar a dissecção e o corte de estruturas em profundidade.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.subHeader}>Tesoura Metzenbaum Curva (Mais Comum)</Text>
          <Text style={styles.sectionText}>
            A versão curva é a mais comum — indicada para dissecção e cortes que exigem delicadeza e precisão em áreas de difícil acesso.
          </Text>

          <Text style={styles.subHeader}>Tesoura Metzenbaum Reta</Text>
          <Text style={styles.sectionText}>
            A versão reta costuma ser utilizada para cortes mais superficiais e longos, ou para cortar fios de sutura em campos
            cirúrgicos profundos.
          </Text>

          <Text style={styles.subHeader}>Variações de Tamanho</Text>
          <Text style={styles.sectionText}>
            Disponível em diferentes comprimentos (12cm–30cm), escolhida conforme a necessidade do procedimento e profundidade.
          </Text>
        </View>
      </ScrollView>

      {/* Bottom Navigation - Home selected as requested */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Home' }] })}>
          <Image source={navCasaSelectedIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Instruments')}>
          <Image source={instrumentoIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Quiz')}>
          <Image source={quizIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Settings')}>
          <Image source={settingsIcon} style={styles.navIcon} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 4,
    marginBottom: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backImage: {
    width: 35,
    height: 35,
    resizeMode: 'contain',
  },
  titleHeaderText: {
    fontSize: 20,
    fontWeight: '700',
    color: 'rgb(74,80,85)',
    textAlign: 'center',
    fontFamily: 'Poppins',
  },
  headerTitleWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRightPlaceholder: { width: 44, height: 44 },
  hero: { height: Math.min(316, height * 0.35), backgroundColor: '#F7DFAE', borderRadius: 8, marginTop: 8, marginBottom: 16 },
  heroImage: { height: Math.min(316, height * 0.35), width: '100%', borderRadius: 8, marginTop: 8, marginBottom: 16, resizeMode: 'cover' },
  titleRow: { marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '600', color: 'rgb(74,80,85)', fontFamily: 'Poppins' },
  section: { marginTop: 12 },
  sectionHeader: { fontSize: 16, fontWeight: '600', color: 'rgb(74,80,85)', fontFamily: 'Poppins', marginBottom: 8 },
  sectionText: { fontSize: 14, color: 'rgb(111,121,128)', fontFamily: 'Poppins', lineHeight: 20 },
  subHeader: { fontSize: 14, fontWeight: '700', color: 'rgb(111,121,128)', fontFamily: 'Poppins', marginTop: 8, marginBottom: 6 },
  bottomNav: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgb(255,255,255)', paddingHorizontal: 24, borderTopColor: 'rgb(95,189,255)', marginTop: 'auto', gap: 46 },
  navItem: { padding: 8 },
  navIcon: { width: 40, height: 40, resizeMode: 'contain' },
});

export default InstrumentDetailScreen;
