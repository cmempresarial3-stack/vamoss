import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, Modal, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { bibleBooks } from '../../data/bible-books';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BookItem = memo(({ 
  book, 
  onPress, 
  themeColors 
}: { 
  book: { name: string; chapters: number };
  onPress: () => void;
  themeColors: any;
}) => (
  <TouchableOpacity
    style={[styles.bookItem, { backgroundColor: themeColors.card }]}
    onPress={onPress}
  >
    <View>
      <Text style={[styles.bookName, { color: themeColors.text }]}>
        {book.name}
      </Text>
      <Text style={[styles.bookChapters, { color: themeColors.textSecondary }]}>
        {book.chapters} capítulos
      </Text>
    </View>
    <Ionicons name="chevron-forward" size={20} color={themeColors.textSecondary} />
  </TouchableOpacity>
));

export default function Bible() {
  const { themeColors } = useTheme();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [testament, setTestament] = useState<'all' | 'AT' | 'NT'>('all');
  const [translation, setTranslation] = useState('ACF');
  const [showTranslationModal, setShowTranslationModal] = useState(false);

  useEffect(() => {
    loadTranslation();
  }, []);

  const loadTranslation = async () => {
    try {
      const saved = await AsyncStorage.getItem('bibleTranslation');
      if (saved) setTranslation(saved);
    } catch (error) {
      console.error('Error loading translation:', error);
    }
  };

  const saveTranslation = async (newTranslation: string) => {
    try {
      await AsyncStorage.setItem('bibleTranslation', newTranslation);
      setTranslation(newTranslation);
      setShowTranslationModal(false);
    } catch (error) {
      console.error('Error saving translation:', error);
    }
  };

  const filteredBooks = useMemo(() => {
    return bibleBooks.filter(book => {
      const matchesTestament = testament === 'all' || book.testament === testament;
      const matchesSearch = book.name.toLowerCase().includes(search.toLowerCase());
      return matchesTestament && matchesSearch;
    });
  }, [testament, search]);

  const handleBookPress = useCallback((book: { name: string; chapters: number }) => {
    router.push(`/bible-reader?book=${encodeURIComponent(book.name)}&chapter=1`);
  }, [router]);

  const getTranslationName = (code: string) => {
    const translations: Record<string, string> = {
      'ACF': 'Almeida Corrigida Fiel',
      'ARA': 'Almeida Revista e Atualizada',
      'NVI': 'Nova Versão Internacional',
    };
    return translations[code] || code;
  };

  const renderBookItem = useCallback(({ item }: { item: { name: string; chapters: number } }) => (
    <BookItem
      book={item}
      onPress={() => handleBookPress(item)}
      themeColors={themeColors}
    />
  ), [handleBookPress, themeColors]);

  const keyExtractor = useCallback((item: { name: string }) => item.name, []);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <View style={[styles.topBar, { backgroundColor: themeColors.card, borderBottomColor: themeColors.border }]}>
        <Text style={[styles.topBarText, { color: themeColors.headerText }]}>🕊️ Verso Diário</Text>
      </View>

      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View>
            <Text style={[styles.title, { color: themeColors.text }]}>
              Bíblia Sagrada
            </Text>
            <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>
              {getTranslationName(translation)}
            </Text>
          </View>
          <TouchableOpacity 
            style={[styles.translationButton, { backgroundColor: themeColors.primary + '20' }]}
            onPress={() => setShowTranslationModal(true)}
          >
            <Text style={[styles.translationButtonText, { color: themeColors.primary }]}>
              Alterar tradução
            </Text>
            <Ionicons name="chevron-down" size={16} color={themeColors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <View style={[styles.searchBox, { backgroundColor: themeColors.card }]}>
          <Ionicons name="search" size={20} color={themeColors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: themeColors.text }]}
            placeholder="Buscar livro..."
            placeholderTextColor={themeColors.textSecondary}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={20} color={themeColors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterButton, testament === 'all' && { backgroundColor: themeColors.primary }]}
          onPress={() => setTestament('all')}
        >
          <Text style={[styles.filterText, { color: testament === 'all' ? '#FFFFFF' : themeColors.textSecondary }]}>
            Todos
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, testament === 'AT' && { backgroundColor: themeColors.primary }]}
          onPress={() => setTestament('AT')}
        >
          <Text style={[styles.filterText, { color: testament === 'AT' ? '#FFFFFF' : themeColors.textSecondary }]}>
            Antigo Testamento
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, testament === 'NT' && { backgroundColor: themeColors.primary }]}
          onPress={() => setTestament('NT')}
        >
          <Text style={[styles.filterText, { color: testament === 'NT' ? '#FFFFFF' : themeColors.textSecondary }]}>
            Novo Testamento
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredBooks}
        renderItem={renderBookItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={styles.listContainer}
        initialNumToRender={20}
        maxToRenderPerBatch={15}
        windowSize={5}
        removeClippedSubviews={true}
        getItemLayout={(data, index) => ({
          length: 76,
          offset: 76 * index,
          index,
        })}
      />

      <Modal visible={showTranslationModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.translationModalContent, { backgroundColor: themeColors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: themeColors.text }]}>
                Selecionar Tradução
              </Text>
              <TouchableOpacity onPress={() => setShowTranslationModal(false)}>
                <Ionicons name="close" size={24} color={themeColors.text} />
              </TouchableOpacity>
            </View>
            
            <TouchableOpacity
              style={[styles.translationItem, translation === 'ACF' && { backgroundColor: themeColors.primary + '20', borderColor: themeColors.primary, borderWidth: 1 }]}
              onPress={() => saveTranslation('ACF')}
            >
              <View>
                <Text style={[styles.translationItemTitle, { color: themeColors.text }]}>
                  Almeida Corrigida Fiel (ACF)
                </Text>
                <Text style={[styles.translationItemDesc, { color: themeColors.textSecondary }]}>
                  Tradução fiel ao texto original
                </Text>
              </View>
              {translation === 'ACF' && <Ionicons name="checkmark-circle" size={24} color={themeColors.primary} />}
            </TouchableOpacity>

            <View style={[styles.translationItem, { opacity: 0.5 }]}>
              <View>
                <Text style={[styles.translationItemTitle, { color: themeColors.textSecondary }]}>
                  Mais traduções em breve
                </Text>
                <Text style={[styles.translationItemDesc, { color: themeColors.textSecondary }]}>
                  NVI, ARA e outras
                </Text>
              </View>
              <Ionicons name="time-outline" size={24} color={themeColors.textSecondary} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  topBarText: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  header: {
    padding: 20,
    paddingBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
  },
  translationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
  },
  translationButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  searchContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  bookItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    marginBottom: 8,
    borderRadius: 12,
    height: 68,
  },
  bookName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  bookChapters: {
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  translationModalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  translationItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  translationItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  translationItemDesc: {
    fontSize: 13,
  },
});
