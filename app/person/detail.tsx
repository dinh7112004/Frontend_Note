import React, { useMemo, useState, useRef } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, StatusBar, Dimensions, Alert, Modal, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useBooks } from '../../context/BookContext';
import { useLanguage } from '../../context/LanguageContext';
import { getCurrencySymbol } from '../settings/currency';
import { formatDateByPattern } from '../settings/date-format';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

export default function PersonDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { name, relationship, address } = useLocalSearchParams<{ name: string; relationship: string; address: string }>();
  const { books, deletePerson, refreshBooks } = useBooks();
  const { t, currency, dateFormat, hideAmount } = useLanguage();

  // Menu dropdown option state
  const [menuVisible, setMenuVisible] = useState(false);

  // Tìm tất cả các giao dịch của người này từ tất cả các cuốn sổ
  const personGroupData = useMemo(() => {
    if (!name) return null;

    const records: Array<{
      bookId: string;
      bookName: string;
      bookType: 'receive' | 'send';
      amount: string;
      date: string;
      personId: string;
    }> = [];

    let phoneNumber = '';
    let notes = '';

    books.forEach((book) => {
      if (!book.people) return;
      book.people.forEach((p) => {
        const nameMatch = p.name.trim().toLowerCase() === name.trim().toLowerCase();
        const relMatch = !relationship || (p.relationship || '').trim().toLowerCase() === relationship.trim().toLowerCase();
        const addrMatch = !address || (p.address || '').trim().toLowerCase() === address.trim().toLowerCase();

        if (nameMatch && relMatch && addrMatch) {
          records.push({
            bookId: book.id,
            bookName: book.name,
            bookType: book.type,
            amount: p.amount,
            date: p.createdAt ? formatDateByPattern(p.createdAt, dateFormat) : formatDateByPattern(book.date, dateFormat),
            personId: p.id,
          });

          if (p.phoneNumber && !phoneNumber) {
            phoneNumber = p.phoneNumber;
          }
          if (p.notes && !notes) {
            notes = p.notes;
          }
        }
      });
    });

    return {
      name,
      relationship: relationship || 'Khác',
      address: address || '',
      phoneNumber,
      notes,
      records,
    };
  }, [books, name, relationship, address]);

  // Helper dịch mối quan hệ sang đa ngôn ngữ
  const getRelationshipTranslation = (rel: string) => {
    if (!rel) return t('other');
    const cleanRel = rel.trim();
    if (cleanRel === 'Gia đình') return t('family');
    if (cleanRel === 'Họ hàng') return t('relatives');
    if (cleanRel === 'Bạn bè') return t('friends');
    if (cleanRel === 'Hàng xóm') return t('neighbors');
    if (cleanRel === 'Đồng nghiệp') return t('colleagues');
    return cleanRel;
  };

  if (!personGroupData) {
    return (
      <SafeAreaView style={styles.errorContainer}>
        <Text style={styles.errorText}>No profile found.</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>{t('cancel')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // Thực hiện xóa người này khỏi tất cả các cuốn sổ
  const handleDeletePerson = () => {
    Alert.alert(
      t('deletePersonConfirm'),
      t('deletePersonDesc'),
      [
        { text: t('cancel'), style: 'cancel' },
        { 
          text: t('delete'), 
          style: 'destructive',
          onPress: async () => {
            try {
              const promises = personGroupData.records.map((rec) => 
                deletePerson(rec.personId, rec.bookId)
              );
              await Promise.all(promises);
              await refreshBooks();
              router.back();
              Alert.alert(t('success'), t('profileDeletedSuccess'));
            } catch (e) {
              Alert.alert(t('error'), t('deleteProfileError'));
            }
          }
        }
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
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('detailTitle')}</Text>
        <TouchableOpacity 
          style={styles.moreButton} 
          activeOpacity={0.8}
          onPress={() => setMenuVisible(!menuVisible)}
        >
          <Ionicons name="ellipsis-horizontal" size={20} color="#0f172a" />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* KHỐI THÔNG TIN */}
        <Text style={styles.sectionHeader}>{t('infoSection')}</Text>
        <View style={styles.infoCard}>
          {/* Tên */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t('fullName')}</Text>
            <Text style={styles.infoValueBold}>{personGroupData.name}</Text>
          </View>
          <View style={styles.dashedDivider} />

          {/* Địa chỉ */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t('address')}</Text>
            <Text style={styles.infoValue}>{personGroupData.address || '—'}</Text>
          </View>
          <View style={styles.dashedDivider} />

          {/* Mối quan hệ */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t('relationship')}</Text>
            <Text style={styles.infoValue}>{getRelationshipTranslation(personGroupData.relationship)}</Text>
          </View>
          <View style={styles.dashedDivider} />

          {/* Số điện thoại */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t('phoneNumber')}</Text>
            <Text style={styles.infoValue}>{personGroupData.phoneNumber || '—'}</Text>
          </View>
        </View>

        {/* KHỐI LỊCH SỬ QUA LẠI */}
        <Text style={[styles.sectionHeader, { marginTop: 24 }]}>{t('history').toUpperCase()}</Text>

        {personGroupData.records.length === 0 ? (
          <View style={styles.emptyHistoryCard}>
            <Text style={styles.emptyHistoryText}>{t('noHistory')}</Text>
          </View>
        ) : (
          personGroupData.records.map((rec, index) => {
            const isReceive = rec.bookType === 'receive';
            return (
              <View key={rec.personId || index} style={styles.historyCard}>
                <View style={styles.historyLeft}>
                  <Text style={styles.historyBookName}>{rec.bookName}</Text>
                  <View style={styles.badgeRow}>
                    <View style={[
                      styles.typeBadge, 
                      isReceive ? styles.badgeReceive : styles.badgeSend
                    ]}>
                      <Text style={[
                        styles.badgeText, 
                        isReceive ? styles.badgeTextReceive : styles.badgeTextSend
                      ]}>
                        {isReceive ? t('receiveMoneyLedger') : t('sendMoneyLedger')}
                      </Text>
                    </View>
                    <View style={styles.dateBadge}>
                      <Text style={styles.dateBadgeText}>{rec.date}</Text>
                    </View>
                  </View>
                </View>
                <Text style={[
                  styles.historyAmount, 
                  isReceive ? styles.amountReceive : styles.amountSend
                ]}>
                  {hideAmount ? '•••••' : `${parseInt(rec.amount.replace(/\./g, ''), 10).toLocaleString('vi-VN')} ${getCurrencySymbol(currency)}`}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* DROPDOWN MENU TÙY CHỌN (CHỈNH SỬA / XÓA) */}
      {menuVisible && (
        <Modal
          visible={menuVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setMenuVisible(false)}
        >
          <Pressable style={styles.menuOverlay} onPress={() => setMenuVisible(false)}>
            <View style={[styles.menuDropdown, { top: insets.top + 45 }]}>
              {/* Lựa chọn 1: Chỉnh sửa */}
              <TouchableOpacity 
                style={styles.menuItem} 
                activeOpacity={0.8}
                onPress={() => {
                  setMenuVisible(false);
                  router.push({
                    pathname: '/person/edit',
                    params: {
                      name: personGroupData.name,
                      relationship: personGroupData.relationship,
                      address: personGroupData.address,
                      phoneNumber: personGroupData.phoneNumber,
                    }
                  });
                }}
              >
                <Image 
                  source={require('../../assets/images/icon/Component 63 – 8.png')} 
                  style={styles.menuIcon} 
                  resizeMode="contain" 
                />
                <Text style={styles.menuItemText}>{t('editPerson')}</Text>
              </TouchableOpacity>

              <View style={styles.menuItemDivider} />

              {/* Lựa chọn 2: Xóa */}
              <TouchableOpacity 
                style={styles.menuItem} 
                activeOpacity={0.8}
                onPress={() => {
                  setMenuVisible(false);
                  handleDeletePerson();
                }}
              >
                <Image 
                  source={require('../../assets/images/icon/Component 62 – 14.png')} 
                  style={styles.menuIcon} 
                  resizeMode="contain" 
                />
                <Text style={styles.menuItemTextRed}>{t('delete')}</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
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
  errorContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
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
  backBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#4f46e5',
  },
  backBtnText: {
    color: '#ffffff',
    fontFamily: 'Quicksand-Bold',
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
  moreButton: {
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
    paddingBottom: 40,
  },

  // SECTION HEADER
  sectionHeader: {
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#94a3b8',
    letterSpacing: 1,
    marginBottom: 10,
    paddingLeft: 4,
  },

  // INFO CARD
  infoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 20,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.01,
    shadowRadius: 4,
    elevation: 1,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  infoLabel: {
    fontSize: 14,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
  },
  infoValue: {
    fontSize: 14,
    color: '#1e293b',
    fontFamily: 'Quicksand-Medium',
    maxWidth: '70%',
    textAlign: 'right',
  },
  infoValueBold: {
    fontSize: 14.5,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
    maxWidth: '70%',
    textAlign: 'right',
  },
  dashedDivider: {
    height: 1,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
  },

  // HISTORY ROW CARDS
  emptyHistoryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyHistoryText: {
    fontSize: 13.5,
    color: '#94a3b8',
    fontFamily: 'Quicksand-Medium',
  },
  historyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.01,
    shadowRadius: 4,
    elevation: 1,
  },
  historyLeft: {
    flex: 1,
    gap: 8,
  },
  historyBookName: {
    fontSize: 14.5,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#1e293b',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typeBadge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeReceive: {
    backgroundColor: '#ecfdf5',
  },
  badgeSend: {
    backgroundColor: '#fef2f2',
  },
  badgeText: {
    fontSize: 11,
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
  badgeTextReceive: {
    color: '#10b981',
  },
  badgeTextSend: {
    color: '#ef4444',
  },
  dateBadge: {
    backgroundColor: '#f1f5f9',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  dateBadgeText: {
    fontSize: 11,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
  },
  historyAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  amountReceive: {
    color: '#10b981',
  },
  amountSend: {
    color: '#ef4444',
  },

  // DROPDOWN POPUP MENU
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
  },
  menuDropdown: {
    position: 'absolute',
    right: 20,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    width: 140,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    paddingVertical: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  menuIcon: {
    width: 16,
    height: 16,
    marginRight: 10,
  },
  menuItemText: {
    fontSize: 13.5,
    color: '#1e293b',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
  menuItemTextRed: {
    fontSize: 13.5,
    color: '#ef4444',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
  menuItemDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
  },
});
