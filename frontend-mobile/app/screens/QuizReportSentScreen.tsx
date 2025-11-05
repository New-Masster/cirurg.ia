import React from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

const returnIcon = require('../../assets/images/Return.png');

const QuizReportSentScreen: React.FC<any> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.headerRow, { paddingTop: headerTop, paddingHorizontal: 20, minHeight: headerTop + 44 }]}>
        <TouchableOpacity accessibilityLabel="Voltar" style={[styles.backButton, { position: 'absolute', left: 20, top: headerTop }]} onPress={() => navigation.goBack()}>
          <Image source={returnIcon} style={styles.backImage} />
        </TouchableOpacity>
        <View style={[styles.headerTitleWrap, { height: 44, top: headerTop }]} pointerEvents="none">
          <Text style={styles.title}>Quizzers</Text>
        </View>
        <View style={styles.headerRightPlaceholder} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={["#BFE9FF", "#EAF6FF"]} start={[0,0]} end={[0,1]} style={styles.topCard}>
          <Image source={require('../../assets/images/Internet.png')} style={styles.internetImage} />
          <View style={styles.textWrap}>
            <Text style={styles.titleBig}>Recebemos seu relato!</Text>
            <Text style={styles.subtitle}>Obrigado pela sua mensagem, vamos investigar o problema.</Text>
          </View>
        </LinearGradient>

        <TouchableOpacity onPress={() => navigation.navigate('Home')} style={styles.exitWrap}>
          <Text style={styles.exitText}>Sair</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 4,
    marginBottom: 12,
  },
  backButton: { width: 44, height: 44, borderRadius: 100, alignItems: 'center', justifyContent: 'center' },
  backImage: { width: 35, height: 35, resizeMode: 'contain' },
  headerTitleWrap: { position: 'absolute', left: 0, right: 0, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '700', color: 'rgb(74,80,85)', textAlign: 'center', fontFamily: 'Poppins' },
  headerRightPlaceholder: { width: 44, height: 44 },

  content: { paddingHorizontal: 20, alignItems: 'center' },
  cardWrap: { width: '100%', maxWidth: 337, alignItems: 'center', marginTop: 12 },
  topCard: { width: '100%', alignItems: 'center', borderRadius: 18, paddingVertical: 28, marginTop: 12, overflow: 'hidden' },
  internetImage: { width: 220, height: 220, resizeMode: 'contain', marginTop: 8 },
  titleBig: { fontSize: 17, fontWeight: '600', color: 'rgb(62,64,94)', textAlign: 'center', marginTop: 10 },
  subtitle: { fontSize: 16, color: 'rgb(42,44,57)', textAlign: 'center', marginTop: 8 },
  textWrap: { width: '100%', maxWidth: 336, alignItems: 'center', marginTop: 8 },

  exitWrap: { marginTop: 40, marginBottom: 20 },
  exitText: { color: 'rgb(255,59,48)', fontSize: 16, fontWeight: '400' },
});

export default QuizReportSentScreen;
