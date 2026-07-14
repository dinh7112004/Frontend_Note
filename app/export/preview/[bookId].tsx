import React, { useMemo, useRef } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, Dimensions, StatusBar, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useBooks } from '../../../context/BookContext';
import { useLanguage } from '../../../context/LanguageContext';
import { getCurrencySymbol } from '../../settings/currency';
import { formatDateByPattern } from '../../settings/date-format';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { captureRef } from 'react-native-view-shot';

const { width } = Dimensions.get('window');

const FORMAT_DETAILS: Record<string, { labelKey: 'formatImage' | 'cancel'; bg: string; icon: any }> = {
  excel: { labelKey: 'cancel', bg: '#ecfdf5', icon: require('../../../assets/images/icon/Component 66 – 21.png') },
  pdf: { labelKey: 'cancel', bg: '#fff1f2', icon: require('../../../assets/images/icon/Component 67 – 14.png') },
  image: { labelKey: 'formatImage', bg: '#ede9fe', icon: require('../../../assets/images/icon/Component 68 – 29.png') },
};

// Chiều rộng cố định cho từng cột trong chế độ xem trước cuộn ngang
const COLUMN_WIDTHS: Record<string, number> = {
  stt: 40,
  name: 140, // Tăng nhẹ để chứa cả tên và quan hệ ở dưới
  address: 130,
  phone: 110,
  date: 100,
  notes: 140,
  amount: 100,
};

export default function ExportPreviewScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { bookId, format, columns } = useLocalSearchParams<{ bookId: string; format: string; columns: string }>();
  const { books } = useBooks();
  const { t, currency, dateFormat } = useLanguage();

  const viewShotRef = useRef<View>(null);

  // Tìm cuốn sổ hiện tại
  const book = useMemo(() => books.find((b) => b.id === bookId), [books, bookId]);

  // Parse danh sách cột được chọn từ query params
  const selectedColumns = useMemo(() => {
    try {
      return columns ? JSON.parse(columns) as string[] : ['name', 'address', 'amount', 'relationship'];
    } catch (e) {
      return ['name', 'address', 'amount', 'relationship'];
    }
  }, [columns]);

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

  const formatKey = (format || 'excel').toLowerCase();
  const formatInfo = FORMAT_DETAILS[formatKey] || FORMAT_DETAILS.excel;

  // Tính tổng số tiền và số người gửi
  const totalAmount = useMemo(() => {
    if (!book.people) return 0;
    return book.people.reduce((sum, p) => {
      const cleanAmount = parseFloat(p.amount.replace(/\./g, '')) || 0;
      return sum + cleanAmount;
    }, 0);
  }, [book.people]);

  const peopleCount = book.people ? book.people.length : 0;

  // Lấy tối đa 5 người đầu tiên để hiển thị xem trước
  const previewPeople = useMemo(() => {
    if (!book.people) return [];
    return book.people.slice(0, 5);
  }, [book.people]);

  // Helper dịch nhãn cột
  const getColumnLabel = (colId: string) => {
    if (colId === 'name') return t('fullName');
    if (colId === 'address') return t('address');
    if (colId === 'amount') return t('amountOnlyLabel');
    if (colId === 'relationship') return t('relationship');
    if (colId === 'phone') return t('phoneNumber');
    if (colId === 'date') return t('dateLabel');
    if (colId === 'notes') return t('notes');
    return colId;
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

  // Thực hiện xuất file thật và chia sẻ
  const handleDownload = async () => {
    try {
      if (formatKey === 'excel') {
        // Sinh nội dung file CSV có UTF-8 BOM
        const headerRow = ['STT', ...selectedColumns.map(col => getColumnLabel(col))].join(',');
        
        const dataRows = (book.people || []).map((person, idx) => {
          const row = [String(idx + 1)];
          selectedColumns.forEach(col => {
            if (col === 'name') row.push(`"${person.name.replace(/"/g, '""')}"`);
            else if (col === 'address') row.push(`"${(person.address || '').replace(/"/g, '""')}"`);
            else if (col === 'amount') row.push(`"${parseFloat(person.amount.replace(/\./g, ''))} ${getCurrencySymbol(currency)}"`);
            else if (col === 'relationship') row.push(`"${getRelationshipTranslation(person.relationship || '').replace(/"/g, '""')}"`);
            else if (col === 'phone') row.push(`"${(person.phoneNumber || '').replace(/"/g, '""')}"`);
            else if (col === 'date') {
              const d = person.createdAt ? formatDateByPattern(person.createdAt, dateFormat) : formatDateByPattern(book.date, dateFormat);
              row.push(`"${d}"`);
            }
            else if (col === 'notes') row.push(`"${(person.notes || '').replace(/"/g, '""')}"`);
          });
          return row.join(',');
        });

        const csvContent = '\uFEFF' + [headerRow, ...dataRows].join('\n');
        
        // Lưu và chia sẻ file .csv
        const cleanName = book.name.replace(/[^a-zA-Z0-9]/g, '_');
        const filename = `${FileSystem.documentDirectory}${cleanName}_export.csv`;
        
        await FileSystem.writeAsStringAsync(filename, csvContent, { encoding: FileSystem.EncodingType.UTF8 });
        
        if (await Sharing.isAvailableAsync()) {
          const dialogTitle = formatKey === 'excel' ? 'Save Excel file' : 'Save File';
          await Sharing.shareAsync(filename, { mimeType: 'text/csv', dialogTitle });
        } else {
          Alert.alert(t('error'), t('shareNotSupported'));
        }

      } else if (formatKey === 'pdf') {
        // Lọc cột dọc độc lập của PDF (gộp Quan hệ vào trong cột Tên người)
        const pdfColumns = selectedColumns.filter(col => col !== 'relationship');

        // Sinh file PDF bằng expo-print
        const htmlContent = `
          <html>
            <head>
              <meta charset="utf-8">
              <style>
                body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 20px; color: #1e293b; }
                h1 { text-align: center; color: #4f46e5; margin-bottom: 4px; }
                .meta { text-align: center; color: #64748b; margin-bottom: 24px; font-size: 14px; }
                table { width: 100%; border-collapse: collapse; margin-top: 10px; }
                th, td { border: 1px solid #e2e8f0; padding: 10px; text-align: left; font-size: 12px; }
                th { background-color: #f8fafc; color: #475569; font-weight: bold; }
                .amount { text-align: right; font-weight: bold; color: #10b981; }
                .footer-summary { margin-top: 30px; border-top: 2px solid #e2e8f0; padding-top: 15px; text-align: right; }
                .footer-summary p { margin: 4px 0; font-size: 13px; color: #334155; }
              </style>
            </head>
            <body>
              <h1>${t('reportLedger')}: ${book.name.toUpperCase()}</h1>
              <div class="meta">
                ${t('exportDateLabel')}: ${new Date().toLocaleDateString('vi-VN')} | ${t('totalRowsCount').replace('{count}', String(peopleCount))}
              </div>
              <table>
                <thead>
                  <tr>
                    <th style="width: 40px;">STT</th>
                    ${pdfColumns.map(col => {
                      if (col === 'name' && selectedColumns.includes('relationship')) {
                        return `<th>${t('fullName')}<br/><span style="font-size: 10px; color: #64748b; font-weight: normal;">${t('relationship')}</span></th>`;
                      }
                      return `<th>${getColumnLabel(col)}</th>`;
                    }).join('')}
                  </tr>
                </thead>
                <tbody>
                  ${(book.people || []).map((person, idx) => `
                    <tr>
                      <td>${idx + 1}</td>
                      ${pdfColumns.map(col => {
                        if (col === 'name') {
                          let cell = `<td><b>${person.name}</b>`;
                          if (selectedColumns.includes('relationship') && person.relationship) {
                            cell += `<br/><span style="font-size: 10px; color: #64748b; font-weight: normal;">${getRelationshipTranslation(person.relationship)}</span>`;
                          }
                          cell += `</td>`;
                          return cell;
                        }
                        if (col === 'address') return `<td>${person.address || '—'}</td>`;
                        if (col === 'amount') return `<td class="amount">${parseFloat(person.amount.replace(/\./g, '')).toLocaleString('vi-VN')} ${getCurrencySymbol(currency)}</td>`;
                        if (col === 'phone') return `<td>${person.phoneNumber || '—'}</td>`;
                        if (col === 'date') {
                          const d = person.createdAt ? formatDateByPattern(person.createdAt, dateFormat) : formatDateByPattern(book.date, dateFormat);
                          return `<td>${d}</td>`;
                        }
                        if (col === 'notes') return `<td>${person.notes || '—'}</td>`;
                        return '<td>—</td>';
                      }).join('')}
                    </tr>
                  `).join('')}
                </tbody>
              </table>
              <div class="footer-summary">
                <p><b>${t('totalPeople')}:</b> ${peopleCount}</p>
                <p><b>${book.type === 'receive' ? t('totalReceived') : t('totalSent')}:</b> <span style="color: #10b981; font-weight: bold;">${totalAmount.toLocaleString('vi-VN')} ${getCurrencySymbol(currency)}</span></p>
              </div>
            </body>
          </html>
        `;

        const { uri } = await Print.printToFileAsync({ html: htmlContent });
        
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Save PDF file' });
        } else {
          Alert.alert(t('error'), t('shareNotSupported'));
        }

      } else if (formatKey === 'image') {
        // Chụp trực tiếp ViewShot của View ẩn để ra hình ảnh chuẩn xác
        if (viewShotRef.current) {
          const uri = await captureRef(viewShotRef, {
            format: 'png',
            quality: 0.9,
          });

          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Save Image' });
          } else {
            Alert.alert(t('error'), t('shareNotSupported'));
          }
        } else {
          Alert.alert(t('error'), t('captureViewError'));
        }
      }
    } catch (error) {
      Alert.alert(t('error'), t('exportError'));
    }
  };

  const isEn = t('all') === 'All';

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
        <Text style={styles.headerTitle}>{t('previewFile')}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
      >
        {/* Card Tóm tắt file ở trên cùng */}
        <View style={styles.fileSummaryCard}>
          <View style={[styles.fileIconWrapper, { backgroundColor: formatInfo.bg }]}>
            <Image source={formatInfo.icon} style={styles.fileIcon} resizeMode="contain" />
          </View>
          <View style={styles.fileDetails}>
            <Text style={styles.fileBookName}>{book.name}</Text>
            <Text style={styles.fileMetaText}>
              {formatKey === 'image' ? t('formatImage') : (formatKey === 'pdf' ? 'PDF' : 'Excel')}  •  {t('totalRowsCount').replace('{count}', String(peopleCount))}
            </Text>
          </View>
          <Text style={styles.fileTotalAmount}>
            {totalAmount.toLocaleString('vi-VN')}đ
          </Text>
        </View>

        {/* Bảng xem trước dữ liệu mẫu (CÓ CUỘN NGANG VÀ CỘT ĐỘNG CHUẨN XÁC) */}
        <View style={styles.previewTableOuter}>
          <ScrollView horizontal showsHorizontalScrollIndicator={true} contentContainerStyle={styles.tableScrollViewContent}>
            <View style={styles.previewTableContainer}>
              {/* Table Header */}
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.headerCol, { width: COLUMN_WIDTHS.stt }]}>STT</Text>
                {selectedColumns.includes('name') && (
                  <View style={{ width: COLUMN_WIDTHS.name, justifyContent: 'center' }}>
                    <Text style={styles.headerCol}>{t('fullName')}</Text>
                    {selectedColumns.includes('relationship') && (
                      <Text style={styles.headerColSub}>{t('relationship')}</Text>
                    )}
                  </View>
                )}
                {selectedColumns.includes('address') && (
                  <Text style={[styles.headerCol, { width: COLUMN_WIDTHS.address }]}>{t('address')}</Text>
                )}
                {selectedColumns.includes('phone') && (
                  <Text style={[styles.headerCol, { width: COLUMN_WIDTHS.phone }]}>{t('phoneNumber')}</Text>
                )}
                {selectedColumns.includes('date') && (
                  <Text style={[styles.headerCol, { width: COLUMN_WIDTHS.date }]}>{t('dateLabel')}</Text>
                )}
                {selectedColumns.includes('notes') && (
                  <Text style={[styles.headerCol, { width: COLUMN_WIDTHS.notes }]}>{t('notes')}</Text>
                )}
                {selectedColumns.includes('amount') && (
                  <Text style={[styles.headerCol, { width: COLUMN_WIDTHS.amount, textAlign: 'right' }]}>{t('amountOnlyLabel')}</Text>
                )}
              </View>

              {/* Table Rows (Hiển thị tối đa 5 người) */}
              {previewPeople.length === 0 ? (
                <View style={styles.emptyTableWrapper}>
                  <Text style={styles.emptyTableText}>{t('noTransactionRecords')}</Text>
                </View>
              ) : (
                previewPeople.map((person, index) => (
                  <View key={person.id || index} style={styles.tableDataRow}>
                    {/* STT */}
                    <Text style={[styles.dataCol, { width: COLUMN_WIDTHS.stt }]}>{index + 1}</Text>
                    
                    {/* Tên người + Quan hệ gộp ở dưới */}
                    {selectedColumns.includes('name') && (
                      <View style={{ width: COLUMN_WIDTHS.name, justifyContent: 'center' }}>
                        <Text style={[styles.dataCol, { fontWeight: 'bold', color: '#0f172a' }]} numberOfLines={1}>
                          {person.name}
                        </Text>
                        {selectedColumns.includes('relationship') && person.relationship && (
                          <Text style={styles.dataRelText} numberOfLines={1}>
                            {getRelationshipTranslation(person.relationship)}
                          </Text>
                        )}
                      </View>
                    )}

                    {/* Địa chỉ */}
                    {selectedColumns.includes('address') && (
                      <Text style={[styles.dataCol, { width: COLUMN_WIDTHS.address, color: '#64748b' }]} numberOfLines={1}>
                        {person.address || '—'}
                      </Text>
                    )}

                    {/* Số điện thoại */}
                    {selectedColumns.includes('phone') && (
                      <Text style={[styles.dataCol, { width: COLUMN_WIDTHS.phone, color: '#64748b' }]} numberOfLines={1}>
                        {person.phoneNumber || '—'}
                      </Text>
                    )}

                    {/* Ngày ghi */}
                    {selectedColumns.includes('date') && (
                      <Text style={[styles.dataCol, { width: COLUMN_WIDTHS.date, color: '#64748b' }]} numberOfLines={1}>
                        {person.createdAt ? formatDateByPattern(person.createdAt, dateFormat) : formatDateByPattern(book.date, dateFormat)}
                      </Text>
                    )}

                    {/* Ghi chú */}
                    {selectedColumns.includes('notes') && (
                      <Text style={[styles.dataCol, { width: COLUMN_WIDTHS.notes, color: '#64748b' }]} numberOfLines={1}>
                        {person.notes || '—'}
                      </Text>
                    )}

                    {/* Số tiền */}
                    {selectedColumns.includes('amount') && (
                      <Text style={[styles.dataCol, { width: COLUMN_WIDTHS.amount, fontWeight: 'bold', color: '#0f172a', textAlign: 'right' }]}>
                        {parseFloat(person.amount.replace(/\./g, '')).toLocaleString('vi-VN')} {getCurrencySymbol(currency)}
                      </Text>
                    )}
                  </View>
                ))
              )}
            </View>
          </ScrollView>
        </View>

        {/* Dòng chữ phụ xám dưới bảng */}
        <Text style={styles.totalRowsText}>
          {t('fullFileEstimate').replace('{count}', String(peopleCount))}
        </Text>

        {/* Card Thống kê tổng quan */}
        <View style={styles.statsCard}>
          {/* Hàng 1: Tổng số người */}
          <View style={styles.statRow}>
            <View style={styles.statLabelWrapper}>
              <Image 
                source={require('../../../assets/images/icon/Component 58 – 2.png')} 
                style={styles.statRowIcon} 
                resizeMode="contain" 
              />
              <Text style={styles.statRowLabel}>{t('totalPeople')}</Text>
            </View>
            <Text style={styles.statRowValueBold}>{peopleCount}</Text>
          </View>

          {/* Đường ngăn nét đứt */}
          <View style={styles.dashedRowDivider} />

          {/* Hàng 2: Tổng tiền */}
          <View style={styles.statRow}>
            <View style={styles.statLabelWrapper}>
              <Image 
                source={require('../../../assets/images/icon/Component 66 – 23.png')} 
                style={styles.statRowIcon} 
                resizeMode="contain" 
              />
              <Text style={styles.statRowLabel}>{book.type === 'receive' ? t('totalReceived') : t('totalSent')}</Text>
            </View>
            <Text style={styles.statRowValueGreen}>
              {totalAmount.toLocaleString('vi-VN')}đ
            </Text>
          </View>
        </View>

      </ScrollView>

      {/* Footer Button (Tải file về máy thật) */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity 
          style={styles.downloadBtn} 
          activeOpacity={0.9}
          onPress={handleDownload}
        >
          <Ionicons name="download-outline" size={18} color="#ffffff" style={{ marginRight: 6 }} />
          <Text style={styles.downloadBtnText}>{t('downloadFileBtn')}</Text>
        </TouchableOpacity>
      </View>

      {/* View ẩn dùng để chụp ảnh báo cáo đầy đủ (Không hiển thị ra giao diện) */}
      <View 
        ref={viewShotRef} 
        style={styles.hiddenCaptureContainer}
        collapsable={false}
      >
        <Text style={styles.captureHeaderTitle}>{book.name.toUpperCase()}</Text>
        <Text style={styles.captureMetaText}>{t('exportDateLabel')}: {new Date().toLocaleDateString('vi-VN')} | {t('formatLabel')}: {t('formatImage')}</Text>
        
        <View style={styles.captureTable}>
          {/* Table Header */}
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.headerCol, { width: 35 }]}>STT</Text>
            {selectedColumns.includes('name') && (
              <View style={{ flex: 2.2, justifyContent: 'center' }}>
                <Text style={styles.headerCol}>{t('fullName')}</Text>
                {selectedColumns.includes('relationship') && (
                  <Text style={styles.headerColSub}>{t('relationship')}</Text>
                )}
              </View>
            )}
            {selectedColumns.includes('address') && <Text style={[styles.headerCol, { flex: 2 }]}>{t('address')}</Text>}
            {selectedColumns.includes('phone') && <Text style={[styles.headerCol, { flex: 1.8 }]}>{t('phoneNumber')}</Text>}
            {selectedColumns.includes('date') && <Text style={[styles.headerCol, { flex: 1.5 }]}>{t('dateLabel')}</Text>}
            {selectedColumns.includes('notes') && <Text style={[styles.headerCol, { flex: 2.2 }]}>{t('notes')}</Text>}
            {selectedColumns.includes('amount') && <Text style={[styles.headerCol, { flex: 1.8, textAlign: 'right' }]}>{t('amountOnlyLabel')}</Text>}
          </View>

          {/* Render TOÀN BỘ danh sách người trong sổ */}
          {(book.people || []).map((person, index) => (
            <View key={person.id || index} style={styles.tableDataRow}>
              <Text style={[styles.dataCol, { width: 35 }]}>{index + 1}</Text>
              {selectedColumns.includes('name') && (
                <View style={{ flex: 2.2, justifyContent: 'center' }}>
                  <Text style={[styles.dataCol, { fontWeight: 'bold', color: '#0f172a' }]} numberOfLines={1}>
                    {person.name}
                  </Text>
                  {selectedColumns.includes('relationship') && person.relationship && (
                    <Text style={styles.dataRelText} numberOfLines={1}>
                      {getRelationshipTranslation(person.relationship)}
                    </Text>
                  )}
                </View>
              )}
              {selectedColumns.includes('address') && <Text style={[styles.dataCol, { flex: 2, color: '#64748b' }]} numberOfLines={1}>{person.address || '—'}</Text>}
              {selectedColumns.includes('phone') && <Text style={[styles.dataCol, { flex: 1.8, color: '#64748b' }]}>{person.phoneNumber || '—'}</Text>}
              {selectedColumns.includes('date') && <Text style={[styles.dataCol, { flex: 1.5, color: '#64748b' }]}>{person.createdAt ? formatDateByPattern(person.createdAt, dateFormat) : formatDateByPattern(book.date, dateFormat)}</Text>}
              {selectedColumns.includes('notes') && <Text style={[styles.dataCol, { flex: 2.2, color: '#64748b' }]} numberOfLines={1}>{person.notes || '—'}</Text>}
              {selectedColumns.includes('amount') && <Text style={[styles.dataCol, { flex: 1.8, fontWeight: 'bold', color: '#10b981', textAlign: 'right' }]}>{parseFloat(person.amount.replace(/\./g, '')).toLocaleString('vi-VN')}{getCurrencySymbol(currency)}</Text>}
            </View>
          ))}
        </View>

        <View style={styles.captureSummary}>
          <Text style={styles.captureSummaryText}>{t('totalPeople')}: {peopleCount}</Text>
          <Text style={styles.captureSummaryText}>
            {book.type === 'receive' ? t('totalReceived') : t('totalSent')}: <Text style={{ color: '#10b981', fontWeight: 'bold' }}>{totalAmount.toLocaleString('vi-VN')}{getCurrencySymbol(currency)}</Text>
          </Text>
        </View>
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

  // FILE SUMMARY CARD
  fileSummaryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  fileIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  fileIcon: {
    width: 24,
    height: 24,
  },
  fileDetails: {
    flex: 1,
    gap: 2,
  },
  fileBookName: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },
  fileMetaText: {
    fontSize: 12,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
  },
  fileTotalAmount: {
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },

  // PREVIEW TABLE OUTER (Cuộn ngang)
  previewTableOuter: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingVertical: 12,
    marginBottom: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  tableScrollViewContent: {
    paddingHorizontal: 16,
  },
  previewTableContainer: {
    alignSelf: 'flex-start',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1.5,
    borderBottomColor: '#e2e8f0',
    paddingBottom: 10,
    alignItems: 'center',
  },
  headerCol: {
    fontSize: 12.5,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#475569',
  },
  headerColSub: {
    fontSize: 9.5,
    color: '#94a3b8',
    fontFamily: 'Quicksand-Medium',
    marginTop: 1,
  },
  tableDataRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingVertical: 10,
    alignItems: 'center',
  },
  dataCol: {
    fontSize: 13,
    color: '#334155',
    fontFamily: 'Quicksand-Medium',
  },
  dataRelText: {
    fontSize: 10.5,
    color: '#4f46e5',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
    marginTop: 1,
  },
  emptyTableWrapper: {
    paddingVertical: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTableText: {
    fontSize: 13,
    color: '#94a3b8',
    fontFamily: 'Quicksand-Medium',
  },

  // PHỤ ĐỀ DƯỚI BẢNG
  totalRowsText: {
    fontSize: 12.5,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
    textAlign: 'center',
    marginBottom: 20,
  },

  // STATS CARD (Tổng số người + tiền)
  statsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  statLabelWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statRowIcon: {
    width: 20,
    height: 20,
  },
  statRowLabel: {
    fontSize: 14,
    color: '#1e293b',
    fontFamily: 'Quicksand-Medium',
  },
  statRowValueBold: {
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },
  statRowValueGreen: {
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#10b981',
  },
  dashedRowDivider: {
    height: 1,
    borderWidth: 0.5,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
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
  downloadBtn: {
    backgroundColor: '#4f46e5',
    borderRadius: 14,
    height: 48,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 2,
  },
  downloadBtnText: {
    fontSize: 15,
    color: '#ffffff',
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },

  // VIEW ẨN DÙNG CHỤP ẢNH
  hiddenCaptureContainer: {
    position: 'absolute',
    left: -9999, // Đẩy ra khỏi màn hình hiển thị
    width: 600, // Chiều rộng cố định rộng rãi cho bức ảnh
    backgroundColor: '#ffffff',
    padding: 24,
  },
  captureHeaderTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#4f46e5',
    marginBottom: 6,
  },
  captureMetaText: {
    fontSize: 12.5,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 20,
  },
  captureTable: {
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    overflow: 'hidden',
  },
  captureSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    borderTopWidth: 2,
    borderTopColor: '#cbd5e1',
    paddingTop: 12,
  },
  captureSummaryText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#334155',
  },
});
