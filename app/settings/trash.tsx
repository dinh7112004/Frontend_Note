import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, Alert, StatusBar, Dimensions, Modal, ActivityIndicator, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useBooks, Book } from '../../context/BookContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatDateByPattern } from './date-format';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../services/api';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 44) / 2; // Grid 2 cột trừ đi padding và gap

const CATEGORIES_MAP: Record<string, { image: any; color: string; bg: string }> = {
  wedding: { image: require('../../assets/images/image/Mung cuoi.png'), color: '#f43f5e', bg: '#ffe4e6' },
  funeral: { image: require('../../assets/images/image/Phung vieng.png'), color: '#64748b', bg: '#f1f5f9' },
  visit_sick: { image: require('../../assets/images/image/Tham om.png'), color: '#10b981', bg: '#d1fae5' },
  sickness: { image: require('../../assets/images/image/Tham om.png'), color: '#10b981', bg: '#d1fae5' },
  holiday: { image: require('../../assets/images/image/Le tet.png'), color: '#ef4444', bg: '#fee2e2' },
  gift: { image: require('../../assets/images/image/Qua bieu.png'), color: '#06b6d4', bg: '#ecfeff' },
  housewarming: { image: require('../../assets/images/image/Tan gia.png'), color: '#d97706', bg: '#fef3c7' },
  charity: { image: require('../../assets/images/image/Tu thien.png'), color: '#3b82f6', bg: '#dbeafe' },
  loan: { image: require('../../assets/images/image/Vay no.png'), color: '#8b5cf6', bg: '#ede9fe' },
  other: { image: require('../../assets/images/image/Khac.png'), color: '#f59e0b', bg: '#fef3c7' },
};

export default function TrashScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { restoreBook, deleteBookPermanent, emptyTrash, refreshBooks } = useBooks();
  const { t, dateFormat } = useLanguage();

  const [trashBooks, setTrashBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);

  // States của Bottom Sheet xác nhận xóa vĩnh viễn
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchTrash = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/books/trash');
      // Format data sang client Book structure
      const formatted = response.data.map((b: any) => ({
        id: b.id.toString(),
        type: b.type,
        categoryId: b.categoryId,
        name: b.name,
        date: b.date,
        location: b.location || '',
        notes: b.notes || '',
        pinned: !!b.pinned,
        people: b.people || [],
      }));
      setTrashBooks(formatted);
    } catch (error) {
      console.error('Lỗi khi tải thùng rác:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrash();
  }, []);

  const handleSelectBook = (bookId: string) => {
    if (selectedBookId === bookId) {
      setSelectedBookId(null);
    } else {
      setSelectedBookId(bookId);
    }
  };

  const handleRestore = async () => {
    if (!selectedBookId) return;
    try {
      await restoreBook(selectedBookId);
      Alert.alert(t('success'), t('trashRestoreSuccess'));
      setSelectedBookId(null);
      fetchTrash();
      refreshBooks();
    } catch (e) {
      Alert.alert(t('error'), t('trashRestoreError'));
    }
  };

  const handleExecuteDeletePermanent = async () => {
    if (!selectedBookId) return;
    try {
      setDeleting(true);
      await deleteBookPermanent(selectedBookId);
      setConfirmModalVisible(false);
      setSelectedBookId(null);
      Alert.alert(t('success'), t('trashDeletePermanentSuccess'));
      fetchTrash();
      refreshBooks();
    } catch (e) {
      Alert.alert(t('error'), t('trashDeletePermanentError'));
    } finally {
      setDeleting(false);
    }
  };

  const handleEmptyTrash = () => {
    if (trashBooks.length === 0) return;
    Alert.alert(
      t('trashEmptyConfirmTitle'),
      t('trashEmptyConfirmDesc'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('trashDeleteAll'),
          style: 'destructive',
          onPress: async () => {
            try {
              await emptyTrash();
              setSelectedBookId(null);
              Alert.alert(t('success'), t('trashEmptySuccess'));
              fetchTrash();
              refreshBooks();
            } catch (e) {
              Alert.alert(t('error'), t('trashEmptyError'));
            }
          },
        },
      ]
    );
  };

  const selectedBook = trashBooks.find(b => b.id === selectedBookId);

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
        <Text style={styles.headerTitle}>{t('trash')}</Text>
        <TouchableOpacity 
          activeOpacity={0.7} 
          onPress={handleEmptyTrash}
          disabled={trashBooks.length === 0}
        >
          <Text style={[
            styles.emptyTrashText, 
            trashBooks.length === 0 && { color: '#cbd5e1' }
          ]}>
            {t('trashEmptyAction')}
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4f46e5" />
        </View>
      ) : trashBooks.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Image 
            source={require('../../assets/images/image/empty - Home.png')} 
            style={styles.emptyImage}
            resizeMode="contain"
          />
          <Text style={styles.emptyTitle}>{t('trashEmptyTitle')}</Text>
          <Text style={styles.emptySubtitle}>{t('trashEmptySubtitle')}</Text>
        </View>
      ) : (
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.gridContainer}>
            {trashBooks.map((item) => {
              const cat = CATEGORIES_MAP[item.categoryId] || CATEGORIES_MAP.other;
              const isSelected = selectedBookId === item.id;

              return (
                <TouchableOpacity 
                  key={item.id}
                  style={[styles.bookCoverCard, { backgroundColor: cat.bg }]} 
                  activeOpacity={0.9}
                  onPress={() => handleSelectBook(item.id)}
                >
                  {/* Gáy sổ màu đậm ở lề trái */}
                  <View style={[styles.bookSpine, { backgroundColor: cat.color }]} />

                  {/* Icon Check tròn màu xanh ở góc phải trên nếu được chọn */}
                  {isSelected && (
                    <View style={styles.checkBadge}>
                      <Ionicons name="checkmark-circle" size={22} color="#4f46e5" />
                    </View>
                  )}

                  {/* Hình tròn chứa icon category ở giữa */}
                  <View style={styles.bookCircle}>
                    <Image source={cat.image} style={styles.bookImg} resizeMode="contain" />
                  </View>

                  {/* Tên cuốn sổ */}
                  <Text style={styles.bookNameText} numberOfLines={2}>
                    {item.name}
                  </Text>

                  {/* Tag ngày tháng ở dưới cùng */}
                  <View style={styles.dateTag}>
                    <Text style={styles.dateText}>{formatDateByPattern(item.date, dateFormat)}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      )}

      {/* FOOTER ACTIONS (Khôi phục / Xóa vĩnh viễn) */}
      {selectedBookId !== null && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          <TouchableOpacity 
            style={styles.restoreBtn} 
            activeOpacity={0.8}
            onPress={handleRestore}
          >
            <Text style={styles.restoreBtnText}>{t('restore')}</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.deletePermanentBtn} 
            activeOpacity={0.8}
            onPress={() => setConfirmModalVisible(true)}
          >
            <Text style={styles.deletePermanentBtnText}>{t('deleteForever')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* BOTTOM SHEET XÁC NHẬN XÓA VĨNH VIỄN */}
      {confirmModalVisible && selectedBook && (
        <Modal
          visible={confirmModalVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setConfirmModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <Pressable style={styles.dismissPressable} onPress={() => setConfirmModalVisible(false)} />
            <View style={styles.bottomSheet}>
              {/* Tiêu đề đỏ */}
              <Text style={styles.sheetTitle}>{t('deleteForeverConfirmTitle')}</Text>
              
              {/* Nội dung */}
              <Text style={styles.sheetDesc}>
                {t('deleteForeverConfirmDesc').replace('{name}', selectedBook.name)}
              </Text>

              {/* 2 nút hành động ngang nhau */}
              <View style={styles.sheetBtnRow}>
                <TouchableOpacity 
                  style={styles.sheetCancelBtn} 
                  activeOpacity={0.8}
                  onPress={() => setConfirmModalVisible(false)}
                  disabled={deleting}
                >
                  <Text style={styles.sheetCancelBtnText}>{t('cancel')}</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.sheetDeleteBtn} 
                  activeOpacity={0.8}
                  onPress={handleExecuteDeletePermanent}
                  disabled={deleting}
                >
                  {deleting ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.sheetDeleteBtnText}>{t('delete')}</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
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
  emptyTrashText: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#4f46e5',
  },

  // SCROLL CONTENT
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },

  // GRID CONTAINER
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  // BOOK COVER CARD
  bookCoverCard: {
    width: CARD_WIDTH,
    height: CARD_WIDTH * 1.35,
    borderRadius: 18,
    padding: 14,
    position: 'relative',
    justifyContent: 'space-between',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  bookSpine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 8,
  },
  checkBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#ffffff',
    borderRadius: 11,
    zIndex: 10,
  },
  bookCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginTop: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  bookImg: {
    width: 48,
    height: 48,
  },
  bookNameText: {
    fontSize: 13,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 4,
    flex: 1,
  },
  dateTag: {
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 10,
    alignSelf: 'center',
  },
  dateText: {
    fontSize: 9,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#64748b',
  },

  // EMPTY CONTAINER
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    backgroundColor: '#ffffff',
  },
  emptyImage: {
    width: 140,
    height: 140,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
    textAlign: 'center',
    lineHeight: 20,
  },

  // LOADING
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // FOOTER ACTIONS
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  restoreBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#4f46e5',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  restoreBtnText: {
    color: '#4f46e5',
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  deletePermanentBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  deletePermanentBtnText: {
    color: '#ef4444',
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },

  // BOTTOM SHEET & MODAL OVERLAY
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.3)',
    justifyContent: 'flex-end',
  },
  dismissPressable: {
    flex: 1,
  },
  bottomSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 10,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#ef4444',
    marginBottom: 12,
    textAlign: 'center',
  },
  sheetDesc: {
    fontSize: 14,
    color: '#475569',
    fontFamily: 'Quicksand-Medium',
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 24,
  },
  sheetBtnRow: {
    flexDirection: 'row',
    gap: 12,
  },
  sheetCancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#4f46e5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetCancelBtnText: {
    color: '#4f46e5',
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  sheetDeleteBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 2,
  },
  sheetDeleteBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
});
