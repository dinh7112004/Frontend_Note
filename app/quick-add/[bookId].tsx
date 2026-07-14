import React, { useState, useMemo } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, TextInput, ScrollView, Platform, Alert, Dimensions, StatusBar, KeyboardAvoidingView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useBooks } from '../../context/BookContext';
import { useLanguage } from '../../context/LanguageContext';
import { getCurrencySymbol } from '../settings/currency';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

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

const RELATIONSHIPS = ['Gia đình', 'Họ hàng', 'Bạn bè', 'Hàng xóm', 'Đồng nghiệp', 'Khác'];

const QUICK_AMOUNTS = [
  { labelVi: '100k', labelEn: '100k', value: '100.000' },
  { labelVi: '200k', labelEn: '200k', value: '200.000' },
  { labelVi: '300k', labelEn: '300k', value: '300.000' },
  { labelVi: '500k', labelEn: '500k', value: '500.000' },
  { labelVi: '1 triệu', labelEn: '1M', value: '1.000.000' },
  { labelVi: '2 triệu', labelEn: '2M', value: '2.000.000' },
];

export default function QuickAddScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { bookId } = useLocalSearchParams<{ bookId: string }>();
  const { books, addPeopleBulkToBook } = useBooks();
  const { t, currency } = useLanguage();

  // Tìm cuốn sổ hiện tại
  const book = useMemo(() => books.find((b) => b.id === bookId), [books, bookId]);

  // States nhập liệu
  const [personName, setPersonName] = useState('');
  const [amount, setAmount] = useState('');
  const [address, setAddress] = useState('');
  const [relationship, setRelationship] = useState('Họ hàng');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [notes, setNotes] = useState('');

  const [showDropdown, setShowDropdown] = useState(false);

  // Danh sách người tạm thời
  const [tempPeople, setTempPeople] = useState<any[]>([]);

  // Tính tổng số tiền trong danh sách tạm
  const totalTempAmount = useMemo(() => {
    return tempPeople.reduce((sum, p) => {
      const cleanAmount = parseFloat(p.amount.replace(/\./g, '')) || 0;
      return sum + cleanAmount;
    }, 0);
  }, [tempPeople]);

  if (!book) {
    return (
      <SafeAreaView style={styles.errorContainer}>
        <Text style={styles.errorText}>Ledger not found.</Text>
        <TouchableOpacity style={styles.backHomeBtn} onPress={() => router.replace('/(tabs)')}>
          <Text style={styles.backHomeBtnText}>{t('backToHomeBtn')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const catInfo = CATEGORIES_MAP[book.categoryId] || CATEGORIES_MAP.other;

  // Format số tiền
  const formatAmountInput = (val: string) => {
    const clean = val.replace(/\D/g, '');
    if (!clean) return '';
    return parseInt(clean, 10).toLocaleString('vi-VN');
  };

  const handleAmountChange = (text: string) => {
    setAmount(formatAmountInput(text));
  };

  const handleQuickAmountPress = (value: string) => {
    setAmount(value);
  };

  const formatCurrency = (value: number) => {
    return value.toLocaleString('vi-VN') + getCurrencySymbol(currency);
  };

  // Helper dịch mối quan hệ sang đa ngôn ngữ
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

  // Thêm người vào danh sách tạm
  const handleAddTemp = () => {
    if (!personName.trim()) {
      Alert.alert(t('missingInfoTitle'), t('errNameRequired'));
      return;
    }
    if (!amount.trim()) {
      Alert.alert(t('missingInfoTitle'), t('errAmountRequired'));
      return;
    }

    const newPerson = {
      name: personName.trim(),
      amount: amount.trim(),
      address: address.trim(),
      relationship,
      phoneNumber: phoneNumber.trim(),
      notes: notes.trim(),
    };

    // Thêm mới lên đầu danh sách
    setTempPeople([newPerson, ...tempPeople]);

    // Reset các trường trong form
    setPersonName('');
    setAmount('');
    setAddress('');
    setPhoneNumber('');
    setNotes('');
  };

  // Xóa một người khỏi danh sách tạm
  const handleDeleteTemp = (index: number) => {
    setTempPeople(tempPeople.filter((_, idx) => idx !== index));
  };

  // Lưu toàn bộ danh sách tạm vào database
  const handleSaveAll = async () => {
    if (tempPeople.length === 0) return;
    
    try {
      await addPeopleBulkToBook(book.id, tempPeople);
      const successMsg = t('saveBulkSuccess').replace('{count}', String(tempPeople.length));
      Alert.alert(t('success'), successMsg, [
        { text: 'OK', onPress: () => router.replace(`/book/${book.id}`) }
      ]);
    } catch (error: any) {
      Alert.alert(t('error'), error.message || t('saveBulkError'));
    }
  };

  const isEn = t('all') === 'All';

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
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
        <Text style={styles.headerTitle}>{t('quickAddListTitle')}</Text>
        <View style={{ width: 36 }} />
      </View>

        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          automaticallyAdjustKeyboardInsets
        >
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

        {/* Form nhập liệu */}
        <View style={styles.formContainer}>
          {/* Tên người gửi/nhận */}
          <View style={styles.inputGroup}>
            <View style={styles.inputWrapperWithButton}>
              <TextInput
                style={[styles.textInput, { flex: 1, paddingRight: 40 }]}
                placeholder={book.type === 'receive' ? t('enterSenderNamePlaceholder') : t('enterReceiverNamePlaceholder')}
                placeholderTextColor="#94a3b8"
                value={personName}
                onChangeText={setPersonName}
              />
              {personName.length > 0 && (
                <TouchableOpacity 
                  style={styles.clearTextBtn}
                  activeOpacity={0.8}
                  onPress={() => setPersonName('')}
                >
                  <Ionicons name="close-circle" size={16} color="#94a3b8" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Số tiền */}
          <View style={styles.inputGroup}>
            <View style={styles.inputWrapperWithUnit}>
              <TextInput
                style={styles.textInput}
                placeholder={t('enterAmountOnlyPlaceholder')}
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                value={amount}
                onChangeText={handleAmountChange}
              />
              <Text style={styles.currencyUnit}>{getCurrencySymbol(currency)}</Text>
            </View>
          </View>

          {/* Hàng gợi ý nhanh số tiền */}
          <View style={styles.quickAmountsRow}>
            {QUICK_AMOUNTS.map((item) => {
              const isActive = amount === item.value;
              return (
                <TouchableOpacity
                  key={item.value}
                  style={[
                    styles.quickAmountBtn,
                    isActive && styles.quickAmountBtnActive
                  ]}
                  activeOpacity={0.7}
                  onPress={() => handleQuickAmountPress(item.value)}
                >
                  <Text style={[
                    styles.quickAmountBtnText,
                    isActive && styles.quickAmountBtnTextActive
                  ]}>
                    {t('all') === 'All' ? item.labelEn : item.labelVi}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Địa chỉ */}
          <View style={styles.inputGroup}>
            <TextInput
              style={styles.textInput}
              placeholder={t('enterAddress')}
              placeholderTextColor="#94a3b8"
              value={address}
              onChangeText={setAddress}
            />
          </View>

          {/* Mối quan hệ Selector */}
          <View style={styles.inputGroup}>
            <TouchableOpacity
              style={styles.dropdownSelector}
              activeOpacity={0.8}
              onPress={() => setShowDropdown(!showDropdown)}
            >
              <Text style={styles.dropdownSelectorLabel}>{t('relationship')}</Text>
              <View style={styles.dropdownValueRow}>
                <Text style={styles.dropdownSelectorText}>{getRelationshipTranslation(relationship)}</Text>
                <Ionicons name={showDropdown ? "chevron-up" : "chevron-forward"} size={16} color="#64748b" />
              </View>
            </TouchableOpacity>

            {showDropdown && (
              <View style={styles.dropdownMenu}>
                {RELATIONSHIPS.map((rel) => (
                  <TouchableOpacity
                    key={rel}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setRelationship(rel);
                      setShowDropdown(false);
                    }}
                  >
                    <Text style={styles.dropdownItemText}>{getRelationshipTranslation(rel)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Ghi chú */}
          <View style={styles.inputGroup}>
            <TextInput
              style={styles.textInput}
              placeholder={t('enterNotesOptional')}
              placeholderTextColor="#94a3b8"
              value={notes}
              onChangeText={setNotes}
            />
          </View>

          {/* Nút thêm tạm */}
          <TouchableOpacity 
            style={styles.addTempBtn} 
            activeOpacity={0.8}
            onPress={handleAddTemp}
          >
            <Ionicons name="add" size={18} color="#4f46e5" style={{ marginRight: 4 }} />
            <Text style={styles.addTempBtnText}>{t('addToTempList')}</Text>
          </TouchableOpacity>
        </View>

        {/* Danh sách vừa nhập */}
        <View style={styles.listContainer}>
          <Text style={styles.listHeaderTitle}>{t('recentlyAdded')} ({tempPeople.length})</Text>

          {tempPeople.length === 0 ? (
            <View style={styles.emptyListWrapper}>
              <Text style={styles.emptyListText}>{t('noEntriesAdded')}</Text>
            </View>
          ) : (
            tempPeople.map((item, index) => {
              const displayIndex = tempPeople.length - index;
              return (
                <View key={index} style={styles.tempPersonRow}>
                  {/* Cột 1: Số thứ tự */}
                  <Text style={styles.rowIdxText}>{displayIndex}</Text>

                  {/* Cột 2: Tên người gửi */}
                  <Text style={styles.rowNameText} numberOfLines={1}>{item.name}</Text>

                  {/* Cột 3: Địa chỉ */}
                  <Text style={styles.rowAddressText} numberOfLines={1}>{item.address || '—'}</Text>

                  {/* Cột 4: Số tiền */}
                  <Text style={styles.rowAmountText}>
                    {parseFloat(item.amount.replace(/\./g, '')).toLocaleString('vi-VN')}đ
                  </Text>

                  {/* Nút xóa dòng */}
                  <TouchableOpacity 
                    style={styles.rowDeleteBtn}
                    onPress={() => handleDeleteTemp(index)}
                  >
                    <Ionicons name="close" size={16} color="#000000" />
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>

      </ScrollView>

      {/* Footer Buttons */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity 
          style={styles.cancelBtn} 
          activeOpacity={0.8}
          onPress={() => router.replace(`/book/${book.id}`)}
        >
          <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
        </TouchableOpacity>

        {/* Nút Hoàn tất */}
        <TouchableOpacity 
          style={[
            styles.completeBtn, 
            tempPeople.length > 0 ? styles.completeBtnActive : styles.completeBtnDisabled
          ]} 
          disabled={tempPeople.length === 0}
          activeOpacity={0.9}
          onPress={handleSaveAll}
        >
          {tempPeople.length > 0 ? (
            <View style={styles.completeBtnActiveContent}>
              <Text style={styles.completeBtnTextActiveTitle}>{t('finish')}</Text>
              <Text style={styles.completeBtnSubText}>
                {tempPeople.length} {isEn ? (tempPeople.length > 1 ? 'people' : 'person') : 'người'}  •  {formatCurrency(totalTempAmount)}
              </Text>
            </View>
          ) : (
            <Text style={styles.completeBtnTextDisabled}>{t('finish')}</Text>
          )}
        </TouchableOpacity>
      </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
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

  // SCROLL VIEW
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 30,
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
    marginBottom: 20,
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

  // FORM INPUT CONTAINER
  formContainer: {
    gap: 16,
  },
  inputGroup: {
    position: 'relative',
  },
  inputWrapperWithButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    height: 46,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#0f172a',
    fontFamily: 'Quicksand-Medium',
  },
  clearTextBtn: {
    position: 'absolute',
    right: 14,
  },
  inputWrapperWithUnit: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  currencyUnit: {
    position: 'absolute',
    right: 14,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
    fontFamily: 'Quicksand-Bold',
  },

  // QUICK AMOUNTS ROW
  quickAmountsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: -4,
  },
  quickAmountBtn: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  quickAmountBtnActive: {
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#4f46e5',
  },
  quickAmountBtnText: {
    fontSize: 12,
    color: '#475569',
    fontFamily: 'Quicksand-Medium',
  },
  quickAmountBtnTextActive: {
    color: '#4f46e5',
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },

  // DROPDOWN SELECTOR (Mối quan hệ)
  dropdownSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    height: 46,
    paddingHorizontal: 14,
  },
  dropdownSelectorLabel: {
    fontSize: 14,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
  },
  dropdownValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dropdownSelectorText: {
    fontSize: 14,
    color: '#0f172a',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
  dropdownMenu: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 6,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 3,
    paddingVertical: 4,
  },
  dropdownItem: {
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  dropdownItemText: {
    fontSize: 13.5,
    color: '#334155',
    fontFamily: 'Quicksand-Medium',
  },

  // NÚT THÊM TẠM
  addTempBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#4f46e5',
    borderRadius: 12,
    height: 46,
    marginTop: 6,
  },
  addTempBtnText: {
    color: '#4f46e5',
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },

  // LIST CONTAINER
  listContainer: {
    marginTop: 24,
    gap: 8,
  },
  listHeaderTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#94a3b8',
    letterSpacing: 1,
    marginBottom: 4,
  },
  emptyListWrapper: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyListText: {
    fontSize: 13,
    color: '#94a3b8',
    fontFamily: 'Quicksand-Medium',
  },
  tempPersonRow: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowIdxText: {
    fontSize: 12,
    color: '#94a3b8',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
    width: 20,
    textAlign: 'center',
  },
  rowNameText: {
    flex: 1.2,
    fontSize: 13.5,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },
  rowAddressText: {
    flex: 1.2,
    fontSize: 12.5,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
  },
  rowAmountText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#4f46e5',
    textAlign: 'right',
  },
  rowDeleteBtn: {
    padding: 2,
  },

  // FOOTER BUTTONS
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    backgroundColor: '#ffffff',
  },
  cancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 15,
    color: '#64748b',
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  completeBtn: {
    flex: 1.4,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  completeBtnActive: {
    backgroundColor: '#4f46e5',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 2,
  },
  completeBtnDisabled: {
    backgroundColor: '#f1f5f9',
  },
  completeBtnActiveContent: {
    alignItems: 'center',
    gap: 2,
  },
  completeBtnTextActiveTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  completeBtnSubText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 10.5,
    fontFamily: 'Quicksand-Medium',
  },
  completeBtnTextDisabled: {
    color: '#94a3b8',
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
});
