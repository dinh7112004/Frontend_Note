import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, ActivityIndicator, StatusBar, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useLanguage } from '../../context/LanguageContext';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export const DATE_FORMATS = [
  'dd/mm/yyyy',
  'mm/dd/yyyy',
  'yyyy/mm/dd',
  'yyyy/dd/mm',
];

// Hàm phân tích thông minh các định dạng ngày tháng đầu vào để trả về đối tượng Date chuẩn xác
export const parseFormattedDate = (dateStr: string): Date | null => {
  if (!dateStr) return null;
  
  // Nếu là ISO string chuẩn từ database (chứa chữ T hoặc Z)
  if (dateStr.includes('T') || dateStr.includes('Z')) {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) return d;
  }

  // Loại bỏ khoảng trắng thừa và split theo dấu gạch chéo / hoặc gạch ngang -
  const cleanStr = dateStr.trim();
  const parts = cleanStr.split(/[\/\-]/);
  if (parts.length !== 3) {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? null : d;
  }

  const p1 = parseInt(parts[0], 10);
  const p2 = parseInt(parts[1], 10);
  const p3 = parseInt(parts[2], 10);

  if (isNaN(p1) || isNaN(p2) || isNaN(p3)) return null;

  // 1. Trường hợp p1 là năm (độ dài 4 chữ số) -> Định dạng bắt đầu bằng năm: yyyy/mm/dd hoặc yyyy/dd/mm
  if (parts[0].length === 4) {
    const year = p1;
    if (p2 <= 12 && p3 <= 31) {
      // yyyy/mm/dd
      return new Date(year, p2 - 1, p3);
    } else if (p3 <= 12 && p2 <= 31) {
      // yyyy/dd/mm
      return new Date(year, p3 - 1, p2);
    }
    return new Date(year, 0, 1);
  }

  // 2. Trường hợp p3 là năm (độ dài 4 chữ số) -> Định dạng kết thúc bằng năm: dd/mm/yyyy hoặc mm/dd/yyyy
  if (parts[2].length === 4) {
    const year = p3;
    // Phân tích tháng và ngày dựa trên giá trị lớn hơn 12
    if (p2 > 12) {
      // mm/dd/yyyy (tháng p1, ngày p2)
      return new Date(year, p1 - 1, p2);
    }
    if (p1 > 12) {
      // dd/mm/yyyy (ngày p1, tháng p2)
      return new Date(year, p2 - 1, p1);
    }
    // Mặc định an toàn cho người dùng Việt Nam là dd/mm/yyyy
    return new Date(year, p2 - 1, p1);
  }

  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? null : d;
};

// Hàm định dạng ngày tháng đầu ra theo pattern được thiết lập
export const formatDateByPattern = (dateStrOrObj: string | Date | undefined, pattern: string) => {
  if (!dateStrOrObj) return '';
  
  let d: Date | null = null;
  if (dateStrOrObj instanceof Date) {
    d = dateStrOrObj;
  } else {
    d = parseFormattedDate(dateStrOrObj);
  }

  if (!d || isNaN(d.getTime())) {
    // Trả về chuỗi nguyên bản nếu không thể phân tích được
    return String(dateStrOrObj);
  }

  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = String(d.getFullYear());

  switch (pattern) {
    case 'mm/dd/yyyy':
      return `${month}/${day}/${year}`;
    case 'yyyy/mm/dd':
      return `${year}/${month}/${day}`;
    case 'yyyy/dd/mm':
      return `${year}/${day}/${month}`;
    case 'dd/mm/yyyy':
    default:
      return `${day}/${month}/${year}`;
  }
};

export default function DateFormatSettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { dateFormat, t, changeDateFormat, loading } = useLanguage();
  const [saving, setSaving] = useState(false);

  // Xử lý khi chọn định dạng ngày tháng mới
  const handleSelectFormat = async (format: string) => {
    if (saving) return;
    try {
      setSaving(true);
      await changeDateFormat(format);
      Alert.alert(t('success'), `${t('saveSuccess')}`);
      router.back();
    } catch (error) {
      Alert.alert(t('error'), t('updateDateFormatConfigError'));
    } finally {
      setSaving(false);
    }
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
          disabled={saving}
        >
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('dateFormat')}</Text>
        <View style={{ width: 36 }} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4f46e5" />
          <Text style={styles.loadingText}>{t('loading')}</Text>
        </View>
      ) : (
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.formatCard}>
            {DATE_FORMATS.map((format, index) => {
              const isSelected = dateFormat === format;
              return (
                <View key={format}>
                  <TouchableOpacity
                    style={styles.formatItem}
                    activeOpacity={0.8}
                    onPress={() => handleSelectFormat(format)}
                    disabled={saving}
                  >
                    <Text style={[
                      styles.formatText,
                      isSelected && styles.formatTextSelected
                    ]}>
                      {format}
                    </Text>
                    {isSelected && (
                      <Ionicons name="checkmark" size={20} color="#4f46e5" />
                    )}
                  </TouchableOpacity>
                  {index < DATE_FORMATS.length - 1 && (
                    <View style={styles.divider} />
                  )}
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}

      {saving && (
        <View style={styles.savingOverlay}>
          <ActivityIndicator size="small" color="#ffffff" style={{ marginBottom: 10 }} />
          <Text style={styles.savingText}>{t('savingSettings')}</Text>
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
    padding: 16,
  },
  formatCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  formatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  formatText: {
    fontSize: 15,
    color: '#334155',
    fontFamily: 'Quicksand-Medium',
  },
  formatTextSelected: {
    color: '#4f46e5',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
  },

  // LOADING
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 14,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
  },

  // SAVING OVERLAY
  savingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  savingText: {
    color: '#ffffff',
    fontSize: 14,
    fontFamily: 'Quicksand-Medium',
  },
});
