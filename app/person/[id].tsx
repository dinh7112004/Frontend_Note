import React, { useMemo } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, Platform, Alert, Dimensions, StatusBar } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useBooks } from '../../context/BookContext';
import { useLanguage } from '../../context/LanguageContext';
import { getCurrencySymbol } from '../settings/currency';
import { formatDateByPattern } from '../settings/date-format';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

const CATEGORIES_MAP: Record<string, { nameKey: string; image: any; color: string; bg: string }> = {
  wedding: { nameKey: 'wedding', image: require('../../assets/images/image/Mung cuoi.png'), color: '#f43f5e', bg: '#ffe4e6' },
  funeral: { nameKey: 'funeral', image: require('../../assets/images/image/Phung vieng.png'), color: '#64748b', bg: '#f1f5f9' },
  visit_sick: { nameKey: 'sickness', image: require('../../assets/images/image/Tham om.png'), color: '#10b981', bg: '#d1fae5' },
  sickness: { nameKey: 'sickness', image: require('../../assets/images/image/Tham om.png'), color: '#10b981', bg: '#d1fae5' },
  holiday: { nameKey: 'holiday', image: require('../../assets/images/image/Le tet.png'), color: '#ef4444', bg: '#fee2e2' },
  gift: { nameKey: 'gifts', image: require('../../assets/images/image/Qua bieu.png'), color: '#06b6d4', bg: '#ecfeff' },
  housewarming: { nameKey: 'housewarming', image: require('../../assets/images/image/Tan gia.png'), color: '#d97706', bg: '#fef3c7' },
  charity: { nameKey: 'charity', image: require('../../assets/images/image/Tu thien.png'), color: '#3b82f6', bg: '#dbeafe' },
  loan: { nameKey: 'loan', image: require('../../assets/images/image/Vay no.png'), color: '#8b5cf6', bg: '#ede9fe' },
  other: { nameKey: 'other', image: require('../../assets/images/image/Khac.png'), color: '#f59e0b', bg: '#fef3c7' },
};

export default function PersonDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id, bookId } = useLocalSearchParams<{ id: string; bookId: string }>();
  const { books, deletePerson } = useBooks();
  const { t, currency, dateFormat, hideAmount } = useLanguage();

  // Tìm cuốn sổ và thông tin người gửi tương ứng
  const book = useMemo(() => books.find((b) => b.id === bookId), [books, bookId]);
  const person = useMemo(() => {
    if (!book || !book.people) return null;
    return book.people.find((p) => p.id === id);
  }, [book, id]);

  if (!book || !person) {
    return (
      <SafeAreaView style={styles.errorContainer}>
        <Text style={styles.errorText}>No information found.</Text>
        <TouchableOpacity style={styles.backHomeBtn} onPress={() => router.replace('/(tabs)')}>
          <Text style={styles.backHomeBtnText}>{t('backToHomeBtn')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const catInfo = CATEGORIES_MAP[book.categoryId] || CATEGORIES_MAP.other;

  // Format ngày tạo giao dịch dạng dd/MM/yyyy
  const formatTransactionDate = (dateStr?: string) => {
    if (!dateStr) return book.date; // fallback ngày của sổ
    return formatDateByPattern(dateStr, dateFormat);
  };

  const getRelationshipTranslation = (rel: string) => {
    if (!rel) return t('other');
    const cleanRel = rel.trim();
    if (cleanRel === 'Gia đình') return t('family');
    if (cleanRel === 'Họ hàng') return t('relatives');
    if (cleanRel === 'Bạn bè') return t('friends');
    if (cleanRel === 'Hàng xóm') return t('neighbors');
    if (cleanRel === 'Đồng nghiệp') return t('colleagues');
    if (cleanRel === 'Khác') return t('other');
    return cleanRel;
  };

  const getCategoryTranslation = (catId: string) => {
    if (catId === 'wedding') return t('wedding');
    if (catId === 'funeral') return t('funeral');
    if (catId === 'visit_sick' || catId === 'sickness') return t('sickness');
    if (catId === 'holiday') return t('holiday');
    if (catId === 'gift') return t('gifts');
    if (catId === 'housewarming') return t('housewarming');
    if (catId === 'charity') return t('charity');
    if (catId === 'loan') return t('loan');
    return t('other');
  };

  const handleDelete = () => {
    Alert.alert(
      book.type === 'receive' ? t('senderNameLabel') : t('receiverNameLabel'),
      t('deletePersonConfirmDesc'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              await deletePerson(person.id, book.id);
              router.replace(`/book/${book.id}`);
            } catch (e) {
              Alert.alert(t('error'), t('deletePersonError'));
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity 
          style={styles.backButton} 
          activeOpacity={0.8}
          onPress={() => router.replace(`/book/${book.id}`)}
        >
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('detailTitle')}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Tóm tắt Sổ */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryImageWrapper}>
            <Image source={catInfo.image} style={styles.summaryImage} resizeMode="contain" />
          </View>
          <View style={styles.summaryDetails}>
            <Text style={styles.summaryTitle}>{book.name}</Text>
            <View style={styles.summaryBadgesRow}>
              <View style={[styles.summaryBadge, { backgroundColor: book.type === 'receive' ? '#ecfdf5' : '#fff1f2' }]}>
                <Text style={[styles.summaryBadgeText, { color: book.type === 'receive' ? '#10b981' : '#f43f5e' }]}>
                  {book.type === 'receive' ? t('receiveMoneyLedgerShort') : t('sendMoneyLedgerShort')}
                </Text>
              </View>
              <View style={[styles.summaryBadge, { backgroundColor: catInfo.bg }]}>
                <Text style={[styles.summaryBadgeText, { color: catInfo.color }]}>{getCategoryTranslation(book.categoryId)}</Text>
              </View>
              <View style={[styles.summaryBadge, { backgroundColor: '#f1f5f9' }]}>
                <Text style={[styles.summaryBadgeText, { color: '#64748b' }]}>{book.date}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Khung Thông tin */}
        <View style={styles.detailsCard}>
          <Text style={styles.cardHeaderTitle}>{t('infoSection')}</Text>

          {/* Dòng 1: Tên người gửi */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{book.type === 'receive' ? t('senderNameLabel') : t('receiverNameLabel')}</Text>
            <Text style={[styles.infoValue, { fontWeight: 'bold' }]}>{person.name}</Text>
          </View>

          {/* Dòng 2: Số tiền */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t('amountOnlyLabel')}</Text>
            <Text style={[styles.infoValue, { fontWeight: 'bold' }]}>
              {hideAmount ? '•••••' : `${parseFloat(person.amount.replace(/\./g, '')).toLocaleString('vi-VN')} ${getCurrencySymbol(currency)}`}
            </Text>
          </View>

          {/* Dòng 3: Địa chỉ */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t('address')}</Text>
            <Text style={styles.infoValue}>{person.address || '—'}</Text>
          </View>

          {/* Dòng 4: Quan hệ */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t('relationship')}</Text>
            <Text style={styles.infoValue}>{getRelationshipTranslation(person.relationship || '')}</Text>
          </View>

          {/* Dòng 5: Số điện thoại */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t('phoneNumber')}</Text>
            <Text style={styles.infoValue}>{person.phoneNumber || '—'}</Text>
          </View>

          {/* Dòng 6: Ngày ghi */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t('dateLabel')}</Text>
            <Text style={styles.infoValue}>{formatTransactionDate(person.createdAt)}</Text>
          </View>

          {/* Dòng 7: Ghi chú */}
          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.infoLabel}>{t('notes')}</Text>
            <Text style={styles.infoValue}>{person.notes || '—'}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Footer Buttons */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity 
          style={styles.editBtn} 
          activeOpacity={0.8}
          onPress={() => router.push({ pathname: '/create-book', params: { mode: 'editPerson', personId: person.id, bookId: book.id } })}
        >
          <Text style={styles.editBtnText}>{t('editLedger')}</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.deleteBtn} 
          activeOpacity={0.8}
          onPress={handleDelete}
        >
          <Text style={styles.deleteBtnText}>{t('delete')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  errorText: {
    fontSize: 16,
    color: '#64748b',
    marginBottom: 20,
  },
  backHomeBtn: {
    backgroundColor: '#4f46e5',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backHomeBtnText: {
    color: '#ffffff',
    fontWeight: 'bold',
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
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },

  // TÓM TẮT SỔ CARD
  summaryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  summaryImageWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  summaryImage: {
    width: 40,
    height: 40,
  },
  summaryDetails: {
    flex: 1,
    gap: 4,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },
  summaryBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  summaryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  summaryBadgeText: {
    fontSize: 10,
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },

  // DETAILS CARD
  detailsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  cardHeaderTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#94a3b8',
    letterSpacing: 1,
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 12,
  },
  infoLabel: {
    fontSize: 14,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
  },
  infoValue: {
    fontSize: 14,
    color: '#0f172a',
    fontFamily: 'Quicksand-Medium',
    flex: 1,
    textAlign: 'right',
  },

  // FOOTER BUTTONS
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
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  editBtn: {
    flex: 1.2,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#4f46e5',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 2,
  },
  editBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  deleteBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteBtnText: {
    color: '#ef4444',
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
});
