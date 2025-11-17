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
import { useAuthStore } from '@/store/authStore';
import { Feather, MaterialIcons, Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

// Ícones das estatísticas
const targetIcon = require('../../assets/images/Target.png');
const alarmClockIcon = require('../../assets/images/Alarm Clock.png');
const increaseIcon = require('../../assets/images/Increase.png');
const roundIcon = require('../../assets/images/Round.png');
const dianeIcon = require('../../assets/images/Diane Carolina.png');
const lupaIcon = require('../../assets/images/Lupa.png');
const cameraIcon = require('../../assets/images/Câmera.png');

// Ícones da navegação
const navCasaIcon = require('../../assets/images/Nav-casa.png');
const navCasaSelectedIcon = require('../../assets/images/Nav-casa selecionado.png');
const instrumentoIcon = require('../../assets/images/Instrumento.png');
const quizIcon = require('../../assets/images/Quiz.png');
const settingsIcon = require('../../assets/images/Settings.png');
// imagens de instrumentos usadas no histórico
const tesouraMetImg = require('../../assets/images/Tesoura Metzenbaum1.png');
const crileImg = require('../../assets/images/Pinça Crile1.png');
const backhausImg = require('../../assets/images/Pinça Backhaus1.png');
const anatomicaImg = require('../../assets/images/Pinça Anatômica1.png');

// Reutilizamos a tipagem de navegação
type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  Instruments: undefined;
  Settings: undefined;
  ChangePassword: undefined;
  CameraSearch: undefined;
  Quiz: undefined;
  // Adicione outras telas autenticadas aqui
};

type HomeScreenProps = StackScreenProps<RootStackParamList, 'Home'>;

const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const setToken = useAuthStore((state) => state.setToken);
  const setUser = useAuthStore((state: any) => state.setUser);
  const avatarUri = useAuthStore((state) => state.avatarUri);
  const user = useAuthStore((state: any) => state.user);

  // saudação dinâmica baseada no horário local
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Bom dia';
    if (hour >= 12 && hour < 18) return 'Boa tarde';
    return 'Boa noite';
  };

  const [greeting, setGreeting] = useState<string>(getGreeting);
  useEffect(() => {
    const id = setInterval(() => setGreeting(getGreeting()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const [activeTab, setActiveTab] = useState<'meus' | 'historico'>('meus');

  // Exemplo de quizzes salvos/ativos — substituir por dados reais quando disponível
  const quizzes = [
    { id: '1', title: 'Nome do Trilha', difficulty: 'Fácil', questions: 10 },
    { id: '2', title: 'Nome do Quiz', difficulty: 'Fácil', questions: 10 },
    { id: '3', title: 'Nome do Trilha', difficulty: 'Fácil', questions: 10 },
  ];

  const handleLogout = async () => {
    await setToken(null);
    try {
      // clear persisted user as well
      if (setUser) await setUser(null);
      console.log('Token de usuário removido. Realizando logout.');
    } catch (e) {
      console.error("Failed to clear user data", e);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <RNStatusBar barStyle="dark-content" backgroundColor="#FFFFFF" translucent={false} />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        {/* Header com perfil */}
        <View style={styles.header}>
          <View style={styles.profileSection}>
            <Image 
              source={ avatarUri ? { uri: avatarUri } : (user?.avatar ? { uri: user.avatar } : { uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name ?? 'Usuário')}&background=E9D9FF&color=6B46C1&rounded=true` }) }
              style={styles.profileImage}
            />
            <View style={styles.greetingSection}>
              <Text style={styles.greetingText}>{greeting},</Text>
              <Text style={styles.userName}>{user?.name ?? 'Usuário'}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.notificationButton}>
            <Image source={roundIcon} style={styles.notificationIcon} />
          </TouchableOpacity>
        </View>

        {/* Resumo Quizzes */}
        <Text style={styles.sectionTitle}>Resumo Quizzes</Text>
        
        {/* Cards de estatísticas */}
        <View style={styles.statsWrapper}>
          <View style={styles.statsContainer}>
            <View style={[styles.statsCard, styles.successCard]}>
              <View style={styles.statsContent}>
                <Text style={styles.statsPercentage}>100%</Text>
                <Text style={styles.statsLabel}>De acerto nos Quizzes</Text>
              </View>
              <View style={styles.statsIcon}>
                <Image source={targetIcon} style={styles.iconImage} />
              </View>
            </View>

            <View style={[styles.statsCard, styles.timeCard]}>
              <View style={styles.statsContent}>
                <View style={styles.timeContainer}>
                  <Text style={styles.statsTime}>2:34</Text>
                  <Text style={styles.minutesLabel}>Minutos</Text>
                </View>
                <Text style={styles.statsLabel}>Tempo médio</Text>
              </View>
              <View style={styles.statsIcon}>
                <Image source={alarmClockIcon} style={styles.iconImage} />
              </View>
            </View>
          </View>

          <View style={[styles.statsCard, styles.chartCard]}>
            <View style={styles.chartContainer}>
              <View style={styles.chartLeftSection}>
                <Text style={styles.chartLabel}>Evolução por{'\n'}categoria</Text>
                <Image source={increaseIcon} style={styles.chartIconImage} />
              </View>
              <View style={styles.chartBars}>
                <View style={[styles.chartBar, { height: 29, backgroundColor: 'rgb(90, 178, 103)' }]} />
                <View style={[styles.chartBar, { height: 16, backgroundColor: 'rgb(224, 39, 83)' }]} />
                <View style={[styles.chartBar, { height: 25, backgroundColor: 'rgb(90, 178, 103)' }]} />
                <View style={[styles.chartBar, { height: 22, backgroundColor: 'rgb(224, 39, 83)' }]} />
                <View style={[styles.chartBar, { height: 29, backgroundColor: 'rgb(90, 178, 103)' }]} />
                <View style={[styles.chartBar, { height: 29, backgroundColor: 'rgb(90, 178, 103)' }]} />
              </View>
            </View>
          </View>
        </View>

        {/* Pesquisar instrumento */}
        <View style={styles.searchSection}>
          <View style={styles.searchRow}>
            <View style={styles.searchContainer}>
              <TextInput
                style={styles.searchInput}
                placeholder="Pesquisar instrumento"
                placeholderTextColor="rgb(136, 136, 143)"
              />
              <Image source={lupaIcon} style={styles.lupaIcon} />
            </View>
            <TouchableOpacity 
              style={styles.cameraButton}
              onPress={() => navigation.navigate('CameraSearch')}
            >
              <Image source={cameraIcon} style={styles.cameraIconImage} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Tabs: Meus Quizzes / Histórico de pesquisa (layout igual ao QuizScreen) */}
        <View style={styles.tabsWrapper}>
          <View style={styles.tabsContainer}>
            <View style={styles.tabPill}>
              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'meus' && styles.tabButtonActive]}
                onPress={() => setActiveTab('meus')}
              >
                <Text style={[styles.tabText, activeTab === 'meus' && styles.tabTextActive]}>Meus Quizzes</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'historico' && styles.tabButtonActive]}
                onPress={() => setActiveTab('historico')}
              >
                <Text style={[styles.tabText, activeTab === 'historico' && styles.tabTextActive]}>Histórico de pesquisa</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* removed divider below tabs as requested */}

          {activeTab === 'meus' ? (
            <View style={{ paddingVertical: 12 }}>
              {/* Lista de quizzes do usuário (exemplo) */}
              <View style={styles.quizzesList}>
                {quizzes.map((q, idx) => (
                  <React.Fragment key={q.id}>
                    <View style={styles.quizCard}>
                    <View style={styles.quizLeft}>
                      <View style={styles.avatarCircle}>
                        <Text style={styles.avatarLetter}>D</Text>
                      </View>
                      <View style={styles.quizInfo}>
                        <Text style={styles.quizTitle}>{q.title}</Text>
                        <Text style={styles.quizMeta}>Dificuldade: <Text style={styles.diffText}>{q.difficulty}</Text>{'\n'}Questões: <Text style={styles.diffText}>{q.questions}</Text></Text>
                      </View>
                    </View>

                    <View style={styles.quizActions}>
                      <TouchableOpacity style={styles.continueButton} onPress={() => navigation.navigate('Quiz')}>
                        <Text style={styles.continueText}>Continuar</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.abandonButton} onPress={() => { /* implementar abandonar */ }}>
                        <Text style={styles.abandonText}>Abandonar</Text>
                      </TouchableOpacity>
                    </View>
                    </View>
                    {idx < quizzes.length - 1 && <View style={styles.quizDivider} />}
                  </React.Fragment>
                ))}
              </View>
            </View>
          ) : (
            <>
              
              <View style={styles.historyContainer}>
                <TouchableOpacity style={styles.historyCard}>
                  <View style={styles.historyContent}>
                    <Image source={tesouraMetImg} style={styles.historyIcon} resizeMode="contain" />
                    <View style={styles.historyTextContainer}>
                      <Text style={styles.historyTitle}>Tesoura Metzenbaum</Text>
                      <Text style={styles.historySubtitle}>Tesoura mais delicada, usada para dissecção e corte de tecidos moles e delicados.</Text>
                    </View>
                  </View>
                  <View style={styles.historyDivider} />
                </TouchableOpacity>

                <TouchableOpacity style={styles.historyCard}>
                  <View style={styles.historyContent}>
                    <Image source={crileImg} style={styles.historyIcon} resizeMode="contain" />
                    <View style={styles.historyTextContainer}>
                      <Text style={styles.historyTitle}>Pinça Crile</Text>
                      <Text style={styles.historySubtitle}>Pinça de tamanho médio, usada para pinçar vasos de médio calibre. Possui ranhuras em toda a sua extensão.</Text>
                    </View>
                  </View>
                  <View style={styles.historyDivider} />
                </TouchableOpacity>

                <TouchableOpacity style={styles.historyCard}>
                  <View style={styles.historyContent}>
                    <Image source={backhausImg} style={styles.historyIcon} resizeMode="contain" />
                    <View style={styles.historyTextContainer}>
                      <Text style={styles.historyTitle}>Pinça Backhaus</Text>
                      <Text style={styles.historySubtitle}>Pinça linha usada para fixar campos cirúrgicos estéreis. Também chamada de pinça de campo.</Text>
                    </View>
                  </View>
                  <View style={styles.historyDivider} />
                </TouchableOpacity>

                <TouchableOpacity style={styles.historyCard}>
                  <View style={styles.historyContent}>
                    <Image source={anatomicaImg} style={styles.historyIcon} resizeMode="contain" />
                    <View style={styles.historyTextContainer}>
                      <Text style={styles.historyTitle}>Pinça anatômica</Text>
                      <Text style={styles.historySubtitle}>Usada para manusear tecidos delicados sem traumatismo, auxiliar na exposição e na sutura. Não tem dentes.</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>
            </>
          )}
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
        <TouchableOpacity style={styles.navItem}>
          <Image source={navCasaSelectedIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => navigation.navigate('Instruments')}
        >
          <Image source={instrumentoIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Quiz')}>
          <Image source={quizIcon} style={styles.navIcon} />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => navigation.navigate('Settings')}
        >
          <Image source={require('../../assets/images/Settings.png')} style={styles.navIcon} />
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 20,
    gap: 105,
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  profileImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  greetingSection: {
    flexDirection: 'column',
  },
  greetingText: {
    fontSize: 15,
    color: '#4A5055',
    fontWeight: '300',
    fontFamily: 'Poppins',
  },
  userName: {
    fontSize: 15,
    color: '#4A5055',
    fontWeight: 'bold',
    fontFamily: 'Poppins',
  },
  notificationButton: {
    padding: 8,
  },
  notificationIcon: {
    width: 45,
    height: 45,
    resizeMode: 'contain',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgb(74, 80, 85)',
    fontFamily: 'Poppins',
    marginBottom: 16,
    marginTop: 10,
  },
  statsWrapper: {
    backgroundColor: 'rgb(179, 223, 255)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  statsCard: {
    borderRadius: 12,
    padding: 8,
    flexDirection: 'column',
    justifyContent: 'flex-start',
    position: 'relative',
  },
  successCard: {
    backgroundColor: '#FFFFFF80',
    flex: 0.65,
  },
  timeCard: {
    backgroundColor: '#FFFFFF80',
    flex: 0.40,
  },
  chartCard: {
    backgroundColor: '#FFFFFF80',
    marginBottom: 20,
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  statsContent: {
    flex: 1,
  },
  statsPercentage: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#4A5055',
    fontFamily: 'Poppins',
  },
  statsTime: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#4A5055',
    fontFamily: 'Poppins',
  },
  timeContainer: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  minutesLabel: {
    fontSize: 6,
    fontWeight: '600',
    color: '#4A5055',
    fontFamily: 'Poppins',
  },
  statsLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6F7980',
    fontFamily: 'Poppins',
    marginTop: 2,
  },
  statsIcon: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  iconImage: {
    width: 30,
    height: 30,
    resizeMode: 'contain',
  },
  chartIconImage: {
    width: 30,
    height: 30,
    resizeMode: 'contain',
  },
  chartPlaceholder: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 8,
    gap: 4,
  },
  chartBar: {
    width: 12,
    borderRadius: 0,
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    width: '100%',
    gap: 24,
  },
  chartLeftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  chartLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6F7980',
    fontFamily: 'Poppins',
    lineHeight: 22,
  },
  chartBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
  searchSection: {
    marginBottom: 20,
    marginTop: 10,
  },
  tabsWrapper: {
    marginBottom: 12,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    borderRadius: 12,
    overflow: 'hidden',
  },
  tabPill: {
    width: '100%',
    maxWidth: 336,
    backgroundColor: 'rgb(242,242,243)',
    borderRadius: 12,
    flexDirection: 'row',
    padding: 6,
    alignSelf: 'center'
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabButtonActive: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  tabTextActive: {
    color: 'rgb(74,80,85)',
    fontWeight: '600',
  },
  tabText: {
    fontSize: 14,
    color: '#6F7980',
    fontFamily: 'Poppins',
    fontWeight: '600',
  },
  
  tabsDivider: {
    height: 1,
    backgroundColor: 'rgba(60,60,67,0.08)',
    marginTop: 12,
    marginBottom: 12,
  },
  searchTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#4A5055',
    fontFamily: 'Poppins',
    marginBottom: 12,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    fontFamily: 'Poppins',
    fontWeight: '600',
    paddingVertical: 0,
  },
  lupaIcon: {
    width: 30,
    height: 30,
    resizeMode: 'contain',
  },
  cameraIconImage: {
    width: 50,
    height: 50,
    resizeMode: 'contain',
  },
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
  historyContainer: {
    gap: 0,
    paddingBottom: 20,
  },
  historyCard: {
    backgroundColor: 'rgb(255, 255, 255)',
    paddingVertical: 8,
    flexDirection: 'column',
  },
  historyContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 0,
    paddingVertical: 8,
  },
  historyIcon: {
    width: 60,
    height: 60,
    backgroundColor: 'rgb(255, 255, 255)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  historyTextContainer: {
    flex: 1,
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '400',
    color: 'rgb(74, 80, 85)',
    fontFamily: 'Poppins',
    marginBottom: 0,
  },
  historySubtitle: {
    fontSize: 12,
    fontWeight: '400',
    color: 'rgb(111, 121, 128)',
    fontFamily: 'Poppins',
    lineHeight: 18,
  },
  historyDivider: {
    height: 1,
    backgroundColor: 'rgb(60, 60, 67)',
    width: '100%',
    opacity: 0.1,
  },
  /* Meus Quizzes styles */
  quizzesList: {
    paddingBottom: 8,
  },
  quizCard: {
    // Removido fundo arredondado para que o divisor fique fora do "balão"
    backgroundColor: 'transparent',
    borderRadius: 0,
    paddingVertical: 12,
    paddingHorizontal: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 0,
  },
  quizLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#E9D9FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarLetter: {
    fontSize: 20,
    fontWeight: '700',
    color: '#6B46C1',
  },
  quizInfo: {
    flex: 1,
  },
  quizTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgb(74,80,85)',
    marginBottom: 6,
  },
  quizMeta: {
    fontSize: 13,
    color: 'rgb(111,121,128)',
    lineHeight: 18,
  },
  diffText: {
    color: 'rgb(70, 183, 109)',
    fontWeight: '600'
  },
  quizActions: {
    marginLeft: 12,
    alignItems: 'flex-end',
    justifyContent: 'center'
  },
  continueButton: {
    backgroundColor: 'rgb(95,189,255)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 18,
    marginBottom: 8,
  },
  continueText: {
    color: '#fff',
    fontWeight: '700',
  },
  abandonButton: {
    backgroundColor: 'rgb(255,95,95)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 18,
  },
  abandonText: {
    color: '#fff',
    fontWeight: '600',
  },
  quizDivider: {
    height: 1,
    backgroundColor: 'rgb(60, 60, 67)',
    width: '100%',
    opacity: 0.1,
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
    backgroundColor: '#dc3545',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 8,
    marginBottom: 20,
    alignSelf: 'center',
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

export default HomeScreen;