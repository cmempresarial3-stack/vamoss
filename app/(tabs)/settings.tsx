import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch, Image, StyleSheet, TextInput, Alert, Linking, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useUser } from '../../contexts/UserContext';
import { useTheme, ThemeName } from '../../contexts/ThemeContext';
import { useNotifications } from '../../contexts/NotificationContext';

const THEMES = [
  { id: 'default' as ThemeName, name: 'Padrão', color: '#3B82F6', icon: 'sunny' },
  { id: 'dark' as ThemeName, name: 'Escuro', color: '#1F2937', icon: 'moon' },
  { id: 'pink' as ThemeName, name: 'Rosa', color: '#EC4899', icon: 'flower' },
  { id: 'yellow' as ThemeName, name: 'Amarelo', color: '#F59E0B', icon: 'sunny' },
];

export default function Settings() {
  const router = useRouter();
  const { userName, memberSince, profileImage, setProfileImage } = useUser();
  const { isDark, toggleTheme, isAutoTheme, setAutoTheme, themeName, setThemeName, themeColors } = useTheme();
  const { isNotificationsEnabled, setNotificationsEnabled } = useNotifications();
  
  const [feedback, setFeedback] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      await setProfileImage(result.assets[0].uri);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleDateString('pt-BR', { month: 'long' });
    const year = date.getFullYear();
    return `${day} de ${month} de ${year}`;
  };

  const openSocialMedia = async (platform: string) => {
    let url = '';
    switch (platform) {
      case 'instagram':
        url = 'https://instagram.com/versodiario';
        break;
      case 'youtube':
        url = 'https://youtube.com/@versodiario';
        break;
      case 'tiktok':
        url = 'https://tiktok.com/@versodiario';
        break;
    }
    if (url) {
      await Linking.openURL(url);
    }
  };

  const sendFeedback = async () => {
    if (!feedback.trim()) {
      Alert.alert('Atenção', 'Por favor, escreva seu feedback antes de enviar.');
      return;
    }
    
    setSendingFeedback(true);
    
    try {
      const subject = encodeURIComponent('Feedback - Verso Diário App');
      const body = encodeURIComponent(`Feedback do usuário ${userName}:\n\n${feedback}`);
      const mailtoUrl = `mailto:cmempresarial3@gmail.com?subject=${subject}&body=${body}`;
      
      await Linking.openURL(mailtoUrl);
      
      setFeedback('');
      Alert.alert('Obrigado!', 'Seu feedback é muito importante para nós.');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível enviar o feedback. Tente novamente.');
    } finally {
      setSendingFeedback(false);
    }
  };

  const getCurrentTheme = () => {
    return THEMES.find(t => t.id === themeName) || THEMES[0];
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <View style={[styles.topBar, { backgroundColor: themeColors.card, borderBottomColor: themeColors.border }]}>
        <Text style={[styles.topBarText, { color: themeColors.headerText }]}>🕊️ Verso Diário</Text>
      </View>

      <ScrollView style={styles.scrollView}>
        <View style={[styles.profileSection, { backgroundColor: themeColors.card }]}>
          <View style={styles.profileRow}>
            <TouchableOpacity onPress={pickImage} style={styles.profileImageContainer}>
              {profileImage ? (
                <Image source={{ uri: profileImage }} style={styles.profileImage} />
              ) : (
                <View style={[styles.profileImagePlaceholder, { backgroundColor: themeColors.primary + '20' }]}>
                  <Ionicons name="person" size={32} color={themeColors.primary} />
                </View>
              )}
            </TouchableOpacity>
            <View style={styles.profileInfo}>
              <View style={styles.profileNameRow}>
                <Text style={[styles.userName, { color: themeColors.text }]}>
                  {userName}
                </Text>
                <TouchableOpacity onPress={pickImage} style={styles.editPhotoBtn}>
                  <Ionicons name="camera" size={18} color={themeColors.primary} />
                </TouchableOpacity>
              </View>
              <Text style={[styles.memberSince, { color: themeColors.textSecondary }]}>
                Membro desde {formatDate(memberSince)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: themeColors.textSecondary }]}>
            Aparência
          </Text>
          
          <TouchableOpacity 
            style={[styles.themeSelector, { backgroundColor: themeColors.card }]}
            onPress={() => setShowThemeModal(true)}
          >
            <View style={styles.themeSelectorLeft}>
              <View style={[styles.themeIconSmall, { backgroundColor: getCurrentTheme().color }]}>
                <Ionicons name={getCurrentTheme().icon as any} size={18} color="#FFFFFF" />
              </View>
              <Text style={[styles.themeSelectorLabel, { color: themeColors.text }]}>
                Temas
              </Text>
            </View>
            <View style={styles.themeSelectorRight}>
              <Text style={[styles.themeSelectorValue, { color: themeColors.textSecondary }]}>
                {getCurrentTheme().name}
              </Text>
              <Ionicons name="chevron-forward" size={20} color={themeColors.textSecondary} />
            </View>
          </TouchableOpacity>

          <View style={[styles.settingItem, { backgroundColor: themeColors.card }]}>
            <Ionicons name="time" size={24} color={themeColors.primary} />
            <Text style={[styles.settingText, { color: themeColors.text }]}>
              Tema Automático
            </Text>
            <Switch
              value={isAutoTheme}
              onValueChange={setAutoTheme}
              trackColor={{ false: '#D1D5DB', true: themeColors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: themeColors.textSecondary }]}>
            Alarmes e Lembretes
          </Text>

          <View style={[styles.settingItem, { backgroundColor: themeColors.card }]}>
            <Ionicons name="notifications" size={24} color={themeColors.primary} />
            <Text style={[styles.settingText, { color: themeColors.text }]}>
              Notificações
            </Text>
            <Switch
              value={isNotificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: '#D1D5DB', true: themeColors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <TouchableOpacity 
            style={[styles.settingItem, { backgroundColor: themeColors.card }]}
            onPress={() => router.push('/alarms')}
          >
            <Ionicons name="alarm" size={24} color={themeColors.primary} />
            <Text style={[styles.settingText, { color: themeColors.text }]}>
              Gerenciar Alarmes
            </Text>
            <Ionicons name="chevron-forward" size={20} color={themeColors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: themeColors.textSecondary }]}>
            Enviar Feedback
          </Text>
          
          <View style={[styles.feedbackCard, { backgroundColor: themeColors.card }]}>
            <Text style={[styles.feedbackLabel, { color: themeColors.text }]}>
              Sua opinião é muito importante para nós
            </Text>
            <TextInput
              style={[styles.feedbackInput, { 
                backgroundColor: themeColors.background, 
                color: themeColors.text,
                borderColor: themeColors.border 
              }]}
              placeholder="Escreva seu feedback aqui..."
              placeholderTextColor={themeColors.textSecondary}
              value={feedback}
              onChangeText={setFeedback}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
            <TouchableOpacity 
              style={[styles.feedbackButton, { backgroundColor: themeColors.primary }]}
              onPress={sendFeedback}
              disabled={sendingFeedback}
            >
              <Ionicons name="send" size={18} color="#FFFFFF" />
              <Text style={styles.feedbackButtonText}>
                {sendingFeedback ? 'Enviando...' : 'Enviar Feedback'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: themeColors.textSecondary }]}>
            Redes Sociais
          </Text>

          <TouchableOpacity 
            style={[styles.settingItem, { backgroundColor: themeColors.card }]}
            onPress={() => openSocialMedia('instagram')}
          >
            <Ionicons name="logo-instagram" size={24} color="#E1306C" />
            <Text style={[styles.settingText, { color: themeColors.text }]}>
              Instagram
            </Text>
            <Ionicons name="open-outline" size={20} color={themeColors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.settingItem, { backgroundColor: themeColors.card }]}
            onPress={() => openSocialMedia('youtube')}
          >
            <Ionicons name="logo-youtube" size={24} color="#FF0000" />
            <Text style={[styles.settingText, { color: themeColors.text }]}>
              YouTube
            </Text>
            <Ionicons name="open-outline" size={20} color={themeColors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.settingItem, { backgroundColor: themeColors.card }]}
            onPress={() => openSocialMedia('tiktok')}
          >
            <Ionicons name="logo-tiktok" size={24} color={isDark ? '#FFFFFF' : '#000000'} />
            <Text style={[styles.settingText, { color: themeColors.text }]}>
              TikTok
            </Text>
            <Ionicons name="open-outline" size={20} color={themeColors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={[styles.messageBox, { backgroundColor: themeColors.card, borderLeftColor: themeColors.primary }]}>
          <Text style={[styles.messageText, { color: themeColors.textSecondary }]}>
            "Que Deus continue abençoando sua jornada espiritual. Você não caminha sozinho!"
          </Text>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: themeColors.textSecondary }]}>
            Verso Diário v1.0.0
          </Text>
        </View>
      </ScrollView>

      <Modal visible={showThemeModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: themeColors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: themeColors.text }]}>
                Selecionar Tema
              </Text>
              <TouchableOpacity onPress={() => setShowThemeModal(false)}>
                <Ionicons name="close" size={24} color={themeColors.text} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalSubtitle, { color: themeColors.textSecondary }]}>
              Escolha o tema que mais combina com você
            </Text>
            
            <View style={styles.themesList}>
              {THEMES.map(theme => (
                <TouchableOpacity
                  key={theme.id}
                  style={[
                    styles.themeOption,
                    { backgroundColor: themeColors.background },
                    themeName === theme.id && { borderColor: theme.color, borderWidth: 2 }
                  ]}
                  onPress={() => {
                    setThemeName(theme.id);
                    setShowThemeModal(false);
                  }}
                >
                  <View style={[styles.themeIcon, { backgroundColor: theme.color }]}>
                    <Ionicons name={theme.icon as any} size={24} color="#FFFFFF" />
                  </View>
                  <View style={styles.themeOptionInfo}>
                    <Text style={[styles.themeOptionName, { color: themeColors.text }]}>
                      {theme.name}
                    </Text>
                    <Text style={[styles.themeOptionDesc, { color: themeColors.textSecondary }]}>
                      {theme.id === 'default' ? 'Tema claro e vibrante' :
                       theme.id === 'dark' ? 'Tema escuro para uso noturno' :
                       theme.id === 'pink' ? 'Tema rosa delicado' :
                       'Tema amarelo acolhedor'}
                    </Text>
                  </View>
                  {themeName === theme.id && (
                    <Ionicons name="checkmark-circle" size={24} color={theme.color} />
                  )}
                </TouchableOpacity>
              ))}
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
  scrollView: {
    flex: 1,
  },
  profileSection: {
    padding: 20,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    borderRadius: 12,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileImageContainer: {
    marginRight: 16,
  },
  profileImage: {
    width: 70,
    height: 70,
    borderRadius: 35,
  },
  profileImagePlaceholder: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInfo: {
    flex: 1,
  },
  profileNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    flex: 1,
  },
  editPhotoBtn: {
    padding: 6,
  },
  memberSince: {
    fontSize: 13,
  },
  section: {
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 16,
    marginBottom: 8,
  },
  themeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
  },
  themeSelectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  themeIconSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  themeSelectorLabel: {
    fontSize: 16,
  },
  themeSelectorRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  themeSelectorValue: {
    fontSize: 14,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    gap: 12,
  },
  settingText: {
    flex: 1,
    fontSize: 16,
  },
  feedbackCard: {
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
  },
  feedbackLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  feedbackInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    minHeight: 70,
    marginBottom: 12,
  },
  feedbackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
    gap: 8,
  },
  feedbackButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  messageBox: {
    margin: 16,
    padding: 20,
    borderRadius: 12,
    borderLeftWidth: 4,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    padding: 20,
  },
  footerText: {
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalSubtitle: {
    fontSize: 14,
    marginBottom: 20,
  },
  themesList: {
    gap: 12,
  },
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    gap: 16,
  },
  themeIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  themeOptionInfo: {
    flex: 1,
  },
  themeOptionName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  themeOptionDesc: {
    fontSize: 13,
  },
});
