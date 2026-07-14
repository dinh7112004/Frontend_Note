import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, ActivityIndicator, StatusBar, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useLanguage } from '../../context/LanguageContext';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export const CURRENCIES = [
  { id: 'VND', labelVi: 'Đồng Việt Nam', labelEn: 'Vietnamese Dong', symbol: 'đ' },
  { id: 'USD', labelVi: 'Đô la Mỹ', labelEn: 'US Dollar', symbol: '$' },
  { id: 'EUR', labelVi: 'Euro', labelEn: 'Euro', symbol: '€' },
  { id: 'JPY', labelVi: 'Yên Nhật', labelEn: 'Japanese Yen', symbol: '¥' },
  { id: 'CNY', labelVi: 'Nhân dân tệ', labelEn: 'Chinese Yuan', symbol: '¥' },
  { id: 'KRW', labelVi: 'Won Hàn Quốc', labelEn: 'South Korean Won', symbol: '₩' },
  { id: 'INR', labelVi: 'Rupee Ấn Độ', labelEn: 'Indian Rupee', symbol: '₹' },
  { id: 'RUB', labelVi: 'Rúp Nga', labelEn: 'Russian Ruble', symbol: '₽' },
  { id: 'GBP', labelVi: 'Bảng Anh', labelEn: 'British Pound', symbol: '£' },
  { id: 'AUD', labelVi: 'Đô la Úc', labelEn: 'Australian Dollar', symbol: 'A$' },
  { id: 'CAD', labelVi: 'Đô la Canada', labelEn: 'Canadian Dollar', symbol: 'C$' },
  { id: 'MXN', labelVi: 'Peso Mexico', labelEn: 'Mexican Peso', symbol: '$' },
  { id: 'BRL', labelVi: 'Real Brazil', labelEn: 'Brazilian Real', symbol: 'R$' },
];

export const getCurrencySymbol = (curr: string) => {
  const found = CURRENCIES.find(c => c.id === curr || c.symbol === curr);
  return found ? found.symbol : curr;
};

export const getCurrencyLabel = (curr: string, isEn: boolean) => {
  const found = CURRENCIES.find(c => c.id === curr || c.symbol === curr);
  if (!found) return curr;
  return isEn ? found.labelEn : found.labelVi;
};

export default function CurrencySettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { language, currency, t, changeCurrency, loading } = useLanguage();
  const [saving, setSaving] = useState(false);

  const isEn = language === 'English';

  // Xử lý khi chọn tiền tệ mới
  const handleSelectCurrency = async (currId: string) => {
    if (saving) return;
    try {
      setSaving(true);
      await changeCurrency(currId);
      Alert.alert(t('success'), `${t('saveSuccess')}`);
      router.back();
    } catch (error) {
      Alert.alert(t('error'), t('updateCurrencyConfigError'));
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
        <Text style={styles.headerTitle}>{t('currency')}</Text>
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
          <View style={styles.currencyCard}>
            {CURRENCIES.map((curr, index) => {
              // So sánh ID để xác định xem có đang chọn hay không
              const isSelected = currency === curr.id || (currency === 'đ' && curr.id === 'VND') || (currency === curr.symbol && curr.id === 'VND' && curr.symbol === 'đ');
              const label = isEn ? curr.labelEn : curr.labelVi;

              return (
                <View key={curr.id}>
                  <TouchableOpacity
                    style={styles.currencyItem}
                    activeOpacity={0.8}
                    onPress={() => handleSelectCurrency(curr.id)}
                    disabled={saving}
                  >
                    <Text style={[
                      styles.currencyText,
                      isSelected && styles.currencyTextSelected
                    ]}>
                      {label} — {curr.symbol}
                    </Text>
                    {isSelected && (
                      <Ionicons name="checkmark" size={20} color="#4f46e5" />
                    )}
                  </TouchableOpacity>
                  {index < CURRENCIES.length - 1 && (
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
    padding: 16,
  },
  currencyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  currencyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  currencyText: {
    fontSize: 15,
    color: '#334155',
    fontFamily: 'Quicksand-Medium',
  },
  currencyTextSelected: {
    color: '#4f46e5',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
  },

  // LOADING
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 14,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
  },

  // SAVING OVERLAY
  savingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  savingText: {
    color: '#ffffff',
    fontSize: 14,
    fontFamily: 'Quicksand-Medium',
  },
});
