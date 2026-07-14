import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, ActivityIndicator, StatusBar, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useLanguage, LanguageType } from '../../context/LanguageContext';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const LANGUAGES = [
  'English',
  'Tiếng Nhật',
  'Tiếng Trung',
  'Tiếng Hàn',
  'Tiếng Ấn Độ',
  'Tiếng Nga',
  'Tiếng Tây Ban Nha',
  'Tiếng Đức',
  'Tiếng Pháp',
  'Tiếng Bồ Đào Nha',
  'Tiếng Việt',
];

export default function LanguageSettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { language, t, changeLanguage, loading } = useLanguage();
  const [saving, setSaving] = useState(false);

  // Xử lý khi click chọn ngôn ngữ mới
  const handleSelectLanguage = async (lang: string) => {
    if (saving) return;
    try {
      setSaving(true);
      await changeLanguage(lang as any);
      Alert.alert(t('success'), `${t('saveSuccess')} (${lang})`);
      router.back(); // Quay lại trang trước sau khi đổi thành công
    } catch (error) {
      Alert.alert(t('error'), t('updateLanguageConfigError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity 
          style={styles.backButton} 
          activeOpacity={0.8}
          onPress={() => router.back()}
          disabled={saving}
        >
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('languageTitle')}</Text>
        <View style={{ width: 36 }} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4f46e5" />
          <Text style={styles.loadingText}>{t('loading')}</Text>
        </View>
      ) : (
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.languageCard}>
            {LANGUAGES.map((lang, index) => {
              const isSelected = language === lang;
              return (
                <View key={lang}>
                  <TouchableOpacity
                    style={styles.languageItem}
                    activeOpacity={0.8}
                    onPress={() => handleSelectLanguage(lang)}
                    disabled={saving}
                  >
                    <Text style={[
                      styles.languageText,
                      isSelected && styles.languageTextSelected
                    ]}>
                      {lang}
                    </Text>
                    {isSelected && (
                      <Ionicons name="checkmark" size={20} color="#4f46e5" />
                    )}
                  </TouchableOpacity>
                  {index < LANGUAGES.length - 1 && (
                    <View style={styles.divider} />
                  )}
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}

      {saving && (
        <View style={styles.savingOverlay}>
          <ActivityIndicator size="small" color="#ffffff" style={{ marginBottom: 10 }} />
          <Text style={styles.savingText}>{t('savingSettings')}</Text>
        </View>
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  
  // HEADER
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    backgroundColor: '#ffffff',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },

  // SCROLL CONTENT
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },

  // LANGUAGE CARD BLOCK
  languageCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 2,
  },
  languageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  languageText: {
    fontSize: 15,
    color: '#1e293b',
    fontFamily: 'Quicksand-Medium',
  },
  languageTextSelected: {
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
    color: '#4f46e5',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
  },

  // LOADING & OVERLAYS
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
    marginTop: 12,
  },
  savingOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  savingText: {
    color: '#ffffff',
    fontSize: 14,
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
});
