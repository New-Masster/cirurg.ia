import React, { useState } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

const returnIcon = require('../../assets/images/Return.png');

const QuizReportProblemScreen: React.FC<any> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);
  const [text, setText] = useState('');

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
        <View style={styles.card}>
          <LinearGradient colors={["#BFE9FF", "#EAF6FF"]} style={styles.cardInner} start={[0,0]} end={[0,1]}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Relatar problema</Text>
              <View style={styles.iconCircle}><Text style={styles.iconText}>?</Text></View>
            </View>

            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Nos fale o que aconteceu:</Text>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder="Descreva o problema..."
                multiline
                style={styles.textArea}
                textAlignVertical="top"
              />
            </View>

            <TouchableOpacity style={styles.sendButton} onPress={() => navigation.navigate('QuizReportSent')}>
              <Text style={styles.sendButtonText}>Enviar Relato</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>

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
  card: { width: '100%', maxWidth: 337, marginTop: 12 },
  cardInner: { borderRadius: 16, padding: 18, overflow: 'hidden' },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontSize: 18, fontWeight: '500', color: 'rgb(74,80,85)', fontFamily: 'Poppins' },
  iconCircle: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: 'rgba(255,166,66,0.8)', alignItems: 'center', justifyContent: 'center' },
  iconText: { color: '#f59e0b', fontWeight: '700' },

  fieldWrap: { marginTop: 18 },
  fieldLabel: { fontSize: 16, color: 'rgb(42,44,57)', marginBottom: 12 },
  textArea: { width: 300, maxWidth: '100%', height: 160, backgroundColor: '#fff', borderRadius: 12, padding: 14, borderColor: '#e6e6e6', borderWidth: 1 },

  sendButton: { marginTop: 20, backgroundColor: 'rgb(95,189,255)', paddingVertical: 16, borderRadius: 28, alignItems: 'center' },
  sendButtonText: { color: '#fff', fontSize: 18, fontWeight: '700' },

  exitWrap: { marginTop: 44, marginBottom: 20 },
  exitText: { color: 'rgb(255,59,48)', fontSize: 16, fontWeight: '400' },
});

export default QuizReportProblemScreen;
