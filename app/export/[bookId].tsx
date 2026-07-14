import React, { useState, useMemo } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, Dimensions, StatusBar, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useBooks } from '../../context/BookContext';
import { useLanguage } from '../../context/LanguageContext';
import { getCurrencySymbol } from '../settings/currency';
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

type FileFormat = 'excel' | 'pdf' | 'image';

interface ColumnOption {
  id: string;
  labelKey: 'fullName' | 'address' | 'amountOnlyLabel' | 'relationship' | 'phoneNumber' | 'dateLabel' | 'notes';
}

export default function ExportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { bookId } = useLocalSearchParams<{ bookId: string }>();
  const { books } = useBooks();
  const { t, currency } = useLanguage();

  // Tìm cuốn sổ hiện tại
  const book = useMemo(() => books.find((b) => b.id === bookId), [books, bookId]);

  // States
  const [selectedFormat, setSelectedFormat] = useState<FileFormat>('excel');
  const [selectedColumns, setSelectedColumns] = useState<string[]>([
    'name',
    'address',
    'amount',
    'relationship'
  ]);

  const columnOptions: ColumnOption[] = [
    { id: 'name', labelKey: 'fullName' },
    { id: 'address', labelKey: 'address' },
    { id: 'amount', labelKey: 'amountOnlyLabel' },
    { id: 'relationship', labelKey: 'relationship' },
    { id: 'phone', labelKey: 'phoneNumber' },
    { id: 'date', labelKey: 'dateLabel' },
    { id: 'notes', labelKey: 'notes' }
  ];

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

  // Tính tổng số tiền và số người gửi
  const totalAmount = useMemo(() => {
    if (!book.people) return 0;
    return book.people.reduce((sum, p) => {
      const cleanAmount = parseFloat(p.amount.replace(/\./g, '')) || 0;
      return sum + cleanAmount;
    }, 0);
  }, [book.people]);

  const peopleCount = book.people ? book.people.length : 0;

  const toggleColumn = (colId: string) => {
    // Luôn giữ tối thiểu một cột được chọn
    if (selectedColumns.includes(colId)) {
      if (selectedColumns.length === 1) return;
      setSelectedColumns(selectedColumns.filter((c) => c !== colId));
    } else {
      setSelectedColumns([...selectedColumns, colId]);
    }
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

  const handleExport = () => {
    const formatName = selectedFormat === 'excel' ? 'Excel' : (selectedFormat === 'pdf' ? 'PDF' : t('formatImage'));
    const successDesc = t('exportSuccessDesc')
      .replace('{name}', book.name)
      .replace('{format}', formatName)
      .replace('{cols}', String(selectedColumns.length));

    Alert.alert(
      t('exportSuccessTitle'),
      successDesc,
      [{ text: 'OK', style: 'cancel' }]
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
        <Text style={styles.headerTitle}>{t('exportFile')}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
      >
        {/* Card Tóm tắt thông tin Sổ */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryCardTop}>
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

          {/* Đường kẻ nét đứt */}
          <View style={styles.dashedDivider} />

          <View style={styles.summaryCardBottom}>
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>
                {book.type === 'receive' ? t('senderNameLabel') : t('receiverNameLabel')}
              </Text>
              <Text style={styles.statValue}>{peopleCount}</Text>
            </View>
            <View style={styles.statCol}>
              <Text style={[styles.statLabel, { textAlign: 'right' }]}>
                {book.type === 'receive' ? t('totalReceived') : t('totalSent')}
              </Text>
              <Text style={styles.statValueGreen}>
                {totalAmount.toLocaleString('vi-VN')} {getCurrencySymbol(currency)}
              </Text>
            </View>
          </View>
        </View>

        {/* CHỌN ĐỊNH DẠNG */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionHeaderTitle}>{t('selectFormat')}</Text>
          <View style={styles.formatRow}>
            {/* Excel format card */}
            <TouchableOpacity
              style={[
                styles.formatCard,
                selectedFormat === 'excel' ? styles.excelSelected : styles.unselectedCard
              ]}
              activeOpacity={0.8}
              onPress={() => setSelectedFormat('excel')}
            >
              <Image
                source={
                  selectedFormat === 'excel'
                    ? require('../../assets/images/icon/Component 66 – 22.png')
                    : require('../../assets/images/icon/Component 66 – 21.png')
                }
                style={styles.formatIcon}
                resizeMode="contain"
              />
              <Text 
                style={[
                  styles.formatLabelText,
                  selectedFormat === 'excel' ? styles.selectedLabelTextWhite : styles.unselectedLabelText
                ]}
              >
                Excel
              </Text>
            </TouchableOpacity>

            {/* PDF format card */}
            <TouchableOpacity
              style={[
                styles.formatCard,
                selectedFormat === 'pdf' ? styles.pdfSelected : styles.unselectedCard
              ]}
              activeOpacity={0.8}
              onPress={() => setSelectedFormat('pdf')}
            >
              <Image
                source={
                  selectedFormat === 'pdf'
                    ? require('../../assets/images/icon/Component 67 – 15.png')
                    : require('../../assets/images/icon/Component 67 – 14.png')
                }
                style={styles.formatIcon}
                resizeMode="contain"
              />
              <Text 
                style={[
                  styles.formatLabelText,
                  selectedFormat === 'pdf' ? styles.selectedLabelTextWhite : styles.unselectedLabelText
                ]}
              >
                PDF
              </Text>
            </TouchableOpacity>

            {/* Image format card */}
            <TouchableOpacity
              style={[
                styles.formatCard,
                selectedFormat === 'image' ? styles.imageSelected : styles.unselectedCard
              ]}
              activeOpacity={0.8}
              onPress={() => setSelectedFormat('image')}
            >
              <Image
                source={
                  selectedFormat === 'image'
                    ? require('../../assets/images/icon/Component 68 – 30.png')
                    : require('../../assets/images/icon/Component 68 – 29.png')
                }
                style={styles.formatIcon}
                resizeMode="contain"
              />
              <Text 
                style={[
                  styles.formatLabelText,
                  selectedFormat === 'image' ? styles.selectedLabelTextWhite : styles.unselectedLabelText
                ]}
              >
                {t('formatImage')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* CHỌN CỘT XUẤT */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionHeaderTitle}>{t('selectColumns')}</Text>
          <View style={styles.checkboxGroupCard}>
            {columnOptions.map((col, index) => {
              const isChecked = selectedColumns.includes(col.id);
              return (
                <TouchableOpacity
                  key={col.id}
                  style={[
                    styles.checkboxRow,
                    index === columnOptions.length - 1 && { borderBottomWidth: 0 }
                  ]}
                  activeOpacity={0.7}
                  onPress={() => toggleColumn(col.id)}
                >
                  <View style={[
                    styles.checkboxCircle,
                    isChecked ? styles.checkboxCircleChecked : styles.checkboxCircleUnchecked
                  ]}>
                    {isChecked && <Ionicons name="checkmark" size={12} color="#ffffff" />}
                  </View>
                  <Text style={styles.checkboxLabelText}>{t(col.labelKey)}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

      </ScrollView>

      {/* Footer Button */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity 
          style={styles.previewBtn} 
          activeOpacity={0.8}
          onPress={() => {
            router.push({
              pathname: '/export/preview/[bookId]',
              params: {
                bookId: book.id,
                format: selectedFormat,
                columns: JSON.stringify(selectedColumns)
              }
            });
          }}
        >
          <Text style={styles.previewBtnText}>{t('previewFile')}</Text>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 120,
  },

  // CARD TÓM TẮT THÔNG TIN SỔ
  summaryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  summaryCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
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

  // DASHED LINE DIVIDER
  dashedDivider: {
    height: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderStyle: 'dashed',
    marginVertical: 14,
  },

  summaryCardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCol: {
    flex: 1,
    gap: 4,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#94a3b8',
    letterSpacing: 0.5,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },
  statValueGreen: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#10b981',
    textAlign: 'right',
  },

  // SECTIONS
  sectionContainer: {
    marginBottom: 24,
  },
  sectionHeaderTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#94a3b8',
    letterSpacing: 1,
    marginBottom: 12,
  },

  // FORMAT ROW CARD
  formatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  formatCard: {
    flex: 1,
    height: 100,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
  },
  unselectedCard: {
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
  },
  excelSelected: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  pdfSelected: {
    backgroundColor: '#ef4444',
    borderColor: '#ef4444',
  },
  imageSelected: {
    backgroundColor: '#4f46e5',
    borderColor: '#4f46e5',
  },
  formatIcon: {
    width: 28,
    height: 28,
  },
  formatLabelText: {
    fontSize: 13,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  selectedLabelTextWhite: {
    color: '#ffffff',
  },
  unselectedLabelText: {
    color: '#1e293b',
  },

  // CHECKBOX GROUP CARD (Cột xuất)
  checkboxGroupCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 12,
  },
  checkboxCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxCircleChecked: {
    backgroundColor: '#4f46e5',
    borderColor: '#4f46e5',
  },
  checkboxCircleUnchecked: {
    borderColor: '#cbd5e1',
  },
  checkboxLabelText: {
    fontSize: 14,
    color: '#0f172a',
    fontFamily: 'Quicksand-Medium',
  },

  // FOOTER BUTTON
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  previewBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#4f46e5',
    borderRadius: 14,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewBtnText: {
    fontSize: 15,
    color: '#4f46e5',
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
});
