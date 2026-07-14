import React, { useState } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, Platform, FlatList, TextInput, Dimensions, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useBooks, Book } from '../../context/BookContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatDateByPattern } from '../settings/date-format';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';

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

export default function HomeScreen() {
  const router = useRouter();
  const { books, loading, refreshBooks, isPremium } = useBooks();
  const { t, dateFormat } = useLanguage();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'receive' | 'send'>('receive');

  useFocusEffect(
    React.useCallback(() => {
      refreshBooks();
    }, [])
  );

  // Lọc và tìm kiếm danh sách sổ
  const filteredBooks = books.filter((book) => {
    const matchesTab = book.type === activeTab;
    const matchesSearch = book.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const renderBookItem = ({ item }: { item: Book }) => {
    const cat = CATEGORIES_MAP[item.categoryId] || CATEGORIES_MAP.other;

    return (
      <TouchableOpacity 
        style={[styles.bookCoverCard, { backgroundColor: cat.bg }]} 
        activeOpacity={0.9}
        onPress={() => router.push(`/book/${item.id}`)}
      >
        {/* Gáy sổ màu đậm ở lề trái */}
        <View style={[styles.bookSpine, { backgroundColor: cat.color }]} />

        {/* Hình tròn chứa icon category ở giữa */}
        <View style={styles.bookCircle}>
          <Image source={cat.image} style={styles.bookImg} resizeMode="contain" />
        </View>

        {/* Tên cuốn sổ nằm ngay dưới ảnh */}
        <Text style={styles.bookNameText} numberOfLines={2}>
          {item.name}
        </Text>

        {/* Tag ngày tháng ở dưới cùng */}
        <View style={styles.dateTag}>
          <Text style={styles.dateText}>{formatDateByPattern(item.date, dateFormat)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('homeTitle')}</Text>
        {isPremium ? (
          <View 
            style={[styles.premiumButton, { backgroundColor: '#fcd34d', shadowColor: '#f59e0b' }]} 
          >
            <FontAwesome5 
              name="crown" 
              size={10} 
              color="#78350f" 
              style={{ marginRight: 5 }}
            />
            <Text style={[styles.premiumButtonText, { color: '#78350f' }]}>VIP</Text>
          </View>
        ) : (
          <TouchableOpacity 
            style={styles.premiumButton} 
            activeOpacity={0.8}
            onPress={() => router.push('/premium')}
          >
            <FontAwesome5 
              name="crown" 
              size={10} 
              color="#ffffff" 
              style={{ marginRight: 5 }}
            />
            <Text style={styles.premiumButtonText}>PREMIUM</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Main Content */}
      {books.length === 0 ? (
        /* Empty State */
        <View style={styles.emptyContent}>
          <View style={styles.imageWrapper}>
            <Image 
              source={require('../../assets/images/image/empty - Home.png')} 
              style={styles.emptyImage}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.emptyTitle}>{t('noLedgers')}</Text>
          <Text style={styles.emptyDescription}>
            {t('noLedgersDesc')}
          </Text>

          <TouchableOpacity 
            style={styles.createButton} 
            activeOpacity={0.9}
            onPress={() => router.push('/create-book')}
          >
            <Text style={styles.createButtonText}>{t('createFirstLedger')}</Text>
          </TouchableOpacity>

        </View>
      ) : (
        /* Active Books Flow */
        <View style={{ flex: 1 }}>
          {/* Search Box */}
          <View style={styles.searchContainer}>
            <Ionicons name="search-outline" size={18} color="#94a3b8" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder={t('searchPlaceholderBook')}
              placeholderTextColor="#94a3b8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          {/* Toggle Tabs */}
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[
                styles.tabButton,
                activeTab === 'receive' ? styles.tabButtonActive : styles.tabButtonInactive
              ]}
              activeOpacity={0.9}
              onPress={() => setActiveTab('receive')}
            >
              <Text style={[
                styles.tabButtonText,
                activeTab === 'receive' ? styles.tabTextActive : styles.tabTextInactive
              ]}>
                {t('receiveMoneyLedgerShort')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tabButton,
                activeTab === 'send' ? styles.tabButtonActive : styles.tabButtonInactive
              ]}
              activeOpacity={0.9}
              onPress={() => setActiveTab('send')}
            >
              <Text style={[
                styles.tabButtonText,
                activeTab === 'send' ? styles.tabTextActive : styles.tabTextInactive
              ]}>
                {t('sendMoneyLedgerShort')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Grid Books list */}
          <FlatList
            data={filteredBooks}
            renderItem={renderBookItem}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={styles.gridRow}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={() => (
              <View style={styles.emptySearchWrapper}>
                <Text style={styles.emptySearchText}>{t('noMatchingLedgers')}</Text>
              </View>
            )}
          />
        </View>
      )}

      {/* Nút FAB nổi cố định */}
      {books.length > 0 && (
        <TouchableOpacity 
          style={styles.fabButton}
          activeOpacity={0.9}
          onPress={() => router.push('/create-book')}
        >
          <Ionicons name="add" size={28} color="#ffffff" />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },
  premiumButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f97316',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: '#f97316',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },

  premiumButtonText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    letterSpacing: 0.5,
  },

  // EMPTY STATE
  emptyContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingBottom: 60,
  },
  imageWrapper: {
    marginBottom: 24,
  },
  emptyImage: {
    width: 160,
    height: 160,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 14,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 32,
  },
  createButton: {
    backgroundColor: '#4f46e5',
    borderRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 14,
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  createButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  // SEARCH BOX
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 24,
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 16,
    height: 48,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0f172a',
    fontFamily: 'Quicksand-Medium',
  },

  // TABS TOGGLE
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 16,
  },
  tabButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabButtonActive: {
    backgroundColor: '#4f46e5',
    borderColor: '#4f46e5',
  },
  tabButtonInactive: {
    backgroundColor: '#ffffff',
    borderColor: '#4f46e5',
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  tabTextActive: {
    color: '#ffffff',
  },
  tabTextInactive: {
    color: '#4f46e5',
  },

  // GRID FLOW
  gridRow: {
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  listContainer: {
    paddingBottom: 80,
  },
  bookCoverCard: {
    width: (width - 52) / 2,
    height: 200,
    borderRadius: 20,
    marginBottom: 16,
    padding: 16,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 2,
  },
  bookSpine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 6,
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
  },
  bookCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  bookImg: {
    width: 44,
    height: 44,
  },
  bookNameText: {
    fontSize: 13.5,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#1e293b',
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 18,
  },
  dateTag: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 12,
    alignSelf: 'center',
    marginTop: 6,
  },
  dateText: {
    fontSize: 11,
    color: '#64748b',
    fontFamily: 'Quicksand-Bold',
  },

  // FAB BUTTON
  fabButton: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#4f46e5',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  emptySearchWrapper: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptySearchText: {
    fontSize: 14,
    color: '#94a3b8',
    fontFamily: 'Quicksand-Medium',
  },
});
