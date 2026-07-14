import React, { useState, useMemo } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, ScrollView, StatusBar, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useBooks } from '../../context/BookContext';
import { useLanguage } from '../../context/LanguageContext';
import { getCurrencySymbol } from '../settings/currency';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const RELATIONSHIP_OPTIONS = ['Gia đình', 'Họ hàng', 'Bạn bè', 'Hàng xóm', 'Đồng nghiệp', 'Khác'];

export default function PersonEditScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, language, currency } = useLanguage();
  
  // Nhận parameters từ màn hình trước
  const { mode, name, relationship, address, phoneNumber } = useLocalSearchParams<{
    mode?: 'add' | 'edit';
    name?: string;
    relationship?: string;
    address?: string;
    phoneNumber?: string;
  }>();

  const isEditMode = mode !== 'add';

  const { books, updatePerson, addPersonToBook, refreshBooks } = useBooks();

  const [saving, setSaving] = useState(false);
  const [showRelDropdown, setShowRelDropdown] = useState(false);
  const [showBookDropdown, setShowBookDropdown] = useState(false);

  const [form, setForm] = useState({
    name: name || '',
    address: address || '',
    relationship: relationship || 'Họ hàng',
    phoneNumber: phoneNumber || '',
    amount: '',
    notes: '',
    targetBookId: books.length > 0 ? books[0].id : '',
  });

  // Tìm tên cuốn sổ đang được chọn ở chế độ ADD
  const selectedBookName = useMemo(() => {
    const found = books.find(b => b.id === form.targetBookId);
    return found ? found.name : 'Chọn cuốn sổ...';
  }, [books, form.targetBookId]);

  // Tìm tất cả các bản ghi người này để cập nhật (chỉ dùng cho EDIT mode)
  const targetRecords = useMemo(() => {
    if (!isEditMode || !name) return [];
    const list: Array<{ personId: string; bookId: string }> = [];
    
    books.forEach((book) => {
      if (!book.people) return;
      book.people.forEach((p) => {
        const nameMatch = p.name.trim().toLowerCase() === name.trim().toLowerCase();
        const relMatch = !relationship || (p.relationship || '').trim().toLowerCase() === relationship.trim().toLowerCase();
        const addrMatch = !address || (p.address || '').trim().toLowerCase() === address.trim().toLowerCase();

        if (nameMatch && relMatch && addrMatch) {
          list.push({
            personId: p.id,
            bookId: book.id,
          });
        }
      });
    });

    return list;
  }, [books, name, relationship, address, isEditMode]);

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

  // Xử lý lưu lại
  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert(t('error'), t('errNameRequired'));
      return;
    }

    try {
      setSaving(true);

      if (isEditMode) {
        // CẬP NHẬT HỒ SƠ
        const promises = targetRecords.map((rec) => 
          updatePerson(rec.personId, rec.bookId, {
            name: form.name.trim(),
            address: form.address.trim(),
            relationship: form.relationship,
            phoneNumber: form.phoneNumber.trim(),
          })
        );

        await Promise.all(promises);
        await refreshBooks();
        Alert.alert(t('success'), t('saveSuccess'));
        
        // Quay lại màn hình chi tiết với params mới
        router.replace({
          pathname: '/person/detail',
          params: {
            name: form.name.trim(),
            relationship: form.relationship,
            address: form.address.trim(),
          }
        });
      } else {
        // THÊM MỚI HỒ SƠ VÀO CUỐN SỔ
        if (!form.targetBookId) {
          Alert.alert(t('error'), t('errLedgerRequired'));
          return;
        }
        if (!form.amount.trim()) {
          Alert.alert(t('error'), t('errAmountRequired'));
          return;
        }

        await addPersonToBook(form.targetBookId, {
          name: form.name.trim(),
          amount: form.amount.replace(/\./g, ''), // Xóa dấu phân tách nghìn
          address: form.address.trim(),
          relationship: form.relationship,
          phoneNumber: form.phoneNumber.trim(),
          notes: form.notes.trim(),
        });

        await refreshBooks();
        Alert.alert(t('success'), t('addSuccess'));
        router.back();
      }
    } catch (error: any) {
      Alert.alert(t('error'), error.message || t('saveError'));
    } finally {
      setSaving(false);
    }
  };

  // Định dạng hiển thị số tiền có dấu phân tách nghìn khi gõ
  const handleAmountChange = (text: string) => {
    const cleanText = text.replace(/[^0-9]/g, '');
    if (!cleanText) {
      setForm({ ...form, amount: '' });
      return;
    }
    const formatted = parseInt(cleanText, 10).toLocaleString('vi-VN');
    setForm({ ...form, amount: formatted });
  };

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
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isEditMode ? t('editPerson') : t('addTitle')}
        </Text>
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
        {/* HỌ VÀ TÊN */}
        <Text style={styles.formLabel}>{t('fullName').toUpperCase()} *</Text>
        <TextInput
          style={styles.formInput}
          placeholder={t('enterFullName')}
          placeholderTextColor="#94a3b8"
          value={form.name}
          onChangeText={(text) => setForm({ ...form, name: text })}
        />

        {/* CHỌN SỔ (Chỉ hiển thị ở chế độ THÊM MỚI) */}
        {!isEditMode && (
          <>
            <Text style={styles.formLabel}>{t('recordToLedger')}</Text>
            <TouchableOpacity
              style={styles.dropdownSelector}
              activeOpacity={0.8}
              onPress={() => {
                setShowBookDropdown(!showBookDropdown);
                setShowRelDropdown(false);
              }}
            >
              <Text style={styles.dropdownSelectorText}>{selectedBookName}</Text>
              <Ionicons 
                name={showBookDropdown ? 'chevron-up' : 'chevron-forward'} 
                size={18} 
                color="#64748b" 
              />
            </TouchableOpacity>

            {showBookDropdown && (
              <View style={styles.dropdownList}>
                {books.map((b) => (
                  <TouchableOpacity
                    key={b.id}
                    style={[
                      styles.dropdownItem,
                      form.targetBookId === b.id && styles.dropdownItemActive
                    ]}
                    activeOpacity={0.7}
                    onPress={() => {
                      setForm({ ...form, targetBookId: b.id });
                      setShowBookDropdown(false);
                    }}
                  >
                    <Text style={[
                      styles.dropdownItemText,
                      form.targetBookId === b.id && styles.dropdownItemTextActive
                    ]}>
                      {b.name} ({b.type === 'receive' ? t('received') : t('sent')})
                    </Text>
                    {form.targetBookId === b.id && (
                      <Ionicons name="checkmark" size={16} color="#4f46e5" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        )}

        {/* ĐỊA CHỈ */}
        <Text style={styles.formLabel}>{t('address').toUpperCase()}</Text>
        <TextInput
          style={styles.formInput}
          placeholder={t('enterAddress')}
          placeholderTextColor="#94a3b8"
          value={form.address}
          onChangeText={(text) => setForm({ ...form, address: text })}
        />

        {/* MỐI QUAN HỆ */}
        <Text style={styles.formLabel}>{t('relationship').toUpperCase()}</Text>
        <TouchableOpacity
          style={styles.dropdownSelector}
          activeOpacity={0.8}
          onPress={() => {
            setShowRelDropdown(!showRelDropdown);
            setShowBookDropdown(false);
          }}
        >
          <Text style={styles.dropdownSelectorText}>{getRelationshipTranslation(form.relationship)}</Text>
          <Ionicons 
            name={showRelDropdown ? 'chevron-up' : 'chevron-forward'} 
            size={18} 
            color="#64748b" 
          />
        </TouchableOpacity>

        {/* Dropdown danh sách lựa chọn mối quan hệ */}
        {showRelDropdown && (
          <View style={styles.dropdownList}>
            {RELATIONSHIP_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt}
                style={[
                  styles.dropdownItem,
                  form.relationship === opt && styles.dropdownItemActive
                ]}
                activeOpacity={0.7}
                onPress={() => {
                  setForm({ ...form, relationship: opt });
                  setShowRelDropdown(false);
                }}
              >
                <Text style={[
                  styles.dropdownItemText,
                  form.relationship === opt && styles.dropdownItemTextActive
                ]}>
                  {getRelationshipTranslation(opt)}
                </Text>
                {form.relationship === opt && (
                  <Ionicons name="checkmark" size={16} color="#4f46e5" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* SỐ TIỀN (Chỉ hiển thị ở chế độ THÊM MỚI) */}
        {!isEditMode && (
          <>
            <Text style={styles.formLabel}>
              {language === 'English' ? `AMOUNT (${getCurrencySymbol(currency)}) *` : `SỐ TIỀN (${getCurrencySymbol(currency)}) *`}
            </Text>
            <TextInput
              style={styles.formInput}
              placeholder={t('enterAmount')}
              placeholderTextColor="#94a3b8"
              keyboardType="numeric"
              value={form.amount}
              onChangeText={handleAmountChange}
            />
          </>
        )}

        {/* SỐ ĐIỆN THOẠI */}
        <Text style={styles.formLabel}>{t('phoneNumber').toUpperCase()}</Text>
        <TextInput
          style={styles.formInput}
          placeholder={t('enterPhoneNumber')}
          placeholderTextColor="#94a3b8"
          keyboardType="phone-pad"
          value={form.phoneNumber}
          onChangeText={(text) => setForm({ ...form, phoneNumber: text })}
        />

        {/* GHI CHÚ (Chỉ hiển thị ở chế độ THÊM MỚI) */}
        {!isEditMode && (
          <>
            <Text style={styles.formLabel}>{t('notes').toUpperCase()}</Text>
            <TextInput
              style={[styles.formInput, { height: 70, textAlignVertical: 'top', paddingTop: 10 }]}
              placeholder={t('enterNotes')}
              placeholderTextColor="#94a3b8"
              multiline={true}
              value={form.notes}
              onChangeText={(text) => setForm({ ...form, notes: text })}
            />
          </>
        )}

      </ScrollView>

      {/* Footer 2 nút Hủy và Lưu lại bằng nhau */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity
          style={styles.cancelBtn}
          activeOpacity={0.8}
          onPress={() => router.back()}
        >
          <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.7 }]}
          activeOpacity={0.8}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text style={styles.saveBtnText}>{t('save')}</Text>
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
    paddingBottom: 40,
  },

  // FORM INPUTS
  formLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#94a3b8',
    letterSpacing: 1,
    marginBottom: 8,
    marginTop: 18,
  },
  formInput: {
    backgroundColor: '#f1f5f9',
    borderRadius: 14,
    height: 48,
    paddingHorizontal: 16,
    fontSize: 14.5,
    color: '#0f172a',
    fontFamily: 'Quicksand-Medium',
  },

  // DROPDOWN SELECTOR (Ô chọn)
  dropdownSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f1f5f9',
    borderRadius: 14,
    height: 48,
    paddingHorizontal: 16,
  },
  dropdownSelectorText: {
    fontSize: 14.5,
    color: '#0f172a',
    fontFamily: 'Quicksand-Medium',
  },

  // DROPDOWN LIST (Khối danh sách xổ ra bên dưới)
  dropdownList: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 6,
    paddingHorizontal: 6,
    paddingVertical: 4,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  dropdownItemActive: {
    backgroundColor: '#f1f5f9',
  },
  dropdownItemText: {
    fontSize: 14,
    color: '#475569',
    fontFamily: 'Quicksand-Medium',
  },
  dropdownItemTextActive: {
    color: '#4f46e5',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },

  // FOOTER (2 NÚT BẰNG NHAU)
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
    borderColor: '#4f46e5',
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 15,
    color: '#4f46e5',
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  saveBtn: {
    flex: 1,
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
  saveBtnText: {
    fontSize: 15,
    color: '#ffffff',
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
});
