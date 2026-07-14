import React, { useState, useMemo } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, TextInput, FlatList, Modal, Alert, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useBooks, Person, Book } from '../../context/BookContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatDateByPattern } from '../settings/date-format';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

const RELATIONSHIP_FILTERS = ['All', 'Gia đình', 'Họ hàng', 'Bạn bè', 'Hàng xóm', 'Đồng nghiệp'];

interface GroupedPerson {
  name: string;
  relationship: string;
  address: string;
  phoneNumber: string;
  notes: string;
  // Danh sách các giao dịch (các lần qua lại)
  records: Array<{
    bookId: string;
    bookName: string;
    bookType: 'receive' | 'send';
    amount: string;
    date: string;
    personId: string;
  }>;
}

export default function ListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { books, addPersonToBook, refreshBooks, loading } = useBooks();
  const { t, dateFormat } = useLanguage();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');

  // Modal State
  const [historyModalVisible, setHistoryModalVisible] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<GroupedPerson | null>(null);

  // 1. Gộp nhóm những người gửi trùng tên + quan hệ + địa chỉ
  const uniquePeopleList = useMemo(() => {
    const map = new Map<string, GroupedPerson>();

    books.forEach((book) => {
      if (!book.people) return;
      book.people.forEach((p) => {
        // Tạo key gộp nhóm (chuẩn hóa tên, quan hệ, địa chỉ viết thường)
        const nameKey = p.name.trim();
        const relKey = (p.relationship || '').trim();
        const addrKey = (p.address || '').trim();
        
        // Key kết hợp
        const combinedKey = `${nameKey.toLowerCase()}_${relKey.toLowerCase()}_${addrKey.toLowerCase()}`;

        const record = {
          bookId: book.id,
          bookName: book.name,
          bookType: book.type,
          amount: p.amount,
          date: p.createdAt ? formatDateByPattern(p.createdAt, dateFormat) : formatDateByPattern(book.date, dateFormat),
          personId: p.id,
        };

        if (map.has(combinedKey)) {
          const existing = map.get(combinedKey)!;
          existing.records.push(record);
          // Cập nhật số điện thoại nếu bản ghi này có
          if (p.phoneNumber && !existing.phoneNumber) {
            existing.phoneNumber = p.phoneNumber;
          }
          if (p.notes && !existing.notes) {
            existing.notes = p.notes;
          }
        } else {
          map.set(combinedKey, {
            name: p.name,
            relationship: p.relationship || 'Khác',
            address: p.address || '',
            phoneNumber: p.phoneNumber || '',
            notes: p.notes || '',
            records: [record],
          });
        }
      });
    });

    return Array.from(map.values());
  }, [books]);

  // Helper dịch mối quan hệ lưu ở DB sang đa ngôn ngữ
  const getRelationshipTranslation = (rel: string) => {
    if (!rel) return t('other');
    const cleanRel = rel.trim();
    if (cleanRel === 'Gia đình') return t('family');
    if (cleanRel === 'Họ hàng') return t('relatives');
    if (cleanRel === 'Bạn bè') return t('friends');
    if (cleanRel === 'Hàng xóm') return t('neighbors');
    if (cleanRel === 'Đồng nghiệp') return t('colleagues');
    return cleanRel; // Trả về nguyên bản nếu không khớp
  };

  // 2. Lọc danh sách theo ô tìm kiếm và badge filter
  const filteredPeople = useMemo(() => {
    return uniquePeopleList.filter((p) => {
      const matchesSearch = 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.relationship.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesFilter = 
        selectedFilter === 'All' || 
        p.relationship.toLowerCase() === selectedFilter.toLowerCase();

      return matchesSearch && matchesFilter;
    });
  }, [uniquePeopleList, searchQuery, selectedFilter]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.headerTitle}>{t('listTitle')}</Text>
        <TouchableOpacity 
          style={styles.addButton} 
          activeOpacity={0.8}
          onPress={() => {
            router.push({
              pathname: '/person/edit',
              params: {
                mode: 'add'
              }
            });
          }}
        >
          <Ionicons name="add" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {uniquePeopleList.length === 0 ? (
        /* MÀN HÌNH TRỐNG: Chưa có người nào */
        <View style={styles.emptyContainer}>
          <Image 
            source={require('../../assets/images/image/empty - Danh sach.png')} 
            style={styles.emptyImage}
            resizeMode="contain"
          />
          <Text style={styles.emptyTitle}>{t('noPeople')}</Text>
          <Text style={styles.emptySubtitle}>
            {t('noPeopleDesc')}
          </Text>
        </View>
      ) : (
        /* DANH SÁCH NGƯỜI GỬI */
        <View style={{ flex: 1 }}>
          {/* Ô Tìm Kiếm */}
          <View style={styles.searchSection}>
            <View style={styles.searchContainer}>
              <Ionicons name="search-outline" size={20} color="#94a3b8" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder={t('searchPlaceholder')}
                placeholderTextColor="#94a3b8"
                value={searchQuery}
                onChangeText={setSearchQuery}
                clearButtonMode="while-editing"
              />
            </View>
          </View>

          {/* Bộ Lọc Ngang */}
          <View style={styles.filterSection}>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterScrollContent}
            >
              {RELATIONSHIP_FILTERS.map((filter) => {
                const isActive = selectedFilter === filter;
                let filterLabel = '';
                if (filter === 'All') filterLabel = t('all');
                else if (filter === 'Gia đình') filterLabel = t('family');
                else if (filter === 'Họ hàng') filterLabel = t('relatives');
                else if (filter === 'Bạn bè') filterLabel = t('friends');
                else if (filter === 'Hàng xóm') filterLabel = t('neighbors');
                else if (filter === 'Đồng nghiệp') filterLabel = t('colleagues');
                else filterLabel = filter;

                return (
                  <TouchableOpacity
                    key={filter}
                    style={[
                      styles.filterBadge,
                      isActive ? styles.filterBadgeActive : styles.filterBadgeInactive
                    ]}
                    activeOpacity={0.8}
                    onPress={() => setSelectedFilter(filter)}
                  >
                    <Text style={[
                      styles.filterBadgeText,
                      isActive ? styles.filterBadgeTextActive : styles.filterBadgeTextInactive
                    ]}>
                      {filterLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* List Danh Sách */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#4f46e5" />
            </View>
          ) : filteredPeople.length === 0 ? (
            <View style={styles.emptySearchContainer}>
              <Text style={styles.emptySearchText}>{t('noPeople')}</Text>
            </View>
          ) : (
            <FlatList
              data={filteredPeople}
              keyExtractor={(item, index) => index.toString()}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.personCard}
                  activeOpacity={0.7}
                  onPress={() => {
                    router.push({
                      pathname: '/person/detail',
                      params: {
                        name: item.name,
                        relationship: item.relationship,
                        address: item.address
                      }
                    });
                  }}
                >
                  {/* Avatar Tròn Xám */}
                  <View style={styles.avatarWrapper}>
                    <Image 
                      source={require('../../assets/images/icon/Component 56 – 16.png')} 
                      style={styles.avatarIcon}
                      resizeMode="contain"
                    />
                  </View>

                  {/* Thông tin ở giữa */}
                  <View style={styles.personInfo}>
                    <View style={styles.nameRow}>
                      <Text style={styles.personName} numberOfLines={1}>{item.name}</Text>
                      <View style={styles.relBadge}>
                        <Text style={styles.relBadgeText}>{getRelationshipTranslation(item.relationship)}</Text>
                      </View>
                    </View>
                    
                    {/* Địa chỉ */}
                    <View style={styles.addressRow}>
                      <Image 
                        source={require('../../assets/images/icon/Component 50 – 10.png')} 
                        style={styles.mapIcon} 
                        resizeMode="contain"
                      />
                      <Text style={styles.addressText} numberOfLines={1}>
                        {item.address || t('noAddress')}
                      </Text>
                    </View>
                  </View>

                  {/* Số lần qua lại + Chevron ở bên phải */}
                  <View style={styles.cardRight}>
                    <Text style={styles.visitText}>
                      {item.records.length} {t('visitCount')}
                    </Text>
                    <Ionicons name="chevron-forward" size={14} color="#cbd5e1" style={{ marginLeft: 4 }} />
                  </View>
                </TouchableOpacity>
              )}
            />
          )}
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
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#4f46e5',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // MÀN HÌNH TRỐNG
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingBottom: 150,
    backgroundColor: '#ffffff',
  },
  emptyImage: {
    width: 160,
    height: 160,
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
    textAlign: 'center',
    lineHeight: 20,
  },

  // Ô TÌM KIẾM
  searchSection: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0f172a',
    fontFamily: 'Quicksand-Medium',
    paddingVertical: 0,
  },

  // BỘ LỌC NGANG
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
    paddingHorizontal: 14,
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

  // LIST NGƯỜI GỬI
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  personCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  avatarWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarIcon: {
    width: 24,
    height: 24,
  },
  personInfo: {
    flex: 1,
    justifyContent: 'center',
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  personName: {
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
    maxWidth: '65%',
  },
  relBadge: {
    backgroundColor: '#e0e7ff',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  relBadgeText: {
    fontSize: 11,
    color: '#4f46e5',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mapIcon: {
    width: 14,
    height: 14,
  },
  addressText: {
    fontSize: 12.5,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
    maxWidth: '90%',
  },
  cardRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  visitText: {
    fontSize: 12,
    color: '#94a3b8',
    fontFamily: 'Quicksand-Medium',
  },

  // LOADING
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptySearchContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptySearchText: {
    fontSize: 14,
    color: '#94a3b8',
    fontFamily: 'Quicksand-Medium',
  },
});
