import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Modal, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Audio } from 'expo-av';

let HYMNS_CACHE: any = null;
let HYMNS_LIST_CACHE: { number: number; title: string }[] | null = null;

function getHymnsData() {
  if (!HYMNS_CACHE) {
    HYMNS_CACHE = require('../../data/hymns.json');
  }
  return HYMNS_CACHE;
}

function getHymnsList() {
  if (!HYMNS_LIST_CACHE) {
    const data = getHymnsData();
    HYMNS_LIST_CACHE = Object.keys(data)
      .filter(key => key !== '-1')
      .map(key => ({
        number: parseInt(key),
        title: data[key].hino?.split(' - ')[1] || `Hino ${key}`,
      }))
      .sort((a, b) => a.number - b.number);
  }
  return HYMNS_LIST_CACHE;
}

const AMBIENT_MUSIC = [
  { id: 1, name: 'Relaxamento', icon: 'leaf', color: '#10B981' },
  { id: 2, name: 'Meditação', icon: 'flower', color: '#8B5CF6' },
  { id: 3, name: 'Oração', icon: 'hand-right', color: '#F59E0B' },
  { id: 4, name: 'Adoração', icon: 'heart', color: '#EF4444' },
  { id: 5, name: 'Natureza', icon: 'water', color: '#3B82F6' },
];

const HymnItem = memo(({ 
  hymn, 
  isFavorite, 
  onPress, 
  onFavoritePress, 
  themeColors 
}: { 
  hymn: { number: number; title: string };
  isFavorite: boolean;
  onPress: () => void;
  onFavoritePress: () => void;
  themeColors: any;
}) => (
  <TouchableOpacity
    style={[styles.hymnItem, { backgroundColor: themeColors.card }]}
    onPress={onPress}
  >
    <View style={[styles.hymnNumber, { backgroundColor: themeColors.primary }]}>
      <Text style={styles.hymnNumberText}>{hymn.number}</Text>
    </View>
    <View style={styles.hymnInfo}>
      <Text style={[styles.hymnTitle, { color: themeColors.text }]} numberOfLines={1}>
        {hymn.title}
      </Text>
    </View>
    <TouchableOpacity 
      style={styles.favoriteBtn}
      onPress={onFavoritePress}
    >
      <Ionicons 
        name={isFavorite ? 'heart' : 'heart-outline'} 
        size={22} 
        color={isFavorite ? '#EF4444' : themeColors.textSecondary} 
      />
    </TouchableOpacity>
    <Ionicons name="chevron-forward" size={20} color={themeColors.textSecondary} />
  </TouchableOpacity>
));

export default function Hymnal() {
  const { isDark, themeColors } = useTheme();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'todos' | 'favoritos' | 'recentes'>('todos');
  const [favorites, setFavorites] = useState<number[]>([]);
  const [recents, setRecents] = useState<number[]>([]);
  const [showPrayerScreen, setShowPrayerScreen] = useState(false);
  const [ambientSound, setAmbientSound] = useState<Audio.Sound | null>(null);
  const [playingAmbient, setPlayingAmbient] = useState<number | null>(null);
  const [isReady, setIsReady] = useState(false);

  const hymnsList = useMemo(() => getHymnsList(), []);

  useEffect(() => {
    const init = async () => {
      await Promise.all([loadFavorites(), loadRecents()]);
      setIsReady(true);
    };
    init();
    
    return () => {
      if (ambientSound) {
        ambientSound.unloadAsync();
      }
    };
  }, []);

  const loadFavorites = async () => {
    try {
      const stored = await AsyncStorage.getItem('hymnFavorites');
      if (stored) {
        setFavorites(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
    }
  };

  const loadRecents = async () => {
    try {
      const stored = await AsyncStorage.getItem('hymnRecents');
      if (stored) {
        setRecents(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Error loading recents:', error);
    }
  };

  const toggleFavorite = useCallback(async (hymnNumber: number) => {
    setFavorites(prev => {
      const newFavorites = prev.includes(hymnNumber)
        ? prev.filter(f => f !== hymnNumber)
        : [...prev, hymnNumber];
      AsyncStorage.setItem('hymnFavorites', JSON.stringify(newFavorites));
      return newFavorites;
    });
  }, []);

  const addToRecents = useCallback(async (hymnNumber: number) => {
    setRecents(prev => {
      const newRecents = [hymnNumber, ...prev.filter(r => r !== hymnNumber)].slice(0, 5);
      AsyncStorage.setItem('hymnRecents', JSON.stringify(newRecents));
      return newRecents;
    });
  }, []);

  const handleHymnPress = useCallback((hymnNumber: number) => {
    addToRecents(hymnNumber);
    router.push(`/hymn-player?number=${hymnNumber}`);
  }, [addToRecents, router]);

  const toggleAmbientMusic = useCallback(async (musicId: number) => {
    try {
      if (playingAmbient === musicId) {
        if (ambientSound) {
          await ambientSound.stopAsync();
          await ambientSound.unloadAsync();
        }
        setAmbientSound(null);
        setPlayingAmbient(null);
      } else {
        if (ambientSound) {
          await ambientSound.stopAsync();
          await ambientSound.unloadAsync();
        }
        
        const { sound } = await Audio.Sound.createAsync(
          require('../../assets/sounds/gentle.wav'),
          { shouldPlay: true, isLooping: true }
        );
        setAmbientSound(sound);
        setPlayingAmbient(musicId);
      }
    } catch (error) {
      console.error('Error with ambient music:', error);
    }
  }, [playingAmbient, ambientSound]);

  const filteredHymns = useMemo(() => {
    let hymns = hymnsList;
    
    if (activeTab === 'favoritos') {
      hymns = hymns.filter(h => favorites.includes(h.number));
    } else if (activeTab === 'recentes') {
      hymns = recents.map(r => hymnsList.find(h => h.number === r)).filter(Boolean) as typeof hymnsList;
    }
    
    if (search) {
      const searchLower = search.toLowerCase();
      hymns = hymns.filter(hymn =>
        hymn.title.toLowerCase().includes(searchLower) ||
        hymn.number.toString().includes(search)
      );
    }
    
    return hymns;
  }, [hymnsList, activeTab, favorites, recents, search]);

  const renderHymnItem = useCallback(({ item }: { item: { number: number; title: string } }) => (
    <HymnItem
      hymn={item}
      isFavorite={favorites.includes(item.number)}
      onPress={() => handleHymnPress(item.number)}
      onFavoritePress={() => toggleFavorite(item.number)}
      themeColors={themeColors}
    />
  ), [favorites, handleHymnPress, toggleFavorite, themeColors]);

  const keyExtractor = useCallback((item: { number: number }) => item.number.toString(), []);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <View style={[styles.topBar, { backgroundColor: themeColors.card, borderBottomColor: themeColors.border }]}>
        <Text style={[styles.topBarText, { color: themeColors.headerText }]}>🕊️ Verso Diário</Text>
      </View>

      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.title, { color: themeColors.text }]}>
              Hinário
            </Text>
            <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>
              Harpa Cristã - {hymnsList.length} hinos
            </Text>
          </View>
          <TouchableOpacity 
            style={[styles.prayerButton, { backgroundColor: themeColors.primary + '20' }]}
            onPress={() => setShowPrayerScreen(true)}
          >
            <Ionicons 
              name={playingAmbient ? "pause-circle" : "hand-right"} 
              size={20} 
              color={themeColors.primary} 
            />
            <Text style={[styles.prayerButtonText, { color: themeColors.primary }]}>
              {playingAmbient ? 'Tocando' : 'Fundo para Oração'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'todos' && { backgroundColor: themeColors.primary }]}
          onPress={() => setActiveTab('todos')}
        >
          <Text style={[styles.tabText, { color: activeTab === 'todos' ? '#FFFFFF' : themeColors.textSecondary }]}>
            Todos
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'favoritos' && { backgroundColor: themeColors.primary }]}
          onPress={() => setActiveTab('favoritos')}
        >
          <Ionicons 
            name="heart" 
            size={14} 
            color={activeTab === 'favoritos' ? '#FFFFFF' : themeColors.textSecondary} 
          />
          <Text style={[styles.tabText, { color: activeTab === 'favoritos' ? '#FFFFFF' : themeColors.textSecondary }]}>
            Favoritos ({favorites.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'recentes' && { backgroundColor: themeColors.primary }]}
          onPress={() => setActiveTab('recentes')}
        >
          <Ionicons 
            name="time" 
            size={14} 
            color={activeTab === 'recentes' ? '#FFFFFF' : themeColors.textSecondary} 
          />
          <Text style={[styles.tabText, { color: activeTab === 'recentes' ? '#FFFFFF' : themeColors.textSecondary }]}>
            Recentes
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <View style={[styles.searchBox, { backgroundColor: themeColors.card }]}>
          <Ionicons name="search" size={20} color={themeColors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: themeColors.text }]}
            placeholder="Buscar hino por número ou título..."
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

      {filteredHymns.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="musical-notes-outline" size={48} color={themeColors.textSecondary} />
          <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>
            {activeTab === 'favoritos' ? 'Nenhum hino favorito ainda' : 
             activeTab === 'recentes' ? 'Nenhum hino recente' : 
             'Nenhum hino encontrado'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredHymns}
          renderItem={renderHymnItem}
          keyExtractor={keyExtractor}
          contentContainerStyle={styles.listContainer}
          initialNumToRender={15}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={true}
          getItemLayout={(data, index) => ({
            length: 72,
            offset: 72 * index,
            index,
          })}
        />
      )}

      <Modal visible={showPrayerScreen} animationType="slide">
        <View style={[styles.prayerScreenContainer, { backgroundColor: themeColors.background }]}>
          <View style={[styles.prayerHeader, { backgroundColor: themeColors.card, borderBottomColor: themeColors.border }]}>
            <TouchableOpacity onPress={() => setShowPrayerScreen(false)} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color={themeColors.text} />
            </TouchableOpacity>
            <Text style={[styles.prayerHeaderTitle, { color: themeColors.text }]}>
              Fundo para Oração
            </Text>
            <View style={{ width: 40 }} />
          </View>

          <ScrollView style={styles.prayerContent}>
            <View style={styles.prayerIntro}>
              <View style={[styles.prayerIconCircle, { backgroundColor: themeColors.primary + '20' }]}>
                <Ionicons name="hand-right" size={48} color={themeColors.primary} />
              </View>
              <Text style={[styles.prayerIntroTitle, { color: themeColors.text }]}>
                Momento de Oração
              </Text>
              <Text style={[styles.prayerIntroText, { color: themeColors.textSecondary }]}>
                Escolha um som ambiente para acompanhar seu momento de oração e reflexão
              </Text>
            </View>

            <Text style={[styles.prayerSectionTitle, { color: themeColors.text }]}>
              Sons Disponíveis
            </Text>

            <View style={styles.ambientList}>
              {AMBIENT_MUSIC.map(music => (
                <TouchableOpacity
                  key={music.id}
                  style={[
                    styles.ambientCard,
                    { backgroundColor: themeColors.card },
                    playingAmbient === music.id && { borderColor: music.color, borderWidth: 2 }
                  ]}
                  onPress={() => toggleAmbientMusic(music.id)}
                >
                  <View style={[styles.ambientIconContainer, { backgroundColor: music.color + '20' }]}>
                    <Ionicons name={music.icon as any} size={32} color={music.color} />
                  </View>
                  <View style={styles.ambientInfo}>
                    <Text style={[styles.ambientName, { color: themeColors.text }]}>
                      {music.name}
                    </Text>
                    <Text style={[styles.ambientDesc, { color: themeColors.textSecondary }]}>
                      Som ambiente relaxante
                    </Text>
                  </View>
                  <View style={styles.ambientControls}>
                    {playingAmbient === music.id ? (
                      <View style={[styles.playingBadge, { backgroundColor: music.color }]}>
                        <Ionicons name="pause" size={16} color="#FFFFFF" />
                        <Text style={styles.playingBadgeText}>Pausar</Text>
                      </View>
                    ) : (
                      <View style={[styles.playButton, { backgroundColor: music.color + '20' }]}>
                        <Ionicons name="play" size={20} color={music.color} />
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            {playingAmbient && (
              <View style={[styles.nowPlayingCard, { backgroundColor: themeColors.card }]}>
                <View style={styles.nowPlayingInfo}>
                  <Ionicons name="musical-notes" size={24} color={themeColors.primary} />
                  <View>
                    <Text style={[styles.nowPlayingLabel, { color: themeColors.textSecondary }]}>
                      Tocando agora
                    </Text>
                    <Text style={[styles.nowPlayingName, { color: themeColors.text }]}>
                      {AMBIENT_MUSIC.find(m => m.id === playingAmbient)?.name}
                    </Text>
                  </View>
                </View>
                <View style={styles.nowPlayingControls}>
                  <View style={styles.loopIndicator}>
                    <Ionicons name="repeat" size={18} color={themeColors.primary} />
                    <Text style={[styles.loopText, { color: themeColors.textSecondary }]}>Loop</Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.stopButton, { backgroundColor: '#EF4444' }]}
                    onPress={() => toggleAmbientMusic(playingAmbient)}
                  >
                    <Ionicons name="stop" size={20} color="#FFFFFF" />
                    <Text style={styles.stopButtonText}>Parar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View style={{ height: 40 }} />
          </ScrollView>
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
  headerRow: {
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
  prayerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  prayerButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 12,
    gap: 8,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
    gap: 4,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
  },
  searchContainer: {
    paddingHorizontal: 16,
    marginBottom: 12,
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
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 12,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  hymnItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 8,
    borderRadius: 12,
    gap: 12,
    height: 64,
  },
  hymnNumber: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hymnNumberText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  hymnInfo: {
    flex: 1,
  },
  hymnTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  favoriteBtn: {
    padding: 8,
  },
  prayerScreenContainer: {
    flex: 1,
  },
  prayerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  prayerHeaderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  prayerContent: {
    flex: 1,
    padding: 20,
  },
  prayerIntro: {
    alignItems: 'center',
    marginBottom: 32,
  },
  prayerIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  prayerIntroTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  prayerIntroText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  prayerSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  ambientList: {
    gap: 12,
  },
  ambientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    gap: 16,
  },
  ambientIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ambientInfo: {
    flex: 1,
  },
  ambientName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  ambientDesc: {
    fontSize: 13,
  },
  ambientControls: {
    alignItems: 'center',
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  playingBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  nowPlayingCard: {
    marginTop: 24,
    padding: 20,
    borderRadius: 16,
  },
  nowPlayingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  nowPlayingLabel: {
    fontSize: 12,
  },
  nowPlayingName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  nowPlayingControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  loopIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  loopText: {
    fontSize: 13,
  },
  stopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  stopButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
