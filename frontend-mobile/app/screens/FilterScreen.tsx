import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
// Ionicons removed: unused in this component
import AsyncStorage from '@react-native-async-storage/async-storage';

type Props = {
  navigation?: any;
  onClose?: () => void;
  onApply?: (filters?: { ordenarPor?: string; area?: string; categories?: string[] }) => void;
  onClear?: () => void;
};

// FilterScreen simplified to match design: title, divider, Ordenar por, Área, Categoria, footer

const FilterScreen: React.FC<Props> = ({ navigation, onClose, onApply, onClear }) => {
  const [ordenarPor, setOrdenarPor] = useState<'relevancia' | 'alfabetico' | 'recentes'>('relevancia');
  const [area, setArea] = useState<'geral' | 'cirurgia' | 'ortopedia'>('geral');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  function toggleCategory(name: string) {
    setSelectedCategories((prev) =>
      prev.includes(name) ? prev.filter((p) => p !== name) : [...prev, name]
    );
  }

  function handleClose() {
    if (onClose) return onClose();
    if (navigation && navigation.goBack) return navigation.goBack();
  }

  function handleApply() {
    // Salva as seleções e notifica o pai — somente aqui persistimos as alterações
    (async () => {
      try {
        const payload = JSON.stringify({ ordenarPor, area, categories: selectedCategories });
        await AsyncStorage.setItem('@filters_instruments', payload);
      } catch (_e) {
        // ignore
      }
    })();

    if (onApply) return onApply({ ordenarPor, area, categories: selectedCategories });
    // fallback: simplesmente fecha
    return handleClose();
  }

  async function handleClear() {
    setSelectedCategories([]);
    setOrdenarPor('relevancia');
    setArea('geral');
    try {
      await AsyncStorage.removeItem('@filters_instruments');
    } catch (_e) {
      // ignore
    }
    // Apenas limpa localmente e no storage — não fecha o modal nem aplica automaticamente
    if (onClear) onClear();
  }

  // Persistir filtros localmente para manter seleção ao navegar fora/voltar
  useEffect(() => {
    async function loadFilters() {
      try {
        const raw = await AsyncStorage.getItem('@filters_instruments');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.ordenarPor) setOrdenarPor(parsed.ordenarPor);
          if (parsed.area) setArea(parsed.area);
          if (Array.isArray(parsed.categories)) setSelectedCategories(parsed.categories);
        }
      } catch (_e) {
        // ignore
      }
    }
    loadFilters();
  }, []);

  // Nota: não salvamos automaticamente ao mudar; apenas quando o usuário clicar em "Aplicar filtros"

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.handleContainer}>
          <View style={styles.handle} />
        </View>
        <Text style={styles.title}>Filtros</Text>
      </View>
      

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Ordenar por */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Ordenar por</Text>
          <View style={styles.segmentContainer}>
            <TouchableOpacity
              style={[styles.segmentButtonInner, ordenarPor === 'relevancia' && styles.segmentInnerActive]}
              onPress={() => setOrdenarPor('relevancia')}
            >
              <Text style={[styles.segmentTextInner, ordenarPor === 'relevancia' && styles.segmentTextInnerActive]}>Mais relevantes</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segmentButtonInner, ordenarPor === 'recentes' && styles.segmentInnerActive]}
              onPress={() => setOrdenarPor('recentes')}
            >
              <Text style={[styles.segmentTextInner, ordenarPor === 'recentes' && styles.segmentTextInnerActive]}>Mais recentes</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Área */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Área</Text>
          <View style={styles.segmentContainer}>
            <TouchableOpacity
              style={[styles.segmentButtonInner, area === 'geral' && styles.segmentInnerActive]}
              onPress={() => setArea('geral')}
            >
              <Text style={[styles.segmentTextInner, area === 'geral' && styles.segmentTextInnerActive]}>Todos</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segmentButtonInner, area === 'cirurgia' && styles.segmentInnerActive]}
              onPress={() => setArea('cirurgia')}
            >
              <Text style={[styles.segmentTextInner, area === 'cirurgia' && styles.segmentTextInnerActive]}>Medicina</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segmentButtonInner, area === 'ortopedia' && styles.segmentInnerActive]}
              onPress={() => setArea('ortopedia')}
            >
              <Text style={[styles.segmentTextInner, area === 'ortopedia' && styles.segmentTextInnerActive]}>Odontologia</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Categoria (chips) */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Categoria</Text>
          <View style={styles.chipsRow}>
            {[
              { key: 'Diérese', label: 'Diérese', color: 'rgb(255,210,94)' },
              { key: 'Hemostasia', label: 'Hemostasia', color: 'rgb(123,102,255)' },
              { key: 'Preensão/Afastamento', label: 'Preensão/Afastamento', color: 'rgb(95,189,255)' },
              { key: 'Síntese', label: 'Síntese', color: 'rgb(150,239,255)' },
            ].map((c) => {
              const selected = selectedCategories.includes(c.key);
              return (
                <TouchableOpacity
                  key={c.key}
                  onPress={() => toggleCategory(c.key)}
                  style={[
                    styles.chip,
                    selected ? { backgroundColor: c.color } : { backgroundColor: '#fff', borderWidth: 1, borderColor: 'rgb(216,216,218)' },
                  ]}
                >
                  <Text style={[styles.chipText, selected ? { color: '#fff' } : { color: 'rgb(74,80,85)' }]}>{c.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Espaço para o botão fixo - mantém o conteúdo deslocado para cima */}
        <View style={{ height: 60 }} />
      </ScrollView>

      {/* Footer fixo com ações */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.applyButton} onPress={handleApply}>
          <Text style={styles.applyButtonText}>Aplicar filtros</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.clearButton} onPress={handleClear}>
          <Text style={styles.clearButtonText}>Limpar filtro</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgb(255,255,255)',
  },
  header: {
    width: '100%',
    flexDirection: 'column',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 5,
  },
  backButton: {
    width: 40,
    alignItems: 'flex-start',
  },
  title: {
    fontSize: 20,
    fontFamily: 'Poppins',
    fontWeight: '600',
    color: 'rgb(74, 80, 85)',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 18,
  },
  sectionLabel: {
    fontSize: 17,
    fontFamily: 'Inter',
    fontWeight: '500',
    color: 'rgb(74, 80, 85)',
    marginBottom: 4,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 4,
  },
  segmentButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'rgb(216,216,218)',
  },
  segmentActive: {
    backgroundColor: 'rgba(95,189,255,0.12)',
    borderColor: 'transparent',
  },
  segmentText: {
    fontSize: 14,
    color: 'rgb(111, 121, 128)',
    fontFamily: 'Poppins',
    fontWeight: '500',
  },
  segmentTextActive: {
    color: 'rgb(74,80,85)',
  },
  headerDivider: {
    height: 1,
    backgroundColor: 'rgb(236,236,236)',
    marginHorizontal: 0,
  },
  segmentContainer: {
    backgroundColor: 'rgb(236,236,236)',
    borderRadius: 12,
    padding: 4,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
  },
  segmentButtonInner: {
    paddingVertical: 6,
    paddingHorizontal: 22,
    borderRadius: 10,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    flexShrink: 1,
  },
  segmentInnerActive: {
    backgroundColor: '#fff',
    borderRadius: 10,
    shadowColor: 'rgba(0,0,0,0.08)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentTextInner: {
    fontSize: 14,
    color: 'rgb(111,121,128)',
    fontFamily: 'Poppins',
    fontWeight: '500',
  },
  segmentTextInnerActive: {
    color: 'rgb(74,80,85)',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    // use margins on chips for spacing (gap is not available on all RN versions)
    marginHorizontal: -4,
  },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: 'rgb(255,255,255)',
    borderWidth: 1,
    borderColor: 'rgb(216,216,218)',
    marginRight: 8,
    marginBottom: 8,
  },
  chipSelected: {
    backgroundColor: 'rgb(123,102,255)',
    borderColor: 'transparent',
  },
  chipText: {
    color: 'rgb(74,80,85)',
    fontFamily: 'Poppins',
    fontSize: 14,
  },
  chipTextSelected: {
    color: '#fff',
  },
  listSection: {
    marginTop: 8,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgb(196,196,196)',
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: 'rgb(255,255,255)',
    borderWidth: 1,
    borderColor: 'rgb(224,224,224)',
    marginRight: 12,
  },
  itemText: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    color: 'rgb(74,80,85)',
    fontFamily: 'Poppins',
    marginBottom: 2,
  },
  itemSubtitle: {
    fontSize: 12,
    color: 'rgb(111,121,128)',
    fontFamily: 'Poppins',
    lineHeight: 16,
  },
  itemAction: {
    paddingLeft: 12,
    paddingRight: 0,
  },
  /* removed list styles — kept minimal for future use */
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingBottom: 24,
    paddingTop: 12,
    backgroundColor: 'transparent',
  },
  applyButton: {
    backgroundColor: 'rgb(95,189,255)',
    borderRadius: 28,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  applyButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '500',
    fontFamily: 'Poppins',
  },
  clearButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButtonText: {
    color: 'rgb(220, 53, 69)',
    fontSize: 16,
    fontWeight: '500',
    fontFamily: 'Poppins',
    marginBottom: 10,
  },
  handleContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 8,
  },
  handle: {
    width: 64,
    height: 4,
    borderRadius: 4,
    backgroundColor: 'rgba(60,60,67,0.12)',
  },
  
});

export default FilterScreen;
