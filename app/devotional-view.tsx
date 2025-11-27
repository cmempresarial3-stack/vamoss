import { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Share, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../contexts/ThemeContext';
import { getTodayVerse } from '../data/verses';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function DevotionalView() {
  const { themeColors } = useTheme();
  const router = useRouter();
  const [verse, setVerse] = useState({ text: '', reference: '' });
  const [isFavorite, setIsFavorite] = useState(false);

  const devotional = {
    id: `devotional_${new Date().toISOString().split('T')[0]}`,
    title: 'Caminhando com Fé',
    content: `A vida cristã é uma jornada que requer fé constante e confiança em Deus. Quando enfrentamos desafios, é fácil nos sentirmos sobrecarregados e questionar o caminho à nossa frente.

No entanto, o Senhor nos lembra através de Sua Palavra que Ele está sempre conosco. Cada passo que damos, cada decisão que tomamos, deve ser fundamentada na confiança de que Deus tem um plano perfeito para nossas vidas.

Hoje, reflita sobre como você tem depositado sua confiança em Deus. Você tem buscado a direção Dele em oração? Está disposto a seguir mesmo quando o caminho parece incerto? Lembre-se de que a fé não significa ausência de dúvidas, mas a escolha de confiar apesar delas.

Deus está trabalhando em sua vida, mesmo nos momentos que você não consegue ver. Permaneça firme, continue orando, e confie que Ele está guiando seus passos para algo maravilhoso.`,
    questions: [
      'Como posso fortalecer minha fé diariamente?',
      'Quais áreas da minha vida preciso entregar a Deus?',
      'De que forma posso demonstrar confiança em Deus hoje?'
    ],
    prayer: 'Senhor, obrigado por estar sempre ao meu lado. Ajuda-me a confiar em Ti em todas as circunstâncias. Fortalece minha fé e guia meus passos segundo a Tua vontade. Em nome de Jesus, amém.'
  };

  useEffect(() => {
    const todayVerse = getTodayVerse();
    setVerse(todayVerse);
    checkFavorite();
  }, []);

  const checkFavorite = async () => {
    try {
      const stored = await AsyncStorage.getItem('favoriteDevotionals');
      if (stored) {
        const favorites = JSON.parse(stored);
        setIsFavorite(favorites.some((d: any) => d.id === devotional.id));
      }
    } catch (error) {
      console.error('Error checking favorite:', error);
    }
  };

  const toggleFavorite = async () => {
    try {
      const stored = await AsyncStorage.getItem('favoriteDevotionals');
      let favorites = stored ? JSON.parse(stored) : [];
      
      if (isFavorite) {
        favorites = favorites.filter((d: any) => d.id !== devotional.id);
      } else {
        favorites.push({
          ...devotional,
          verse,
          date: new Date().toISOString(),
        });
      }
      
      await AsyncStorage.setItem('favoriteDevotionals', JSON.stringify(favorites));
      
      // Sync with Notes system
      const notesStored = await AsyncStorage.getItem('notes');
      let notes = notesStored ? JSON.parse(notesStored) : [];
      
      if (isFavorite) {
        notes = notes.filter((n: any) => !(n.category === 'devotionals' && n.id === devotional.id));
      } else {
        notes.push({
          id: devotional.id,
          title: devotional.title,
          content: `${devotional.content}\n\nVersículo: "${verse.text}" - ${verse.reference}`,
          category: 'devotionals',
          reference: verse.reference,
          createdAt: new Date().toISOString(),
        });
      }
      
      await AsyncStorage.setItem('notes', JSON.stringify(notes));
      setIsFavorite(!isFavorite);
      
      Alert.alert(
        isFavorite ? 'Removido' : 'Salvo!',
        isFavorite ? 'Devocional removido dos favoritos.' : 'Devocional salvo em Anotações > Devocionais'
      );
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  };

  const shareDevotional = async () => {
    try {
      await Share.share({
        message: `📖 ${devotional.title}\n\n"${verse.text}"\n${verse.reference}\n\n${devotional.content.substring(0, 200)}...\n\n🕊️ Verso Diário`,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: themeColors.card, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={themeColors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: themeColors.text }]}>
          Devocional do Dia
        </Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={toggleFavorite} style={styles.headerBtn}>
            <Ionicons 
              name={isFavorite ? 'heart' : 'heart-outline'} 
              size={24} 
              color={isFavorite ? '#EF4444' : themeColors.textSecondary} 
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={shareDevotional} style={styles.headerBtn}>
            <Ionicons name="share-outline" size={24} color={themeColors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.scrollView}>
        {/* Verse */}
        <View style={[styles.verseCard, { backgroundColor: themeColors.card, borderLeftColor: themeColors.primary }]}>
          <Text style={[styles.verseText, { color: themeColors.textSecondary }]}>
            "{verse.text}"
          </Text>
          <Text style={[styles.verseReference, { color: themeColors.textSecondary }]}>
            {verse.reference}
          </Text>
        </View>

        {/* Content */}
        <View style={[styles.contentCard, { backgroundColor: themeColors.card }]}>
          <Text style={[styles.title, { color: themeColors.text }]}>
            📖 {devotional.title}
          </Text>
          <Text style={[styles.content, { color: themeColors.textSecondary }]}>
            {devotional.content}
          </Text>
        </View>

        {/* Questions */}
        <View style={[styles.questionsCard, { backgroundColor: themeColors.card }]}>
          <Text style={[styles.sectionTitle, { color: themeColors.text }]}>
            Perguntas para Reflexão
          </Text>
          {devotional.questions.map((question, index) => (
            <View key={index} style={styles.questionItem}>
              <Text style={[styles.questionNumber, { backgroundColor: themeColors.primary }]}>{index + 1}</Text>
              <Text style={[styles.questionText, { color: themeColors.textSecondary }]}>
                {question}
              </Text>
            </View>
          ))}
        </View>

        {/* Prayer */}
        <View style={[styles.prayerCard, { backgroundColor: themeColors.primary + '15' }]}>
          <Text style={[styles.sectionTitle, { color: themeColors.text }]}>
            Oração
          </Text>
          <Text style={[styles.prayerText, { color: themeColors.textSecondary }]}>
            {devotional.prayer}
          </Text>
        </View>

        {/* Favorite Button */}
        <TouchableOpacity
          style={[styles.favoriteButton, { backgroundColor: isFavorite ? '#EF4444' : themeColors.primary }]}
          onPress={toggleFavorite}
        >
          <Ionicons name={isFavorite ? 'heart' : 'heart-outline'} size={20} color="#FFFFFF" />
          <Text style={styles.favoriteButtonText}>
            {isFavorite ? 'Remover dos Favoritos' : 'Salvar nos Favoritos'}
          </Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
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
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 4,
  },
  headerBtn: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  verseCard: {
    margin: 16,
    padding: 20,
    borderRadius: 12,
    borderLeftWidth: 4,
  },
  verseText: {
    fontSize: 16,
    lineHeight: 24,
    fontStyle: 'italic',
    marginBottom: 8,
  },
  verseReference: {
    fontSize: 14,
  },
  contentCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  content: {
    fontSize: 16,
    lineHeight: 24,
  },
  questionsCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  questionItem: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 12,
  },
  questionNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: 'bold',
    fontSize: 12,
  },
  questionText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  prayerCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 12,
  },
  prayerText: {
    fontSize: 15,
    lineHeight: 22,
    fontStyle: 'italic',
  },
  favoriteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  favoriteButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
