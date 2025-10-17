import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  StatusBar as RNStatusBar, 
  ScrollView, 
  Image,
  TextInput,
  Dimensions,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '../store/authStore';

const { width } = Dimensions.get('window');

// Ícones da pesquisa
const lupaIcon = require('../../assets/images/Lupa.png');
const cameraIcon = require('../../assets/images/Câmera.png');
const filterIcon = require('../../assets/images/SVG.png');

// Ícones da navegação
const navCasaIcon = require('../../assets/images/Nav-casa.png');
const navCasaSelectedIcon = require('../../assets/images/Nav-casa selecionado.png');
const instrumentoIcon = require('../../assets/images/Instrumento.png');
const instrumentoSelectedIcon = require('../../assets/images/Instrumento selecionado.png');
const quizIcon = require('../../assets/images/Quiz.png');
const settingsIcon = require('../../assets/images/Settings.png');

// Reutilizamos a tipagem de navegação
type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  Instrumento: undefined;
  AlterarSenha: undefined;
  CameraSearch: undefined;
  // Adicione outras telas autenticadas aqui
};

type InstrumentoScreenProps = StackScreenProps<RootStackParamList, 'Instrumento'>;

const InstrumentoScreen: React.FC<InstrumentoScreenProps> = ({ navigation }) => {
  const setToken = useAuthStore((state) => state.setToken);

  const handleLogout = async () => {
    setToken(null);
    try {
      await AsyncStorage.removeItem('userToken');
      console.log('Token de usuário removido. Realizando logout.');
    } catch (e) {
      console.error("Failed to remove token from storage", e);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <RNStatusBar barStyle="dark-content" backgroundColor="#FFFFFF" translucent={false} />
      
      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={{ paddingBottom: 20 }}
      >
        {/* Header com título */}
        <View style={styles.header}>
          <Text style={styles.mainTitle}>Lista de instrumentos</Text>
        </View>

        {/* Pesquisar instrumento */}
        <View style={styles.searchSection}>
          <View style={styles.searchRow}>
            <View style={styles.searchInputContainer}>
              <Image source={lupaIcon} style={styles.lupaIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Pesquisar instrumento"
                placeholderTextColor="rgb(136, 136, 143)"
              />
            </View>
            <TouchableOpacity 
              style={styles.filterButton}
              onPress={() => console.log('Filtro clicado')}
            >
              <Image source={filterIcon} style={styles.filterIconImage} />
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.cameraButton}
              onPress={() => navigation.navigate('CameraSearch')}
            >
              <Image source={cameraIcon} style={styles.cameraIconImage} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Lista de Instrumentos */}
        <View style={styles.instrumentsContainer}>
          <TouchableOpacity style={styles.instrumentCard}>
            <View style={styles.instrumentContent}>
              <View style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Tesoura Metzenbaum</Text>
                <Text style={styles.instrumentDescription}>Tesoura mais delicada, usada para dissecção e corte de tecidos moles e delicados.</Text>
              </View>
            </View>
            <View style={styles.instrumentDivider} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.instrumentCard}>
            <View style={styles.instrumentContent}>
              <View style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Tesoura Metzenbaum</Text>
                <Text style={styles.instrumentDescription}>Tesoura mais delicada, usada para dissecção e corte de tecidos moles e delicados.</Text>
              </View>
            </View>
            <View style={styles.instrumentDivider} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.instrumentCard}>
            <View style={styles.instrumentContent}>
              <View style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Pinça Crile</Text>
                <Text style={styles.instrumentDescription}>Pinça de tamanho médio, usada para pinçar vasos de médio calibre. Possui ranhuras em toda a sua extensão.</Text>
              </View>
            </View>
            <View style={styles.instrumentDivider} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.instrumentCard}>
            <View style={styles.instrumentContent}>
              <View style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Pinça Crile</Text>
                <Text style={styles.instrumentDescription}>Pinça de tamanho médio, usada para pinçar vasos de médio calibre. Possui ranhuras em toda a sua extensão.</Text>
              </View>
            </View>
            <View style={styles.instrumentDivider} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.instrumentCard}>
            <View style={styles.instrumentContent}>
              <View style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Pinça Backhaus</Text>
                <Text style={styles.instrumentDescription}>Pinça linha usada para fixar campos cirúrgicos estéreis. Também chamada de pinça de campo.</Text>
              </View>
            </View>
            <View style={styles.instrumentDivider} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.instrumentCard}>
            <View style={styles.instrumentContent}>
              <View style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Pinça Backhaus</Text>
                <Text style={styles.instrumentDescription}>Pinça linha usada para fixar campos cirúrgicos estéreis. Também chamada de pinça de campo.</Text>
              </View>
            </View>
            <View style={styles.instrumentDivider} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.instrumentCard}>
            <View style={styles.instrumentContent}>
              <View style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Pinça anatômica</Text>
                <Text style={styles.instrumentDescription}>Usada para manusear tecidos delicados sem traumatismo, auxiliar na exposição e na sutura. Não tem dentes.</Text>
              </View>
            </View>
            <View style={styles.instrumentDivider} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.instrumentCard}>
            <View style={styles.instrumentContent}>
              <View style={styles.instrumentImage} />
              <View style={styles.instrumentInfo}>
                <Text style={styles.instrumentTitle}>Pinça anatômica</Text>
                <Text style={styles.instrumentDescription}>Usada para manusear tecidos delicados sem traumatismo, auxiliar na exposição e na sutura. Não tem dentes.</Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* Botão temporário de logout - removeremos depois */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.logoutButtonText}>Sair (Temporário)</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => navigation.reset({
            index: 0,
            routes: [{ name: 'Home' }],
          })}
        >
          <Image source={navCasaIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem}>
          <Image source={instrumentoSelectedIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem}>
          <Image source={quizIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => navigation.navigate('AlterarSenha')}
        >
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
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    alignItems: 'center',
  },
  mainTitle: {
    fontSize: 20,
    color: 'rgb(74, 80, 85)',
    fontWeight: '500',
    fontFamily: 'Poppins',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgb(74, 80, 85)',
    fontFamily: 'Poppins',
    marginBottom: 16,
    marginTop: 20,
  },
  searchSection: {
    marginBottom: 10,
    marginTop: 20,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInputContainer: {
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
    fontFamily: 'Poppins',
    fontWeight: '600',
    paddingVertical: 0,
  },
  lupaIcon: {
    width: 30,
    height: 30,
    resizeMode: 'contain',
  },
  filterButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterIconImage: {
    width: 24,
    height: 24,
    resizeMode: 'contain',
  },
  cameraButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraIconImage: {
    width: 50,
    height: 50,
    resizeMode: 'contain',
  },

  instrumentsContainer: {
    gap: 0,
    paddingBottom: 20,
  },
  instrumentCard: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'column',
  },
  instrumentContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 0,
  },
  instrumentImage: {
    width: 60,
    height: 60,
    backgroundColor: 'rgb(255, 255, 255)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  instrumentInfo: {
    flex: 1,
  },
  instrumentTitle: {
    fontSize: 16,
    fontWeight: '400',
    color: 'rgb(74, 80, 85)',
    fontFamily: 'Poppins',
    marginBottom: 0,
  },
  instrumentDescription: {
    fontSize: 12,
    fontWeight: '400',
    color: 'rgb(111, 121, 128)',
    fontFamily: 'Poppins',
    lineHeight: 18,
  },
  instrumentDivider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    width: '100%',
    opacity: 0.3,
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
  navItem: {
    padding: 8,
  },
  navIcon: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
  },
  logoutButton: {
    backgroundColor: '#FF6B6B',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 8,
    marginBottom: 20,
    alignSelf: 'center',
  },
  logoutButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

export default InstrumentoScreen;