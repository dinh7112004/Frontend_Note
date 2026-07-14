import React, { useState, useMemo } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, TextInput, ScrollView, Platform, Alert, Dimensions, Modal, StatusBar } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useBooks, Person } from '../../context/BookContext';
import { useLanguage } from '../../context/LanguageContext';
import { getCurrencySymbol } from '../settings/currency';
import { formatDateByPattern } from '../settings/date-format';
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

const RELATIONSHIPS_FILTER = ['Gia đình', 'Họ hàng', 'Bạn bè', 'Đồng nghiệp', 'Hàng xóm', 'Khác'];
const SORT_OPTIONS = ['Mới nhất', 'Cũ nhất', 'Tên A-Z', 'Số tiền cao nhất', 'Số tiền thấp nhất'];

export default function BookDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { books, togglePinBook, deleteBook, deletePerson } = useBooks();
  const { t, currency, dateFormat, hideAmount } = useLanguage();

  // Tìm cuốn sổ hiện tại
  const book = useMemo(() => books.find((b) => b.id === id), [books, id]);

  const [searchQuery, setSearchQuery] = useState('');
  
  // States cho Bộ lọc
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [tempRelation, setTempRelation] = useState('Tất cả');
  const [tempSort, setTempSort] = useState('Mới nhất');
  
  const [selectedRelation, setSelectedRelation] = useState('Tất cả');
  const [selectedSort, setSelectedSort] = useState('Mới nhất');

  // State cho Menu 3 chấm của Sổ
  const [showBookMenu, setShowBookMenu] = useState(false);

  // State cho Menu 3 chấm của Người gửi
  const [activePersonMenuId, setActivePersonMenuId] = useState<string | null>(null);

  // Tính tổng số tiền
  const totalAmount = useMemo(() => {
    if (!book || !book.people || book.people.length === 0) return 0;
    return book.people.reduce((sum, person) => {
      const cleanAmount = parseFloat(person.amount.replace(/\./g, '')) || 0;
      return sum + cleanAmount;
    }, 0);
  }, [book]);

  // Helper dịch mối quan hệ sang đa ngôn ngữ
  const getRelationshipTranslation = (rel: string) => {
    if (!rel || rel === 'Tất cả' || rel === 'All') return t('all');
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

  const getSortTranslation = (opt: string) => {
    if (opt === 'Mới nhất') return t('newest');
    if (opt === 'Cũ nhất') return t('oldest');
    if (opt === 'Tên A-Z') return t('alphabet');
    if (opt === 'Số tiền cao nhất') return t('highestAmount');
    if (opt === 'Số tiền thấp nhất') return t('lowestAmount');
    return opt;
  };

  // Áp dụng Tìm kiếm + Lọc + Sắp xếp
  const processedPeople = useMemo(() => {
    if (!book || !book.people) return [];
    let list = [...book.people];

    // 1. Tìm kiếm
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          (p.address && p.address.toLowerCase().includes(query)) ||
          (p.relationship && p.relationship.toLowerCase().includes(query))
      );
    }

    // 2. Lọc theo mối quan hệ
    if (selectedRelation !== 'Tất cả' && selectedRelation !== 'All') {
      list = list.filter((p) => p.relationship === selectedRelation);
    }

    // 3. Sắp xếp
    list.sort((a, b) => {
      const amtA = parseFloat(a.amount.replace(/\./g, '')) || 0;
      const amtB = parseFloat(b.amount.replace(/\./g, '')) || 0;

      if (selectedSort === 'Mới nhất') {
        return parseInt(b.id) - parseInt(a.id);
      }
      if (selectedSort === 'Cũ nhất') {
        return parseInt(a.id) - parseInt(b.id);
      }
      if (selectedSort === 'Tên A-Z') {
        return a.name.localeCompare(b.name, 'vi');
      }
      if (selectedSort === 'Số tiền cao nhất') {
        return amtB - amtA;
      }
      if (selectedSort === 'Số tiền thấp nhất') {
        return amtA - amtB;
      }
      return 0;
    });

    return list;
  }, [book, searchQuery, selectedRelation, selectedSort]);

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

  const formatCurrency = (value: number) => {
    if (hideAmount) return '•••••';
    return value.toLocaleString('vi-VN') + ' ' + getCurrencySymbol(currency);
  };

  const handleApplyFilter = () => {
    setSelectedRelation(tempRelation);
    setSelectedSort(tempSort);
    setShowFilterModal(false);
  };

  const handleResetFilter = () => {
    setTempRelation('Tất cả');
    setTempSort('Mới nhất');
  };

  return (
    <View style={[styles.container, { backgroundColor: catInfo.bg }]}>
      <StatusBar barStyle="light-content" backgroundColor={catInfo.color} />

      {/* Header Wrapper */}
      <View style={[styles.headerWrapper, { backgroundColor: catInfo.color, paddingTop: insets.top }]}>
        <View style={styles.header}>
          {/* Back Button */}
          <TouchableOpacity 
            style={styles.circleHeaderBtn} 
            activeOpacity={0.8}
            onPress={() => router.replace('/(tabs)')}
          >
            <Ionicons name="arrow-back" size={20} color="#0f172a" />
          </TouchableOpacity>

          {/* Ô Tìm kiếm */}
          <View style={styles.searchBar}>
            <Ionicons name="search" size={16} color="#94a3b8" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder={t('searchPlaceholder')}
              placeholderTextColor="#94a3b8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {/* Nút Bộ lọc */}
            <TouchableOpacity 
              style={styles.filterInlineBtn} 
              activeOpacity={0.8}
              onPress={() => {
                setTempRelation(selectedRelation);
                setTempSort(selectedSort);
                setShowFilterModal(true);
              }}
            >
              <Image
                source={require('../../assets/images/icon/Component 54 – 11.png')}
                style={styles.filterInlineIcon}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>

          {/* Nút 3 chấm */}
          <TouchableOpacity 
            style={styles.circleHeaderBtn} 
            activeOpacity={0.8}
            onPress={() => setShowBookMenu(!showBookMenu)}
          >
            <Ionicons name="ellipsis-horizontal" size={16} color="#0f172a" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Dropdown Menu 3 chấm của Sổ */}
      {showBookMenu && (
        <View style={[styles.bookDropdownMenu, { top: insets.top + 55 }]}>
          <TouchableOpacity 
            style={styles.dropdownMenuItem}
            onPress={async () => {
              setShowBookMenu(false);
              try {
                await togglePinBook(book.id);
              } catch (e) {
                Alert.alert(t('error'), t('pinStatusUpdateError'));
              }
            }}
          >
            <Image 
              source={require('../../assets/images/icon/Component 61 – 8.png')} 
              style={[styles.menuItemIconImage, book.pinned && { tintColor: '#4f46e5' }]}
              resizeMode="contain"
            />
            <Text style={[styles.dropdownMenuItemText, book.pinned && { color: '#4f46e5' }]}>
              {book.pinned ? t('unpin') : t('pin')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.dropdownMenuItem}
            onPress={() => {
              setShowBookMenu(false);
              router.push({ pathname: '/create-book', params: { mode: 'edit', bookId: book.id } });
            }}
          >
            <Image 
              source={require('../../assets/images/icon/Component 63 – 8.png')} 
              style={styles.menuItemIconImage}
              resizeMode="contain"
            />
            <Text style={styles.dropdownMenuItemText}>{t('editLedger')}</Text>
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity 
            style={styles.dropdownMenuItem}
            onPress={() => {
              setShowBookMenu(false);
              Alert.alert(t('deleteLedgerTitle'), t('deleteLedgerDesc'), [
                { text: t('cancel'), style: 'cancel' },
                { 
                  text: t('delete'), 
                  style: 'destructive', 
                  onPress: async () => {
                    try {
                      await deleteBook(book.id);
                      router.replace('/(tabs)');
                    } catch (e) {
                      Alert.alert(t('error'), t('deleteLedgerError'));
                    }
                  } 
                }
              ]);
            }}
          >
            <Image 
              source={require('../../assets/images/icon/Component 62 – 14.png')} 
              style={styles.menuItemIconImage}
              resizeMode="contain"
            />
            <Text style={[styles.dropdownMenuItemText, { color: '#ef4444' }]}>{t('moveToTrash')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Main Body */}
      <ScrollView 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Tóm tắt Sổ */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryTopRow}>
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
                  <Text style={[styles.summaryBadgeText, { color: '#64748b' }]}>{formatDateByPattern(book.date, dateFormat)}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryStatsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>
                {book.type === 'receive' ? t('senderNameLabel') : t('receiverNameLabel')}
              </Text>
              <Text style={styles.statCount}>{book.people ? book.people.length : 0}</Text>
            </View>
            <View style={[styles.statBox, { alignItems: 'flex-end' }]}>
              <Text style={styles.statLabel}>
                {book.type === 'receive' ? t('totalReceived') : t('totalSent')}
              </Text>
              <Text style={[styles.statTotal, { color: book.type === 'receive' ? '#10b981' : '#f43f5e' }]}>
                {formatCurrency(totalAmount)}
              </Text>
            </View>
          </View>
        </View>

        {/* Danh sách người */}
        <View style={styles.peopleListContainer}>
          {processedPeople.length === 0 ? (
            <View style={styles.emptyPeopleWrapper}>
              <Text style={styles.emptyPeopleText}>{t('noTransactionRecords')}</Text>
            </View>
          ) : (
            processedPeople.map((person) => (
              <View key={person.id} style={[styles.personCard, activePersonMenuId === person.id && { zIndex: 9999, elevation: 5 }]}>
                
                {/* Phần trái */}
                <TouchableOpacity 
                  style={styles.personCardLeft}
                  activeOpacity={0.7}
                  onPress={() => router.push({ pathname: '/person/[id]', params: { id: person.id, bookId: book.id } })}
                >
                  <View style={styles.avatarWrapper}>
                    <Ionicons name="person" size={18} color="#94a3b8" />
                  </View>
                  <View style={styles.personInfo}>
                    <View style={styles.personNameRow}>
                      <Text style={styles.personName}>{person.name}</Text>
                      {person.relationship ? (
                        <View style={styles.relationBadge}>
                          <Text style={styles.relationBadgeText}>{getRelationshipTranslation(person.relationship)}</Text>
                        </View>
                      ) : null}
                    </View>
                    {person.address ? (
                      <View style={styles.addressRow}>
                        <Ionicons name="location-outline" size={12} color="#94a3b8" style={{ marginRight: 2 }} />
                        <Text style={styles.addressText}>{person.address}</Text>
                      </View>
                    ) : null}
                  </View>
                </TouchableOpacity>

                {/* Phần phải */}
                <View style={styles.personCardRight}>
                  <TouchableOpacity 
                    style={styles.personMoreBtn}
                    onPress={() => setActivePersonMenuId(activePersonMenuId === person.id ? null : person.id)}
                  >
                    <Ionicons name="ellipsis-horizontal" size={14} color="#64748b" />
                  </TouchableOpacity>
                  <Text style={styles.personAmount}>
                    {formatCurrency(parseFloat(person.amount.replace(/\./g, '')))}
                  </Text>
                </View>

                {/* Dropdown Menu 3 chấm của Người gửi */}
                {activePersonMenuId === person.id && (
                  <View style={styles.personDropdownMenu}>
                    <TouchableOpacity 
                      style={styles.personDropdownItem}
                      onPress={() => {
                        setActivePersonMenuId(null);
                        router.push({ pathname: '/create-book', params: { mode: 'editPerson', personId: person.id, bookId: book.id } });
                      }}
                    >
                      <Image 
                        source={require('../../assets/images/icon/Component 63 – 8.png')} 
                        style={styles.personDropdownIcon}
                        resizeMode="contain"
                      />
                      <Text style={styles.personDropdownText}>{t('editLedger')}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={styles.personDropdownItem}
                      onPress={() => {
                        setActivePersonMenuId(null);
                        Alert.alert(t('deletePerson'), t('deletePersonConfirmDesc'), [
                          { text: t('cancel'), style: 'cancel' },
                          {
                            text: t('delete'),
                            style: 'destructive',
                            onPress: async () => {
                            try {
                              await deletePerson(person.id, book.id);
                            } catch (e) {
                              Alert.alert(t('error'), t('deletePersonError'));
                            }
                            }
                          }
                        ]);
                      }}
                    >
                      <Image 
                        source={require('../../assets/images/icon/Component 62 – 14.png')} 
                        style={styles.personDropdownIcon}
                        resizeMode="contain"
                      />
                      <Text style={[styles.personDropdownText, { color: '#ef4444' }]}>{t('delete')}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 8, height: 60 + insets.bottom }]}>
        {/* Nút Thêm người */}
        <TouchableOpacity 
          style={styles.addPersonBtn}
          activeOpacity={0.9}
          onPress={() => router.push({ pathname: '/create-book', params: { step: '5', bookId: book.id } })}
        >
          <Image
            source={require('../../assets/images/icon/Component 58 – 22.png')}
            style={[styles.btnIconImage, { tintColor: '#ffffff' }]}
            resizeMode="contain"
          />
          <Text style={styles.addPersonBtnText} numberOfLines={1}>{t('addPerson')}</Text>
        </TouchableOpacity>

        {/* Nút Nhập nhanh */}
        <TouchableOpacity style={styles.quickAddBtn} activeOpacity={0.8} onPress={() => router.push({ pathname: '/quick-add/[bookId]', params: { bookId: book.id } })}>
          <Image
            source={require('../../assets/images/icon/Component 56 – 16.png')}
            style={[styles.btnIconImage, { tintColor: '#4f46e5' }]}
            resizeMode="contain"
          />
          <Text style={styles.quickAddBtnText} numberOfLines={1}>{t('quickAdd')}</Text>
        </TouchableOpacity>

        {/* Nút Xuất file */}
        <TouchableOpacity 
          style={styles.exportBtn} 
          activeOpacity={0.8}
          onPress={() => router.push(`/export/${book.id}`)}
        >
          <Image
            source={require('../../assets/images/icon/Component 57 – 16.png')}
            style={[styles.btnIconImage, { tintColor: '#4f46e5' }]}
            resizeMode="contain"
          />
          <Text style={styles.exportBtnText} numberOfLines={1}>{t('exportFile')}</Text>
        </TouchableOpacity>
      </View>

      {/* Bottom Sheet Filter Modal */}
      <Modal
        visible={showFilterModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.filterSheet}>
            {/* Filter Header */}
            <View style={styles.filterHeader}>
              <Text style={styles.filterTitle}>{t('filterTitle')}</Text>
              <TouchableOpacity 
                style={styles.filterCloseBtn}
                onPress={() => setShowFilterModal(false)}
              >
                <Ionicons name="close" size={20} color="#0f172a" />
              </TouchableOpacity>
            </View>

            {/* Content */}
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Mối quan hệ */}
              <Text style={styles.filterSectionTitle}>{t('relationship').toUpperCase()}</Text>
              <View style={styles.filterGrid}>
                {['Tất cả', ...RELATIONSHIPS_FILTER].map((rel) => {
                  const isActive = tempRelation === rel;
                  return (
                    <TouchableOpacity
                      key={rel}
                      style={[
                        styles.filterBadgeBtn,
                        isActive ? styles.filterBadgeActive : styles.filterBadgeInactive
                      ]}
                      onPress={() => setTempRelation(rel)}
                    >
                      <Text style={[
                        styles.filterBadgeText,
                        isActive ? styles.filterBadgeTextActive : styles.filterBadgeTextInactive
                      ]}>
                        {getRelationshipTranslation(rel)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Sắp xếp */}
              <Text style={styles.filterSectionTitle}>{t('sortByLabel')}</Text>
              <View style={styles.filterGrid}>
                {SORT_OPTIONS.map((sort) => {
                  const isActive = tempSort === sort;
                  return (
                    <TouchableOpacity
                      key={sort}
                      style={[
                        styles.filterBadgeBtn,
                        isActive ? styles.filterBadgeActive : styles.filterBadgeInactive
                      ]}
                      onPress={() => setTempSort(sort)}
                    >
                      <Text style={[
                        styles.filterBadgeText,
                        isActive ? styles.filterBadgeTextActive : styles.filterBadgeTextInactive
                      ]}>
                        {getSortTranslation(sort)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            {/* Footer */}
            <View style={styles.filterFooter}>
              <TouchableOpacity 
                style={styles.filterResetBtn}
                onPress={handleResetFilter}
              >
                <Text style={styles.filterResetText}>{t('reset')}</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.filterApplyBtn}
                onPress={handleApplyFilter}
              >
                <Text style={styles.filterApplyText}>{t('apply')}</Text>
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
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 15,
    fontFamily: 'Quicksand-Medium',
    color: '#64748b',
    marginBottom: 20,
  },
  backHomeBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#4f46e5',
  },
  backHomeBtnText: {
    color: '#ffffff',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },

  // HEADER
  headerWrapper: {
    paddingBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    gap: 8,
  },
  circleHeaderBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 18,
    paddingHorizontal: 10,
    height: 36,
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0f172a',
    fontFamily: 'Quicksand-Medium',
    padding: 0,
  },
  filterInlineBtn: {
    padding: 4,
  },
  filterInlineIcon: {
    width: 16,
    height: 16,
  },

  // MENU 3 CHẤM CỦA SỔ
  bookDropdownMenu: {
    position: 'absolute',
    right: 16,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    width: 170,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 5,
    paddingVertical: 4,
    zIndex: 99999,
  },
  dropdownMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  menuItemIconImage: {
    width: 16,
    height: 16,
    marginRight: 10,
  },
  dropdownMenuItemText: {
    fontSize: 13.5,
    color: '#1e293b',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
  menuDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
  },

  // MAIN BODY
  scrollContent: {
    padding: 16,
    paddingBottom: 80,
  },

  // TÓM TẮT SỔ CARD
  summaryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
    marginBottom: 20,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryImageWrapper: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  summaryImage: {
    width: 44,
    height: 44,
  },
  summaryDetails: {
    flex: 1,
    gap: 4,
  },
  summaryTitle: {
    fontSize: 16,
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
  summaryDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 14,
  },
  summaryStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statBox: {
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
  statCount: {
    fontSize: 22,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },
  statTotal: {
    fontSize: 22,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },

  // DANH SÁCH NGƯỜI GỬI
  peopleListContainer: {
    gap: 12,
  },
  emptyPeopleWrapper: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyPeopleText: {
    fontSize: 14,
    color: '#94a3b8',
    fontFamily: 'Quicksand-Medium',
  },
  personCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
  },
  personCardLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  personInfo: {
    flex: 1,
    gap: 2,
  },
  personNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  personName: {
    fontSize: 14.5,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
    maxWidth: '70%',
  },
  relationBadge: {
    backgroundColor: '#e0e7ff',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  relationBadgeText: {
    fontSize: 10,
    color: '#4f46e5',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addressText: {
    fontSize: 12,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
    maxWidth: '90%',
  },
  personCardRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  personMoreBtn: {
    padding: 2,
  },
  personAmount: {
    fontSize: 14.5,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },

  // MENU 3 CHẤM CỦA NGƯỜI GỬI
  personDropdownMenu: {
    position: 'absolute',
    right: 12,
    top: 40,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    width: 120,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 4,
    paddingVertical: 4,
    zIndex: 99999,
  },
  personDropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  personDropdownIcon: {
    width: 14,
    height: 14,
    marginRight: 8,
  },
  personDropdownText: {
    fontSize: 12.5,
    color: '#334155',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },

  // BOTTOM ACTION BAR
  bottomBar: {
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
  },
  addPersonBtn: {
    flex: 0.38,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#4f46e5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addPersonBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  quickAddBtn: {
    flex: 0.3,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#e0e7ff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  quickAddBtnText: {
    color: '#4f46e5',
    fontSize: 13,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  exportBtn: {
    flex: 0.28,
    height: 40,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  exportBtnText: {
    color: '#4f46e5',
    fontSize: 13,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  btnIconImage: {
    width: 14,
    height: 14,
  },

  // BOTTOM SHEET FILTER MODAL
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  filterSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: height * 0.85,
  },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  filterTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },
  filterCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterSectionTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#94a3b8',
    letterSpacing: 1,
    marginTop: 10,
    marginBottom: 12,
  },
  filterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  filterBadgeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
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
  filterFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    gap: 12,
  },
  filterResetBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterResetText: {
    fontSize: 15,
    color: '#64748b',
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  filterApplyBtn: {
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
  filterApplyText: {
    fontSize: 15,
    color: '#ffffff',
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
});
