import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, TextInput, Modal, TouchableWithoutFeedback } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { BlurView } from 'expo-blur';
import FilterScreen from './FilterScreen';
import { useState } from 'react';

const ReturnIcon = require('../../assets/images/Return.png');
const lupaIcon = require('../../assets/images/Lupa.png');
const filterIcon = require('../../assets/images/SVG.png');

type RootStackParamList = {
  Home: undefined;
  Settings: undefined;
  History: undefined;
};

type Props = StackScreenProps<RootStackParamList, 'History'>;

const sampleItems = new Array(8).fill(0).map((_, i) => ({ id: i, title: 'Nome do Quiz', date: '10/10/2025', score: 10 }));

export default function HistoryScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);
  const [showFilter, setShowFilter] = useState(false);

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.headerRow, { paddingTop: headerTop, paddingHorizontal: 20, minHeight: headerTop + 44 }]}>
        <TouchableOpacity accessibilityLabel="Voltar" style={[styles.backButton, { position: 'absolute', left: 20, top: headerTop }]} onPress={() => navigation.goBack()}>
          <Image source={ReturnIcon} style={styles.backImage} />
        </TouchableOpacity>
        <View style={[styles.headerTitleWrap, { height: 44, top: headerTop }]} pointerEvents="none">
          <Text style={styles.title}>Histórico</Text>
        </View>
        <View style={styles.headerRightPlaceholder} />
      </View>

  <ScrollView contentContainerStyle={[styles.content, { paddingTop: 12 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.searchRow}>
          <View style={styles.searchContainer}>
            <Image source={lupaIcon} style={styles.lupaIconLeft} />

            <TextInput
              style={styles.searchInput}
              placeholder="Pesquisar quiz"
              placeholderTextColor="rgb(136,136,143)"
              underlineColorAndroid="transparent"
            />

            <TouchableOpacity onPress={() => setShowFilter(true)} style={styles.searchFilterButton}>
              <Image source={filterIcon} style={styles.filterIconIn} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.listContainer}>
          {sampleItems.map((it) => (
            <View key={it.id} style={styles.card}>
              <View style={styles.leftRow}>
                <View style={styles.letterBox}>
                  <Text style={styles.letter}>D</Text>
                </View>
                <View style={styles.metaColumn}>
                  <Text style={styles.cardTitle}>{it.title}</Text>
                  <View style={styles.rowSmall}>
                    <Text style={styles.muted}>Feito dia</Text>
                    <Text style={styles.green}> {it.date}</Text>
                  </View>
                  <View style={styles.rowSmall}>
                    <Text style={styles.muted}>Score</Text>
                    <Text style={styles.green}> {it.score}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.rightRow}>
                <View style={styles.playButton}>
                  <Text style={styles.playText}>Jogar</Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Filter modal (reused from QuizScreen) */}
      <Modal visible={showFilter} animationType="slide" transparent>
        <BlurView intensity={80} tint="light" style={{ flex: 1 }}>
          <TouchableWithoutFeedback onPress={() => setShowFilter(false)}>
            <View style={{ flex: 1, justifyContent: 'flex-end' }}>
              <TouchableWithoutFeedback onPress={() => {}}>
                <View style={styles.sheetContainer}>
                  <FilterScreen
                    onClose={() => setShowFilter(false)}
                    onApply={() => setShowFilter(false)}
                    onClear={() => {}}
                  />
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </BlurView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff'
},
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 4,
    marginBottom: 8
},
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center'
},
  backImage: { 
    width: 35,
    height: 35,
    resizeMode: 'contain'
  },
  headerTitleWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center'
},
  headerRightPlaceholder: { width: 44, height: 44 },
  title: {
    fontSize: 20,
    fontWeight: '700',
    fontFamily: 'Poppins',
    color: 'rgb(74,80,85)'
},

  content: {
    paddingHorizontal: 20,
    paddingBottom: 40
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
    backgroundColor: '#EAF8FF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    height: 56,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#4A5055',
    fontWeight: '600',
    paddingVertical: 0,
  },
  lupaIconLeft: {
    width: 20,
    height: 20,
    marginRight: 10,
    resizeMode: 'contain',
  },
  filterIconIn: {
    width: 20,
    height: 20,
    resizeMode: 'contain',
  },
  searchFilterButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: 'transparent',
  },

  listContainer: {
    backgroundColor: 'rgb(233,239,242)',
    borderRadius: 20,
    padding: 12
},
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    marginBottom: 12
},
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center'
},
  letterBox: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: 'rgb(255,190,94)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12
},
  letter: { 
    fontSize: 24,
    fontWeight: '700',
    color: 'rgba(0,0,0,0.6)',
    fontFamily: 'Poppins'
},
  metaColumn: {
    flex: 1
},
  cardTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgb(74,80,85)',
    fontFamily: 'Poppins'
},
  rowSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4
},
  muted: {
    fontSize: 12,
    color: 'rgb(111,121,128)',
    fontFamily: 'Poppins'
},
  green: {
    fontSize: 12,
    color: 'rgb(52,199,89)',
    fontFamily: 'Poppins',
    marginLeft: 4
},
  rightRow: {
    justifyContent: 'center'

  },
  playButton: {
    backgroundColor: 'rgb(95,189,255)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 72,
    height: 36,
    justifyContent: 'center',
    position: 'absolute',
    right: 16,
    transform: [{ translateY: -2 }],
  },
  playText: {
    color: '#fff',
    fontWeight: '600'
},
  sheetContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: 480,
    maxHeight: '75%',
    shadowColor: 'rgba(0,0,0,0.25)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 70,
    elevation: 10,
    paddingTop: 8,
  },
});
