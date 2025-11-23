import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, TextInput, Modal, TouchableWithoutFeedback } from 'react-native';
import { SafeAreaView , useSafeAreaInsets } from 'react-native-safe-area-context';

import { StackScreenProps } from '@react-navigation/stack';
import { BlurView } from 'expo-blur';
import FilterScreen from './FilterScreen';
import API from '@/config/api';
import { useAuthStore } from '@/store/authStore';


const ReturnIcon = require('../../assets/images/Return.png');
const lupaIcon = require('../../assets/images/Lupa.png');
const filterIcon = require('../../assets/images/SVG.png');

type RootStackParamList = {
  Home: undefined;
  Settings: undefined;
  History: undefined;
};

type Props = StackScreenProps<RootStackParamList, 'History'>;

// will be replaced by backend data
// const sampleItems = new Array(8).fill(0).map((_, i) => ({ id: i, title: 'Nome do Quiz', date: '10/10/2025', score: 10 }));

export default function HistoryScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const headerTop = Math.max(8, insets.top + 6);
  const [showFilter, setShowFilter] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [selectedReport, setSelectedReport] = useState<any | null>(null);

  const formatScore = (val: any) => {
    if (val == null) return '0%';
    const n = Number(val);
    if (Number.isNaN(n)) return String(val);
    return Number.isInteger(n) ? `${n}%` : `${n.toFixed(2)}%`;
  };

  const openReport = (report: any) => {
    setSelectedReport(report);
    setReportModalVisible(true);
  };

  const closeReport = () => {
    setSelectedReport(null);
    setReportModalVisible(false);
  };

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const token = (useAuthStore.getState() as any).token;
        const headers: any = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;
        const resp = await fetch(`${API}/attempts?status=finished`, { headers });
        if (!resp.ok) {
          console.warn('Failed to load attempts', resp.status);
          return;
        }
        const data = await resp.json();
        if (mounted) setItems(data);
      } catch (e) {
        console.error('Error loading history attempts', e);
      }
    };
    load();
    return () => { mounted = false };
  }, []);
  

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
          {items.length === 0 ? (
            <View style={{ paddingVertical: 20, alignItems: 'center' }}>
              <Text style={{ color: 'rgb(111,121,128)' }}>Nenhum histórico encontrado.</Text>
            </View>
          ) : (
            (() => {
              const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
              const start = (page - 1) * pageSize;
              const pageItems = items.slice(start, start + pageSize);
              return (
                <>
                  {pageItems.map((it) => {
              const quizTitle = it.quiz_title || `Quiz ${it.quiz_id}`;
              const finished = it.finished_at ? new Date(it.finished_at) : null;
              const dateLabel = finished ? finished.toLocaleDateString() : '—';
              const score = (it.report_json && it.report_json.percent != null) ? Math.round(it.report_json.percent) : (it.total_score != null && it.max_score != null ? Math.round((it.total_score / it.max_score) * 100) : null);
                    return (
                      <View key={String(it.id)} style={styles.card}>
                        <View style={styles.leftRow}>
                          <View style={styles.letterBox}>
                            <Text style={styles.letter}>{(quizTitle || 'Q').charAt(0).toUpperCase()}</Text>
                          </View>
                          <View style={styles.metaColumn}>
                            <Text style={styles.cardTitle} numberOfLines={2} ellipsizeMode="tail">{quizTitle}</Text>
                            <View style={styles.rowSmallWithButton}>
                              <View>
                                <View style={styles.rowSmall}>
                                  <Text style={styles.muted}>Feito dia</Text>
                                  <Text style={styles.green}> {dateLabel}</Text>
                                </View>
                                <View style={styles.rowSmall}>
                                  <Text style={styles.muted}>Score</Text>
                                  <Text style={styles.green}> {score != null ? `${score}%` : '—'}</Text>
                                </View>
                              </View>
                              <TouchableOpacity style={styles.playButton} onPress={() => {
                                const r = it.report_json || {};
                                const correct = r.correct_count != null ? r.correct_count : null;
                                const incorrect = r.incorrect_count != null ? r.incorrect_count : null;
                                const total = r.per_question ? r.per_question.length : ((correct != null || incorrect != null) ? ((correct || 0) + (incorrect || 0) + (r.skipped_count || 0)) : null);
                                const scoreVal = r.percent != null ? r.percent : (it.total_score && it.max_score ? Math.round((it.total_score / it.max_score) * 100) : null);
                                const time_ms = it.time_spent_ms != null ? it.time_spent_ms : (r.time_total_ms != null ? r.time_total_ms : null);
                                openReport({ correct, incorrect, total, score: scoreVal, time_ms, attempts: 1 });
                              }}>
                                <Text style={styles.playText}>Relatório</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                  <View style={styles.paginationContainer}>
                    <TouchableOpacity disabled={page <= 1} style={[styles.pageButton, page <= 1 && { opacity: 0.4 }]} onPress={() => setPage((p) => Math.max(1, p - 1))}>
                      <Text style={styles.pageButtonText}>Anterior</Text>
                    </TouchableOpacity>
                    <Text style={styles.pageInfo}>{`${page} / ${totalPages}`}</Text>
                    <TouchableOpacity disabled={page >= totalPages} style={[styles.pageButton, page >= totalPages && { opacity: 0.4 }]} onPress={() => setPage((p) => Math.min(totalPages, p + 1))}>
                      <Text style={styles.pageButtonText}>Próxima</Text>
                    </TouchableOpacity>
                  </View>
                </>
              );
            })()
          )}
        </View>
      </ScrollView>

      {/* Report modal */}
      <Modal visible={reportModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Relatório do Quiz</Text>
            {selectedReport ? (
              <View style={styles.modalBody}>
                {selectedReport.correct != null || selectedReport.incorrect != null ? (
                  <>
                    <Text style={styles.modalLine}>Acertos: <Text style={styles.modalValue}>{selectedReport.correct ?? 0}</Text></Text>
                    <Text style={styles.modalLine}>Erros: <Text style={styles.modalValue}>{selectedReport.incorrect ?? 0}</Text></Text>
                    <Text style={styles.modalLine}>Total: <Text style={styles.modalValue}>{selectedReport.total ?? 0}</Text></Text>
                  </>
                ) : null}

                {selectedReport.score != null ? (
                  <Text style={styles.modalLine}>Nota final: <Text style={styles.modalValue}>{formatScore(selectedReport.score)}</Text></Text>
                ) : null}

                {selectedReport.time_ms != null ? (
                  <Text style={styles.modalLine}>Tempo: <Text style={styles.modalValue}>{`${Math.floor((selectedReport.time_ms/1000)/60)}:${String(Math.floor((selectedReport.time_ms/1000)%60)).padStart(2,'0')}`}</Text></Text>
                ) : null}

                {selectedReport.attempts != null ? (
                  <Text style={styles.modalLine}>Tentativas: <Text style={styles.modalValue}>{selectedReport.attempts}</Text></Text>
                ) : null}
              </View>
            ) : (
              <Text style={styles.modalLine}>Nenhum relatório disponível.</Text>
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCloseButton} onPress={closeReport}>
                <Text style={styles.modalCloseText}>Fechar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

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
  rowSmallWithButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8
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
    // positioned by parent layout (no absolute positioning)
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
  /* Modal / pagination styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: 'rgb(74,80,85)',
    marginBottom: 12,
  },
  modalBody: {
    marginBottom: 16,
  },
  modalLine: {
    fontSize: 15,
    color: 'rgb(74,80,85)',
    marginBottom: 6,
  },
  modalValue: {
    fontWeight: '700',
    color: 'rgb(74,80,85)'
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalCloseButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: 'rgb(95,189,255)'
  },
  modalCloseText: {
    color: '#fff',
    fontWeight: '700',
  },
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  pageButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#eef6fb',
    borderRadius: 8,
  },
  pageButtonText: {
    color: 'rgb(74,80,85)'
  },
  pageInfo: {
    color: 'rgb(111,121,128)'
  },
});
