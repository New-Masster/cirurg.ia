import React from 'react';
import { StyleSheet, View, Text, Image, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';

const banner = require('../../assets/images/Frame 1171.png'); // usar mesma imagem do QuizStartScreen
const returnIcon = require('../../assets/images/Return.png');
const heartIcon = require('../../assets/images/Badges Favorite Search.png');
const usersIcon = require('../../assets/images/users 1.png');
const playIcon = require('../../assets/images/play button.png');
const certIcon = require('../../assets/images/certificate.png');

const TrackDetailScreen: React.FC<any> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);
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
              <Text style={styles.trackTitle}>Titulo da Trilha</Text>
              <TouchableOpacity style={styles.heartInline}>
                <Image source={heartIcon} style={styles.heartImage} />
              </TouchableOpacity>
            </View>
            <Text style={styles.trackSubtitle}>Conteúdo de <Text style={styles.hemoText}>Hemostasia</Text></Text>
            <Image source={banner} style={styles.banner} />

            <View style={styles.statsRow}>
              <View style={styles.statRowItem}>
                <Image source={usersIcon} style={styles.statIcon} />
                <Text style={styles.statText}><Text style={styles.statNumber}>120</Text> Alunos</Text>
              </View>

              <View style={styles.statRowItemCenter}>
                <View style={styles.statRowItemCenterInner}>
                  <Image source={playIcon} style={styles.statIcon} />
                  <Text style={styles.statText}><Text style={styles.statNumber}>10</Text> Quizzes</Text>
                </View>
                <View style={styles.activeUnderline} />
              </View>

              <View style={styles.statRowItem}>
                <Image source={certIcon} style={styles.statIcon} />
                <Text style={styles.statText}>Finalizado</Text>
              </View>
            </View>
          </View>

          <View style={styles.quizzesWrapper}>
            {renderItem('Nome do Quiz','Fácil',10,'10 / 10')}
            {renderItem('Nome do Quiz','Médio',12,'03 / 12')}
            {renderItem('Nome do Quiz','Médio',10,'00 / 10')}
            {renderItem('Nome do Quiz','Difícil',15,'00 / 15')}
          </View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: headerTop ? headerTop : 16 }]}> 
          <TouchableOpacity style={styles.abandonButton} onPress={() => navigation.navigate('Quiz')}>
            <Text style={styles.abandonText}>Abandonar Trilha</Text>
          </TouchableOpacity>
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
});

export default TrackDetailScreen;
