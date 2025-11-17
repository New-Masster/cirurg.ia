import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image, ScrollView } from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';

// ícones
const returnIcon = require('../../assets/images/Return.png');
const navCasaIcon = require('../../assets/images/Nav-casa.png');
const navCasaSelectedIcon = require('../../assets/images/Nav-casa selecionado.png');
const instrumentoIcon = require('../../assets/images/Instrumento.png');
const quizIcon = require('../../assets/images/Quiz.png');
const settingsIcon = require('../../assets/images/Settings.png');

type RootStackParamList = {
  Home: undefined;
  Instruments: undefined;
  CameraSearch: undefined;
  Quiz: undefined;
  Settings: undefined;
  InstrumentNotFound: { imageUri?: string } | undefined;
};

type Props = StackScreenProps<RootStackParamList, 'InstrumentNotFound'>;

const InstrumentNotFoundScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.headerRow, { paddingTop: headerTop, paddingHorizontal: 20, minHeight: headerTop + 44 }]}> 
        <TouchableOpacity accessibilityLabel="Voltar" style={[styles.backButton, { position: 'absolute', left: 20, top: headerTop }]} onPress={() => navigation.goBack()}>
          <Image source={returnIcon} style={styles.backImage} />
        </TouchableOpacity>
        <View style={[styles.headerTitleWrap, { height: 44, top: headerTop }]} pointerEvents="none">
          <Text style={styles.title}>Detalhes</Text>
        </View>
        <View style={styles.headerRightPlaceholder} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.centerArea}>
          <Text style={styles.notFoundTitle}>Instrumento não reconhecido</Text>
          <Text style={styles.notFoundMessage}>Não foi possível identificar o instrumento na foto.{'\n'}Verifique a iluminação e tente novamente.</Text>

          <TouchableOpacity style={styles.tryAgainButton} onPress={() => navigation.navigate('CameraSearch')}>
            <Text style={styles.tryAgainText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>

        {/* Espaço grande para empurrar o floating card para cima */}
        <View style={{ height: 220 }} />
      </ScrollView>

      {/* Floating help card (enviar para analise) */}
      <View style={[styles.floatingCardWrap, { bottom: Math.max(16, insets.bottom) + 90 }]} pointerEvents="box-none">
        <View style={styles.floatingCard}>
          <View style={styles.floatingTextBlock}>
            <Text style={styles.floatingTitle}>Gostaria de nos ajudar?</Text>
            <Text style={styles.floatingSubtitle}>Envie esta foto para nossa equipe catalogar.</Text>
          </View>
          <TouchableOpacity style={styles.floatingButton} onPress={() => console.log('Enviar para análise') }>
            <Text style={styles.floatingButtonText}>Enviar para analise</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Bottom navigation — igual ao HomeScreen */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Home' }] })}>
          <Image source={navCasaIcon} style={styles.navIcon} />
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
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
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
  backImage: { width: 35, height: 35, resizeMode: 'contain' },
  headerTitleWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: 'rgb(74,80,85)',
    textAlign: 'center',
    fontFamily: 'Poppins',
  },
  headerRightPlaceholder: { width: 44, height: 44 },

  content: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  centerArea: {
    alignItems: 'center',
    marginTop: 36,
  },
  previewImage: {
    width: 260,
    height: 260,
    borderRadius: 12,
    marginBottom: 14,
    resizeMode: 'cover',
  },
  notFoundTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgb(74,80,85)',
    marginBottom: 12,
    fontFamily: 'Poppins',
  },
  notFoundMessage: {
    fontSize: 11,
    fontWeight: '400',
    color: 'rgb(74,80,85)',
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 336,
    marginBottom: 20,
    fontFamily: 'Poppins',
  },
  tryAgainButton: {
    backgroundColor: 'rgb(255,176,70)',
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 24,
    width: 260,
    alignItems: 'center',
  },
  tryAgainText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },

  floatingCardWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  floatingCard: {
    width: '100%',
    backgroundColor: 'rgb(235, 249, 255)',
    borderRadius: 12,
    padding: 12,
    shadowColor: 'rgba(0,0,0,0.08)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 13,
    elevation: 6,
    flexDirection: 'column',
  },
  floatingTextBlock: {
    marginBottom: 8,
  },
  floatingTitle: {
    fontSize: 16,
    color: 'rgb(74,80,85)',
    fontWeight: '400',
    fontFamily: 'Poppins',
    marginBottom: 2,
  },
  floatingSubtitle: {
    fontSize: 14,
    color: 'rgb(111,121,128)',
    fontFamily: 'Poppins',
  },
  floatingButton: {
    marginTop: 10,
    backgroundColor: 'rgb(95,189,255)',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  floatingButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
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
});

export default InstrumentNotFoundScreen;
