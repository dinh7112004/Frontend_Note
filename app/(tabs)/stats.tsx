import React, { useState, useMemo } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, Dimensions, StatusBar } from 'react-native';
import { useBooks } from '../../context/BookContext';
import { useLanguage } from '../../context/LanguageContext';
import { getCurrencySymbol } from '../settings/currency';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

const CATEGORY_MAP: Record<string, { labelKey: string; icon: any }> = {
  wedding: { labelKey: 'wedding', icon: require('../../assets/images/image/Mung cuoi.png') },
  funeral: { labelKey: 'funeral', icon: require('../../assets/images/image/Phung vieng.png') },
  sickness: { labelKey: 'sickness', icon: require('../../assets/images/image/Tham om.png') },
  housewarming: { labelKey: 'housewarming', icon: require('../../assets/images/image/Tan gia.png') },
  holiday: { labelKey: 'holiday', icon: require('../../assets/images/image/Le tet.png') },
  loan: { labelKey: 'loan', icon: require('../../assets/images/image/Vay no.png') },
  other: { labelKey: 'other', icon: require('../../assets/images/image/Khac.png') },
};

export default function StatsScreen() {
  const insets = useSafeAreaInsets();
  const { books } = useBooks();
  const { t, currency, hideAmount } = useLanguage();

  const formatAmount = (val: number) => {
    if (hideAmount) return '•••••';
    return val.toLocaleString('vi-VN') + getCurrencySymbol(currency);
  };

  // 1. Tự động trích xuất danh sách các năm xuất hiện trong sổ
  const years = useMemo(() => {
    const list = new Set<string>();
    books.forEach((b) => {
      const year = b.date.split('/').pop()?.trim();
      if (year && /^\d{4}$/.test(year)) {
        list.add(year);
      }
    });
    // Sử dụng 'All' làm key ngầm
    if (list.size === 0) {
      return ['All', '2026', '2025', '2024'];
    }
    return ['All', ...Array.from(list).sort((a, b) => b.localeCompare(a))];
  }, [books]);

  const [selectedYear, setSelectedYear] = useState('All');

  // 2. Lọc danh sách cuốn sổ theo năm được chọn
  const filteredBooks = useMemo(() => {
    if (selectedYear === 'All') return books;
    return books.filter((b) => {
      const year = b.date.split('/').pop()?.trim();
      return year === selectedYear;
    });
  }, [books, selectedYear]);

  // 3. Tính toán các chỉ số tài chính tổng hợp
  const stats = useMemo(() => {
    let totalReceive = 0;
    let totalSend = 0;
    let countReceiveBooks = 0;
    let countSendBooks = 0;
    
    // Đếm tổng số người duy nhất trong các cuốn sổ đã lọc
    const uniquePeople = new Set<string>();

    filteredBooks.forEach((book) => {
      const isReceive = book.type === 'receive';
      if (isReceive) countReceiveBooks++;
      else countSendBooks++;

      if (book.people) {
        book.people.forEach((p) => {
          const cleanAmount = parseFloat(p.amount.replace(/\./g, '')) || 0;
          if (isReceive) {
            totalReceive += cleanAmount;
          } else {
            totalSend += cleanAmount;
          }
          // Gộp nhóm người theo tên + quan hệ + địa chỉ
          const personKey = `${p.name.trim().toLowerCase()}_${(p.relationship || '').trim().toLowerCase()}_${(p.address || '').trim().toLowerCase()}`;
          uniquePeople.add(personKey);
        });
      }
    });

    const balance = totalReceive - totalSend;

    return {
      totalReceive,
      totalSend,
      balance,
      totalBooks: filteredBooks.length,
      receiveBooks: countReceiveBooks,
      sendBooks: countSendBooks,
      totalPeople: uniquePeople.size,
    };
  }, [filteredBooks]);

  // 4. Tính toán số liệu chi tiết theo từng danh mục loại sổ
  const categoryStats = useMemo(() => {
    const data: Record<string, { categoryId: string; receiveAmount: number; sendAmount: number; bookCount: number }> = {};

    // Khởi tạo các nhóm danh mục
    Object.keys(CATEGORY_MAP).forEach((catId) => {
      data[catId] = {
        categoryId: catId,
        receiveAmount: 0,
        sendAmount: 0,
        bookCount: 0,
      };
    });

    filteredBooks.forEach((book) => {
      const catId = book.categoryId || 'other';
      if (!data[catId]) {
        data[catId] = { categoryId: catId, receiveAmount: 0, sendAmount: 0, bookCount: 0 };
      }

      data[catId].bookCount++;
      const isReceive = book.type === 'receive';

      if (book.people) {
        book.people.forEach((p) => {
          const cleanAmount = parseFloat(p.amount.replace(/\./g, '')) || 0;
          if (isReceive) {
            data[catId].receiveAmount += cleanAmount;
          } else {
            data[catId].sendAmount += cleanAmount;
          }
        });
      }
    });

    // Trả về danh sách danh mục có cuốn sổ nào ghi nhận (chỉ giữ lại danh mục có bookCount > 0)
    return Object.values(data).filter(item => item.bookCount > 0);
  }, [filteredBooks]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.headerTitle}>{t('statsTitle')}</Text>
      </View>

      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* BỘ LỌC NĂM */}
        <View style={styles.filterSection}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScrollContent}
          >
            {years.map((year) => {
              const isActive = selectedYear === year;
              return (
                <TouchableOpacity
                  key={year}
                  style={[
                    styles.filterBadge,
                    isActive ? styles.filterBadgeActive : styles.filterBadgeInactive
                  ]}
                  activeOpacity={0.8}
                  onPress={() => setSelectedYear(year)}
                >
                  <Text style={[
                    styles.filterBadgeText,
                    isActive ? styles.filterBadgeTextActive : styles.filterBadgeTextInactive
                  ]}>
                    {year === 'All' ? t('all') : year}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* CARD TÀI CHÍNH LỚN PHÍA TRÊN */}
        <View style={styles.financialCard}>
          {/* Tổng đã nhận */}
          <View style={styles.financialCol}>
            <Image 
              source={require('../../assets/images/icon/Component 67 – 16.png')} 
              style={styles.financialIcon} 
              resizeMode="contain" 
            />
            <Text style={styles.financialLabel}>{t('totalReceived')}</Text>
            <Text style={styles.financialValueGreen}>
              {formatAmount(stats.totalReceive)}
            </Text>
          </View>

          <View style={styles.verticalDivider} />

          {/* Tổng đã chi */}
          <View style={styles.financialCol}>
            <Image 
              source={require('../../assets/images/icon/Component 66 – 23.png')} 
              style={styles.financialIcon} 
              resizeMode="contain" 
            />
            <Text style={styles.financialLabel}>{t('totalSent')}</Text>
            <Text style={styles.financialValueRed}>
              {formatAmount(stats.totalSend)}
            </Text>
          </View>

          <View style={styles.verticalDivider} />

          {/* Chênh lệch */}
          <View style={styles.financialCol}>
            <Image 
              source={require('../../assets/images/icon/Component 72 – 3.png')} 
              style={styles.financialIcon} 
              resizeMode="contain" 
            />
            <Text style={styles.financialLabel}>{t('balance')}</Text>
            <Text style={styles.financialValueBlue}>
              {formatAmount(stats.balance)}
            </Text>
          </View>
        </View>

        {/* 4 CARD CHỈ SỐ NHỎ NẰM NGANG */}
        <View style={styles.indicatorContainer}>
          {/* Card 1: Tổng số sổ */}
          <View style={styles.indicatorCard}>
            <Image 
              source={require('../../assets/images/icon/Component 77 – 3.png')} 
              style={styles.indicatorImage} 
              resizeMode="contain" 
            />
            <Text style={styles.indicatorLabel}>{t('totalBooks')}</Text>
            <Text style={styles.indicatorValue}>
              {stats.totalBooks} <Text style={styles.indicatorUnit}>{t('bookUnit')}</Text>
            </Text>
          </View>

          {/* Card 2: Sổ nhận */}
          <View style={styles.indicatorCard}>
            <Image 
              source={require('../../assets/images/icon/Component 76 – 3.png')} 
              style={styles.indicatorImage} 
              resizeMode="contain" 
            />
            <Text style={styles.indicatorLabel}>{t('receiveLedgers')}</Text>
            <Text style={styles.indicatorValue}>
              {stats.receiveBooks} <Text style={styles.indicatorUnit}>{t('bookUnit')}</Text>
            </Text>
          </View>

          {/* Card 3: Sổ chi */}
          <View style={styles.indicatorCard}>
            <Image 
              source={require('../../assets/images/icon/Component 75 – 3.png')} 
              style={styles.indicatorImage} 
              resizeMode="contain" 
            />
            <Text style={styles.indicatorLabel}>{t('sendLedgers')}</Text>
            <Text style={styles.indicatorValue}>
              {stats.sendBooks} <Text style={styles.indicatorUnit}>{t('bookUnit')}</Text>
            </Text>
          </View>

          {/* Card 4: Tổng số người */}
          <View style={styles.indicatorCard}>
            <Image 
              source={require('../../assets/images/icon/Component 74 – 3.png')} 
              style={styles.indicatorImage} 
              resizeMode="contain" 
            />
            <Text style={styles.indicatorLabel}>{t('totalPeople')}</Text>
            <Text style={styles.indicatorValue}>
              {stats.totalPeople} <Text style={styles.indicatorUnit}>{t('peopleUnit')}</Text>
            </Text>
          </View>
        </View>

        {/* CHI TIẾT THEO LOẠI */}
        <Text style={styles.sectionTitle}>{t('detailByType')}</Text>

        <View style={styles.detailCard}>
          {/* Table Header */}
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.tableHeaderCol, styles.colCategory]}>{t('category')}</Text>
            <Text style={[styles.tableHeaderCol, styles.colReceive, { textAlign: 'center' }]}>{t('totalReceived')}</Text>
            <Text style={[styles.tableHeaderCol, styles.colSend, { textAlign: 'center' }]}>{t('totalSent')}</Text>
            <Text style={[styles.tableHeaderCol, styles.colCount, { textAlign: 'right' }]}>{t('bookCountLabel')}</Text>
          </View>

          {/* Table Body */}
          {categoryStats.length === 0 ? (
            <View style={styles.emptyTableWrapper}>
              <Text style={styles.emptyTableText}>{t('noHistory')}</Text>
            </View>
          ) : (
            categoryStats.map((item, index) => {
              const catInfo = CATEGORY_MAP[item.categoryId] || CATEGORY_MAP.other;
              const translatedLabel = t(catInfo.labelKey as any);
              return (
                <View key={item.categoryId} style={styles.tableDataRow}>
                  {/* Cột 1: Icon danh mục + Tên danh mục */}
                  <View style={[styles.colCategory, { flexDirection: 'row', alignItems: 'center' }]}>
                    <Image source={catInfo.icon} style={styles.categoryIcon} resizeMode="contain" />
                    <Text style={styles.categoryNameText} numberOfLines={1}>{translatedLabel}</Text>
                  </View>

                  {/* Cột 2: Tổng nhận */}
                  <Text style={[styles.tableDataCol, styles.colReceive, styles.textReceive, { textAlign: 'center' }]} numberOfLines={1}>
                    {formatAmount(item.receiveAmount)}
                  </Text>

                  {/* Cột 3: Tổng đi */}
                  <Text style={[styles.tableDataCol, styles.colSend, styles.textSend, { textAlign: 'center' }]} numberOfLines={1}>
                    {formatAmount(item.sendAmount)}
                  </Text>

                  {/* Cột 4: Số lượng sổ */}
                  <Text style={[styles.tableDataCol, styles.colCount, styles.textCount, { textAlign: 'right' }]}>
                    {item.bookCount}
                  </Text>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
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
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    backgroundColor: '#ffffff',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },

  // SCROLL SCENE
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 30,
  },

  // BỘ LỌC NĂM (Tab lướt ngang)
  filterSection: {
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  filterScrollContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBadgeActive: {
    backgroundColor: '#4f46e5',
    borderColor: '#4f46e5',
  },
  filterBadgeInactive: {
    backgroundColor: '#f8fafc',
    borderColor: '#e2e8f0',
  },
  filterBadgeText: {
    fontSize: 13,
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
  filterBadgeTextActive: {
    color: '#ffffff',
  },
  filterBadgeTextInactive: {
    color: '#64748b',
  },

  // CARD TÀI CHÍNH LỚN
  financialCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    margin: 20,
    paddingVertical: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 2,
  },
  financialCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  financialIcon: {
    width: 24,
    height: 24,
    marginBottom: 8,
  },
  financialLabel: {
    fontSize: 11,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
    marginBottom: 4,
    textAlign: 'center',
  },
  financialValueGreen: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#10b981',
  },
  financialValueRed: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#ef4444',
  },
  financialValueBlue: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#3b82f6',
  },
  verticalDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#e2e8f0',
  },

  // 4 CARD CHỈ SỐ NHỎ
  indicatorContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  indicatorCard: {
    width: (width - 48) / 2,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginHorizontal: 5,
    marginBottom: 10,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.01,
    shadowRadius: 4,
    elevation: 1,
  },
  indicatorImage: {
    width: 32,
    height: 32,
    marginBottom: 12,
  },
  indicatorLabel: {
    fontSize: 12,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
    marginBottom: 4,
  },
  indicatorValue: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },
  indicatorUnit: {
    fontSize: 12,
    fontWeight: 'normal',
    fontFamily: 'Quicksand-Medium',
    color: '#94a3b8',
  },

  // TIÊU ĐỀ SECTION
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#94a3b8',
    letterSpacing: 1,
    marginLeft: 20,
    marginTop: 15,
    marginBottom: 10,
  },

  // BẢNG CHI TIẾT
  detailCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    paddingVertical: 10,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1.5,
    borderBottomColor: '#f1f5f9',
    paddingVertical: 12,
  },
  tableHeaderCol: {
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#94a3b8',
  },
  colCategory: {
    width: '32%',
  },
  colReceive: {
    width: '26%',
  },
  colSend: {
    width: '26%',
  },
  colCount: {
    width: '16%',
  },
  tableDataRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
    paddingVertical: 14,
    alignItems: 'center',
  },
  tableDataCol: {
    fontSize: 13.5,
    color: '#1e293b',
    fontFamily: 'Quicksand-Medium',
  },
  categoryIcon: {
    width: 20,
    height: 20,
    marginRight: 8,
  },
  categoryNameText: {
    fontSize: 13,
    color: '#1e293b',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
    flex: 1,
  },
  textReceive: {
    color: '#10b981',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
  textSend: {
    color: '#ef4444',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
  textCount: {
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
  },
  emptyTableWrapper: {
    paddingVertical: 30,
    alignItems: 'center',
  },
  emptyTableText: {
    fontSize: 13.5,
    color: '#94a3b8',
    fontFamily: 'Quicksand-Medium',
  },
});
