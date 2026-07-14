import React, { useState } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, Alert, StatusBar, Dimensions, Modal, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useBooks } from '../../context/BookContext';
import { useLanguage } from '../../context/LanguageContext';
import { getCurrencySymbol } from './currency';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import api from '../../services/api';

const { width } = Dimensions.get('window');

export default function BasicSettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { books, deleteBook, emptyTrash, refreshBooks, setIsPremium, setPremiumPlan, setIsTrialExpired } = useBooks();
  const { language, currency, dateFormat, t } = useLanguage();

  // State quản lý việc hiển thị Modal xác nhận xóa tất cả dữ liệu
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleLanguageChange = () => {
    // Điều hướng sang màn hình Thiết lập ngôn ngữ
    router.push('/settings/language');
  };

  const handleCurrencyChange = () => {
    // Điều hướng sang màn hình Thay đổi tiền tệ
    router.push('/settings/currency');
  };

  const handleDateFormatChange = () => {
    // Điều hướng sang màn hình Định dạng ngày tháng
    router.push('/settings/date-format');
  };

  // Thực hiện xóa sạch toàn bộ dữ liệu ứng dụng
  const executeClearData = async () => {
    try {
      setDeleting(true);
      await Promise.all(books.map(book => deleteBook(book.id)));
      await emptyTrash();
      await api.delete('/api/settings').catch(() => undefined);

      const localKeys = [
        'user_token',
        'app_sync_enabled',
        'app_user_is_premium',
        'app_user_premium_plan',
        'app_passcode_key',
        'app_guest_id',
        'app_hide_amount',
        'app_first_launch_date',
      ];
      await Promise.all(localKeys.map((key) => SecureStore.deleteItemAsync(key)));

      setIsPremium(false);
      setPremiumPlan(null);
      setIsTrialExpired(false);
      await refreshBooks();
      setDeleteModalVisible(false);
      Alert.alert(t('success'), t('clearDataSuccess'));
      router.back();
    } catch (error) {
      Alert.alert(t('error'), t('clearDataError'));
    } finally {
      setDeleting(false);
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
        >
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('basicSettingsTitle')}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Card 1: Thay đổi ngôn ngữ */}
        <TouchableOpacity 
          style={styles.cardItem} 
          activeOpacity={0.8}
          onPress={handleLanguageChange}
        >
          <View style={styles.cardLeft}>
            <Image 
              source={require('../../assets/images/icon/Component 82 – 5.png')} 
              style={styles.cardIcon} 
              resizeMode="contain" 
            />
            <Text style={styles.cardText}>{t('language')}</Text>
          </View>
          <View style={styles.cardRight}>
            <Text style={styles.cardValueText}>{language}</Text>
            <Ionicons name="chevron-forward" size={16} color="#cbd5e1" />
          </View>
        </TouchableOpacity>

        {/* Card 2: Thay đổi tiền tệ */}
        <TouchableOpacity 
          style={styles.cardItem} 
          activeOpacity={0.8}
          onPress={handleCurrencyChange}
        >
          <View style={styles.cardLeft}>
            <Image 
              source={require('../../assets/images/icon/Component 70 – 2.png')} 
              style={styles.cardIcon} 
              resizeMode="contain" 
            />
            <Text style={styles.cardText}>{t('currency')}</Text>
          </View>
          <View style={styles.cardRight}>
            <Text style={styles.cardValueText}>{getCurrencySymbol(currency)}</Text>
            <Ionicons name="chevron-forward" size={16} color="#cbd5e1" />
          </View>
        </TouchableOpacity>

        {/* Card 3: Định dạng ngày tháng */}
        <TouchableOpacity 
          style={styles.cardItem} 
          activeOpacity={0.8}
          onPress={handleDateFormatChange}
        >
          <View style={styles.cardLeft}>
            <Image 
              source={require('../../assets/images/icon/Component 50 – 9.png')} 
              style={styles.cardIcon} 
              resizeMode="contain" 
            />
            <Text style={styles.cardText}>{t('dateFormat')}</Text>
          </View>
          <View style={styles.cardRight}>
            <Text style={styles.cardValueText}>{dateFormat}</Text>
            <Ionicons name="chevron-forward" size={16} color="#cbd5e1" />
          </View>
        </TouchableOpacity>

        {/* Nút Xóa tất cả dữ liệu */}
        <TouchableOpacity 
          style={styles.deleteCard} 
          activeOpacity={0.8}
          onPress={() => setDeleteModalVisible(true)}
        >
          <Image 
            source={require('../../assets/images/icon/Component 62 – 14.png')} 
            style={styles.deleteIcon} 
            resizeMode="contain" 
          />
          <Text style={styles.deleteText}>{t('clearData')}</Text>
        </TouchableOpacity>

        {/* Chữ ghi chú nhỏ ở dưới */}
        <Text style={styles.warningDescription}>
          {t('clearDataDesc')}
        </Text>
      </ScrollView>

      {/* CUSTOM BOTTOM MODAL SHEET: Xóa tất cả dữ liệu */}
      <Modal
        visible={deleteModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          if (!deleting) setDeleteModalVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity 
            style={styles.modalBackgroundPressable} 
            activeOpacity={1}
            onPress={() => {
              if (!deleting) setDeleteModalVisible(false);
            }}
          />
          
          <View style={[styles.bottomModalContent, { paddingBottom: insets.bottom + 24 }]}>
            {/* Tiêu đề đỏ nổi bật */}
            <Text style={styles.modalTitle}>{t('clearDataConfirmTitle')}</Text>
            
            {/* Nội dung mô tả cảnh báo */}
            <Text style={styles.modalDescription}>
              {t('clearDataConfirmDesc')}
            </Text>

            {/* 2 Nút Hủy và Xóa ngang hàng */}
            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={styles.cancelBtn}
                activeOpacity={0.8}
                onPress={() => setDeleteModalVisible(false)}
                disabled={deleting}
              >
                <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmDeleteBtn}
                activeOpacity={0.8}
                onPress={executeClearData}
                disabled={deleting}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.confirmDeleteBtnText}>{t('delete')}</Text>
                )}
              </TouchableOpacity>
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

  // SCROLL SCENE
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },

  // CARD MENU ITEM (Riêng biệt từng khối)
  cardItem: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardIcon: {
    width: 22,
    height: 22,
    marginRight: 12,
  },
  cardText: {
    fontSize: 14,
    color: '#1e293b',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
  cardRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardValueText: {
    fontSize: 14,
    color: '#94a3b8',
    fontFamily: 'Quicksand-Medium',
  },

  // DELETE DATA CARD
  deleteCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#fca5a5',
    paddingHorizontal: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  deleteIcon: {
    width: 22,
    height: 22,
    marginRight: 12,
  },
  deleteText: {
    fontSize: 14,
    color: '#ef4444',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
  warningDescription: {
    fontSize: 11,
    color: '#94a3b8',
    fontFamily: 'Quicksand-Medium',
    lineHeight: 18,
    paddingHorizontal: 8,
    marginTop: 4,
  },

  // MODAL OVERLAY & BOTTOM SHEET STYLES
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'flex-end',
  },
  modalBackgroundPressable: {
    flex: 1,
  },
  bottomModalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#ef4444',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalDescription: {
    fontSize: 14,
    color: '#1e293b',
    fontFamily: 'Quicksand-Medium',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  modalButtonRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#4f46e5',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  cancelBtnText: {
    color: '#4f46e5',
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  confirmDeleteBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmDeleteBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
});
