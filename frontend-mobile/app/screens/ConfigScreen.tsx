import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { useAuthStore } from '@/store/authStore';

// Ícones da navegação (usar os assets existentes)
const navCasaIcon = require('../../assets/images/Nav-casa.png');
const instrumentoIcon = require('../../assets/images/Instrumento.png');
const quizIcon = require('../../assets/images/Quiz.png');
const settingsSelectedIcon = require('../../assets/images/settings selecionado.png');

type RootStackParamList = {
  Home: undefined;
  Instrumento: undefined;
  AlterarSenha: undefined;
  CameraSearch: undefined;
};

type ConfigScreenProps = StackScreenProps<RootStackParamList, 'Home'>;

const ConfigScreen: React.FC<ConfigScreenProps> = ({ navigation }) => {
  const setToken = useAuthStore((s) => s.setToken);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Configurações</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Geral</Text>
          <View style={styles.card}>
            <Text style={styles.cardText}>Editar notificações</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardText}>Histórico</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferências</Text>
          <View style={styles.card}>
            <Text style={styles.cardText}>Áreas de interesse</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Segurança e privacidade</Text>
          <View style={styles.card}>
            <Text style={styles.cardText}>Mudar senha</Text>
          </View>
          <View style={[styles.card, { backgroundColor: 'rgb(255,59,48)' }]}>
            <Text style={[styles.cardText, { color: '#fff' }]}>Desativar conta</Text>
          </View>
        </View>

      </ScrollView>

      {/* Bottom Navigation - copia do HomeScreen, com Home não selecionado e Settings selecionado */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Home')}>
          <Image source={navCasaIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Instrumento')}>
          <Image source={instrumentoIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem}>
          <Image source={quizIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem}>
          <Image source={settingsSelectedIcon} style={styles.navIcon} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { paddingHorizontal: 20, paddingBottom: 20 },
  title: { fontSize: 20, fontWeight: '500', color: 'rgb(74,80,85)', fontFamily: 'Poppins', marginTop: 20, marginBottom: 10 },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: 'rgb(74,80,85)', marginBottom: 8 },
  card: { backgroundColor: 'rgb(95,189,255)', borderRadius: 12, paddingVertical: 16, paddingHorizontal: 10, marginBottom: 10 },
  cardText: { color: 'rgb(74,80,85)', fontSize: 14, fontFamily: 'Poppins' },
  bottomNav: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgb(255,255,255)', paddingHorizontal: 24, borderTopColor: 'rgb(95,189,255)', gap: 46 },
  navItem: { padding: 8 },
  navIcon: { width: 40, height: 40, resizeMode: 'contain' },
});

export default ConfigScreen;
