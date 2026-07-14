import React, { useState, useMemo } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, TextInput, ScrollView, Platform, Alert, Dimensions, KeyboardAvoidingView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useBooks } from '../context/BookContext';
import { useLanguage } from '../context/LanguageContext';
import { getCurrencySymbol } from './settings/currency';
import { formatDateByPattern } from './settings/date-format';

const { width } = Dimensions.get('window');

const STEP1_OPTIONS = [
  {
    id: 'receive',
    image: require('../assets/images/image/Toi nhan.png'),
    titleKey: 'receiveMoneyGiftOption',
    labelKey: 'receiveBookLabel',
    labelBg: '#ecfdf5',
    labelColor: '#10b981',
    descriptionKey: 'receiveMoneyGiftDesc',
    activeColor: '#10b981',
  },
  {
    id: 'send',
    image: require('../assets/images/image/Toi chi.png'),
    titleKey: 'sendMoneyGiftOption',
    labelKey: 'sendBookLabel',
    labelBg: '#fff1f2',
    labelColor: '#f43f5e',
    descriptionKey: 'sendMoneyGiftDesc',
    activeColor: '#f43f5e',
  },
];

const STEP2_CATEGORIES = [
  { id: 'wedding', nameKey: 'wedding', image: require('../assets/images/image/Mung cuoi.png'), color: '#f43f5e', bg: '#ffe4e6' },
  { id: 'funeral', nameKey: 'funeral', image: require('../assets/images/image/Phung vieng.png'), color: '#64748b', bg: '#f1f5f9' },
  { id: 'visit_sick', nameKey: 'sickness', image: require('../assets/images/image/Tham om.png'), color: '#10b981', bg: '#d1fae5' },
  { id: 'holiday', nameKey: 'holiday', image: require('../assets/images/image/Le tet.png'), color: '#ef4444', bg: '#fee2e2' },
  { id: 'gift', nameKey: 'gift', image: require('../assets/images/image/Qua bieu.png'), color: '#06b6d4', bg: '#ecfeff' },
  { id: 'housewarming', nameKey: 'housewarming', image: require('../assets/images/image/Tan gia.png'), color: '#d97706', bg: '#fef3c7' },
  { id: 'charity', nameKey: 'charity', image: require('../assets/images/image/Tu thien.png'), color: '#3b82f6', bg: '#dbeafe' },
  { id: 'loan', nameKey: 'loan', image: require('../assets/images/image/Vay no.png'), color: '#8b5cf6', bg: '#ede9fe' },
  { id: 'other', nameKey: 'other', image: require('../assets/images/image/Khac.png'), color: '#f59e0b', bg: '#fef3c7' },
];

const RELATIONSHIPS = ['Họ hàng', 'Bạn bè', 'Đồng nghiệp', 'Hàng xóm', 'Khác'];
const QUICK_AMOUNTS = [
  { labelVi: '100k', labelEn: '100k', value: '100.000' },
  { labelVi: '200k', labelEn: '200k', value: '200.000' },
  { labelVi: '300k', labelEn: '300k', value: '300.000' },
  { labelVi: '500k', labelEn: '500k', value: '500.000' },
  { labelVi: '1 triệu', labelEn: '1M', value: '1.000.000' },
  { labelVi: '2 triệu', labelEn: '2M', value: '2.000.000' },
];

export default function CreateBookScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ step?: string; bookId?: string; mode?: string; personId?: string }>();
  const { books, addBook, addPersonToBook, updateBook, updatePerson } = useBooks();
  const { t, currency, dateFormat } = useLanguage();

  const isEditMode = params.mode === 'edit';
  const isEditPersonMode = params.mode === 'editPerson';

  // Tìm cuốn sổ từ backend nếu nhảy trực tiếp bằng params hoặc edit
  const initialBook = books.find(b => b.id === params.bookId);

  // Tìm người gửi để sửa nếu ở chế độ editPerson
  const initialPerson = useMemo(() => {
    if (!isEditPersonMode || !initialBook || !initialBook.people) return null;
    return initialBook.people.find(p => p.id === params.personId);
  }, [isEditPersonMode, initialBook, params.personId]);

  const [step, setStep] = useState(
    params.step 
      ? parseInt(params.step, 10) 
      : (isEditMode ? 3 : (isEditPersonMode ? 5 : 1))
  );

  // States của Sổ
  const [bookType, setBookType] = useState<string | null>(initialBook?.type || null);
  const [category, setCategory] = useState<string | null>(initialBook?.categoryId || null);
  const [bookName, setBookName] = useState(initialBook?.name || '');
  const getTodayFormatted = (pattern: string) => {
    return formatDateByPattern(new Date(), pattern);
  };

  const [date, setDate] = useState(initialBook?.date || getTodayFormatted(dateFormat));
  const [location, setLocation] = useState(initialBook?.location || '');
  const [notes, setNotes] = useState(initialBook?.notes || '');
  const [createdBookId, setCreatedBookId] = useState<string | null>(params.bookId || null);

  // Điền dữ liệu từ database khi load xong ở chế độ edit sổ
  React.useEffect(() => {
    if (initialBook) {
      setBookType(initialBook.type);
      setCategory(initialBook.categoryId);
      setBookName(initialBook.name);
      setDate(initialBook.date);
      setLocation(initialBook.location || '');
      setNotes(initialBook.notes || '');
      setCreatedBookId(initialBook.id);
    }
  }, [initialBook]);

  // States của Người đi tiền (Bước 5)
  const [personName, setPersonName] = useState(initialPerson?.name || '');
  const [amount, setAmount] = useState(initialPerson?.amount || '');
  const [address, setAddress] = useState(initialPerson?.address || '');
  const [relationship, setRelationship] = useState(initialPerson?.relationship || 'Họ hàng');
  const [phoneNumber, setPhoneNumber] = useState(initialPerson?.phoneNumber || '');
  const [showDropdown, setShowDropdown] = useState(false);
  const [showMoreInfo, setShowMoreInfo] = useState(false);
  const [tempNotes, setTempNotes] = useState(initialPerson?.notes || '');

  const formatAmountInput = (val: string) => {
    const clean = val.replace(/\D/g, '');
    if (!clean) return '';
    return parseInt(clean, 10).toLocaleString('vi-VN');
  };

  const handleAmountChange = (text: string) => {
    setAmount(formatAmountInput(text));
  };

  // Điền dữ liệu từ database khi load xong ở chế độ edit người gửi
  React.useEffect(() => {
    if (initialPerson) {
      setPersonName(initialPerson.name);
      setAmount(initialPerson.amount);
      setAddress(initialPerson.address || '');
      setRelationship(initialPerson.relationship || 'Họ hàng');
      setPhoneNumber(initialPerson.phoneNumber || '');
      setTempNotes(initialPerson.notes || '');
    }
  }, [initialPerson]);

  // Danh sách người đã thêm tạm thời trong phiên này
  const [addedPeople, setAddedPeople] = useState<any[]>([]);

  const handleBack = () => {
    if (isEditMode) {
      if (createdBookId) {
        router.replace(`/book/${createdBookId}`);
      } else {
        router.back();
      }
    } else if (isEditPersonMode) {
      if (params.personId && params.bookId) {
        router.replace({ pathname: '/person/[id]', params: { id: String(params.personId), bookId: String(params.bookId) } });
      } else {
        router.back();
      }
    } else {
      if (step > 1 && step < 4) {
        setStep(step - 1);
      } else if (step === 4 || step === 5) {
        // Màn hình thành công và thêm người không quay lại bằng nút back này
        router.replace('/(tabs)');
      } else {
        router.back();
      }
    }
  };

  const handleNext = async () => {
    if (isEditMode && createdBookId) {
      try {
        await updateBook(createdBookId, {
          name: bookName.trim(),
          date,
          location: location.trim(),
          notes: notes.trim(),
        });
        Alert.alert(t('success'), t('saveChangesSuccess'), [
          {
            text: 'OK',
            onPress: () => router.replace(`/book/${createdBookId}`),
          }
        ]);
      } catch (error) {
        Alert.alert(t('error'), t('updateLedgerError'));
      }
    } else {
      if (step === 1 && bookType) {
        setStep(2);
      } else if (step === 2 && category) {
        const selectedCat = STEP2_CATEGORIES.find(c => c.id === category);
        if (selectedCat) {
          const isEn = t('all') === 'All';
          const categoryName = getCategoryTranslation(selectedCat.id);
          const nameSuggestion = isEn 
            ? `${categoryName} Ledger`
            : `${t('homeTitle')} - ${categoryName}`;
          setBookName(nameSuggestion);
        }
        setStep(3);
      } else if (step === 3 && bookName.trim()) {
        try {
          const newBook = await addBook({
            type: bookType as 'receive' | 'send',
            categoryId: category!,
            name: bookName.trim(),
            date,
            location: location.trim(),
            notes: notes.trim(),
          });
          setCreatedBookId(newBook.id);
          setStep(4); // Chuyển sang màn hình Thành công
        } catch (error: any) {
          Alert.alert(t('error'), error.message || t('createLedgerError'));
        }
      }
    }
  };

  const handleSavePerson = async (addAnother = false) => {
    if (!personName.trim() || !amount.trim()) {
      Alert.alert(t('missingInfoTitle'), t('missingNameAmountDesc'));
      return;
    }

    if (createdBookId) {
      const personData = {
        name: personName.trim(),
        amount: amount.trim(),
        address: address.trim(),
        relationship,
        phoneNumber: phoneNumber.trim(),
        notes: tempNotes.trim(),
      };
      
      try {
        await addPersonToBook(createdBookId, personData);
        
        // Lưu lại danh sách tạm để hiển thị nếu cần
        setAddedPeople([...addedPeople, personData]);

        if (addAnother) {
          // Reset form để thêm người tiếp theo
          setPersonName('');
          setAmount('');
          setAddress('');
          setRelationship('Họ hàng');
          setPhoneNumber('');
          setTempNotes('');
          Alert.alert(t('success'), bookType === 'receive' ? t('addSenderSuccess') : t('addReceiverSuccess'));
        } else {
          Alert.alert(
            t('completeTitle'),
            bookType === 'receive' ? t('addSenderDoneDesc') : t('addReceiverDoneDesc'),
            [
              {
                text: 'OK',
                onPress: () => router.replace(`/book/${createdBookId}`),
              }
            ]
          );
        }
      } catch (error: any) {
        Alert.alert(t('error'), error.message || t('addPersonError'));
      }
    }
  };

  const handleSavePersonEdit = async () => {
    if (!personName.trim() || !amount.trim()) {
      Alert.alert(t('missingInfoTitle'), t('missingNameAmountDesc'));
      return;
    }

    if (params.personId && params.bookId) {
      try {
        await updatePerson(params.personId, params.bookId, {
          name: personName.trim(),
          amount: amount.trim(),
          address: address.trim(),
          relationship,
          phoneNumber: phoneNumber.trim(),
          notes: tempNotes.trim(),
        });
        Alert.alert(t('success'), t('savePersonChangesSuccess'), [
          {
            text: 'OK',
            onPress: () => router.replace({ pathname: '/person/[id]', params: { id: String(params.personId), bookId: String(params.bookId) } }),
          }
        ]);
      } catch (error) {
        Alert.alert(t('error'), t('savePersonChangesError'));
      }
    }
  };

  const isButtonEnabled = () => {
    if (step === 1) return !!bookType;
    if (step === 2) return !!category;
    if (step === 3) return !!bookName.trim();
    return false;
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

  const catInfo = STEP2_CATEGORIES.find(c => c.id === category) || STEP2_CATEGORIES[0];
  const typeInfo = STEP1_OPTIONS.find(o => o.id === bookType) || STEP1_OPTIONS[0];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <SafeAreaView style={styles.container}>
      {/* Header */}
      {step !== 4 && (
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={handleBack} activeOpacity={0.8}>
            <Ionicons name="arrow-back" size={20} color="#0f172a" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {isEditPersonMode
              ? t('editTitle')
              : (isEditMode 
                  ? t('editTitle')
                  : (step === 5 ? (bookType === 'receive' ? t('addSender') : t('addReceiver')) : t('createBookTitle'))
                )
            }
          </Text>
          {!isEditMode && step <= 3 ? (
            <View style={styles.stepBadge}>
              <Text style={styles.stepBadgeText}>{t('step')} {step}/3</Text>
            </View>
          ) : (
            <View style={{ width: 68 }} />
          )}
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        automaticallyAdjustKeyboardInsets
      >
        
        {/* BƯỚC 1/3: CHỌN HƯỚNG SỔ */}
        {step === 1 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>{t('whatKindBookQuestion')}</Text>
            <Text style={styles.stepSubtitle}>{t('chooseTypeBookDesc')}</Text>

            {STEP1_OPTIONS.map((option) => {
              const isActive = bookType === option.id;
              const title = option.id === 'receive' ? t('receiveMoneyGiftOption') : t('sendMoneyGiftOption');
              const label = option.id === 'receive' ? t('receiveMoneyLedgerShort') : t('sendMoneyLedgerShort');
              const desc = option.id === 'receive' ? t('receiveMoneyGiftDesc') : t('sendMoneyGiftDesc');

              return (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.typeCard,
                    isActive ? { borderColor: option.activeColor, borderWidth: 2 } : styles.inactiveCard
                  ]}
                  activeOpacity={0.95}
                  onPress={() => setBookType(option.id)}
                >
                  <Image source={option.image} style={styles.typeImage} resizeMode="contain" />
                  <View style={styles.typeInfo}>
                    <View style={styles.typeHeaderRow}>
                      <Text style={styles.typeTitle}>{title}</Text>
                      <View style={[styles.typeBadge, { backgroundColor: option.labelBg }]}>
                        <Text style={[styles.typeBadgeText, { color: option.labelColor }]}>{label}</Text>
                      </View>
                    </View>
                    <Text style={styles.typeDescription}>{desc}</Text>
                  </View>
                  <View style={[
                    styles.radioCircle,
                    isActive && { borderColor: option.activeColor }
                  ]}>
                    {isActive && <View style={[styles.radioDot, { backgroundColor: option.activeColor }]} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* BƯỚC 2/3: CHỌN THỂ LOẠI SỔ */}
        {step === 2 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>{t('selectBookTypeTitle')}</Text>
            <Text style={styles.stepSubtitle}>{t('changeLaterDesc')}</Text>

            <View style={styles.gridContainer}>
              {STEP2_CATEGORIES.map((cat) => {
                const isActive = category === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.gridCard,
                      isActive ? { borderColor: cat.color, borderWidth: 2 } : styles.gridCardInactive
                    ]}
                    activeOpacity={0.9}
                    onPress={() => setCategory(cat.id)}
                  >
                    <View style={[
                      styles.gridCheck,
                      isActive && { borderColor: cat.color, backgroundColor: cat.color }
                    ]}>
                      {isActive && <Ionicons name="checkmark" size={10} color="#ffffff" />}
                    </View>
                    
                    <View style={styles.gridImageWrapper}>
                      <Image source={cat.image} style={styles.gridImage} resizeMode="contain" />
                    </View>
                    
                    <Text style={styles.gridText}>{getCategoryTranslation(cat.id)}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* BƯỚC 3/3: ĐIỀN THÔNG TIN SỔ */}
        {step === 3 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>{t('ledgerInfoTitle')}</Text>
            <Text style={styles.stepSubtitle}>{t('descriptiveNameDesc')}</Text>

            <View style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{t('ledgerNameLabel')}</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder={t('ledgerNamePlaceholder')}
                  placeholderTextColor="#94a3b8"
                  value={bookName}
                  onChangeText={setBookName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{t('dateLabel')}</Text>
                <View style={styles.dateInputWrapper}>
                  <TextInput
                    style={[styles.textInput, { flex: 1, borderBottomWidth: 0, paddingBottom: 0 }]}
                    value={date}
                    onChangeText={setDate}
                  />
                  <Ionicons name="calendar-outline" size={20} color="#64748b" style={styles.calendarIcon} />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{t('locationLabel')}</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder={t('enterLocationPlaceholder')}
                  placeholderTextColor="#94a3b8"
                  value={location}
                  onChangeText={setLocation}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{t('notesLabel')}</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder={t('addNotesPlaceholder')}
                  placeholderTextColor="#94a3b8"
                  value={notes}
                  onChangeText={setNotes}
                />
              </View>
            </View>
          </View>
        )}

        {/* BƯỚC 4: MÀN HÌNH TẠO THÀNH CÔNG */}
        {step === 4 && (
          <View style={styles.successContainer}>
            {/* Status check */}
            <View style={styles.successHeader}>
              <View style={styles.successIconWrapper}>
                <Ionicons name="checkmark" size={32} color="#10b981" />
              </View>
              <Text style={styles.successTitleText}>{t('createSuccessTitle')}</Text>
            </View>

            {/* Bìa sổ vẽ bằng CSS tương ứng loại sổ */}
            <View style={[styles.bookCover, { backgroundColor: catInfo.bg }]}>
              <View style={[styles.bookCoverSpine, { backgroundColor: catInfo.color }]} />
              <View style={styles.bookCoverCircle}>
                <Image source={catInfo.image} style={styles.bookCoverImg} resizeMode="contain" />
              </View>
              <Text style={[styles.bookCoverName, { color: catInfo.color }]}>{getCategoryTranslation(catInfo.id)}</Text>
            </View>

            {/* Thông tin sổ */}
            <Text style={styles.createdBookName}>{bookName}</Text>
            <View style={[styles.createdBookBadge, { backgroundColor: typeInfo.labelBg }]}>
              <Text style={[styles.createdBookBadgeText, { color: typeInfo.labelColor }]}>
                {bookType === 'receive' ? t('receiveMoneyLedgerShort') : t('sendMoneyLedgerShort')}
              </Text>
            </View>

            <Text style={styles.successSubtitleText}>
              {t('createSuccessDesc')}
            </Text>

            {/* Các nút hành động */}
            <View style={styles.successButtons}>
              <TouchableOpacity 
                style={styles.primaryActionButton} 
                activeOpacity={0.9}
                onPress={() => setStep(5)} // chuyển sang màn hình Thêm người
              >
                <Ionicons name="person-outline" size={20} color="#ffffff" style={styles.btnIcon} />
                <Text style={styles.primaryActionButtonText}>{t('addFirstPersonBtn')}</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.secondaryActionButton} activeOpacity={0.8}>
                <Ionicons name="people-outline" size={20} color="#4f46e5" style={styles.btnIcon} />
                <Text style={styles.secondaryActionButtonText}>{t('quickAddMultipleBtn')}</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.homeActionButton} 
                activeOpacity={0.8}
                onPress={() => router.replace('/(tabs)')}
              >
                <Ionicons name="home-outline" size={16} color="#64748b" style={styles.btnIcon} />
                <Text style={styles.homeActionButtonText}>{t('backToHomeBtn')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* BƯỚC 5: THÊM NGƯỜI GỬI / NHẬN */}
        {step === 5 && (
          <View style={styles.stepContainer}>
            {/* Header tóm tắt cuốn sổ (Thêm chevron trỏ xuống giống mẫu) */}
            <View style={styles.summaryCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <View style={styles.summaryImageWrapper}>
                  <Image source={catInfo.image} style={styles.summaryImage} resizeMode="contain" />
                </View>
                <View style={styles.summaryInfo}>
                  <Text style={styles.summaryBookName}>{bookName}</Text>
                  <View style={styles.summaryBadgesRow}>
                    <View style={[styles.summaryBadgeItem, { backgroundColor: typeInfo.labelBg }]}>
                      <Text style={[styles.summaryBadgeItemText, { color: typeInfo.labelColor }]}>
                        {bookType === 'receive' ? t('receiveMoneyLedgerShort') : t('sendMoneyLedgerShort')}
                      </Text>
                    </View>
                    <View style={[styles.summaryBadgeItem, { backgroundColor: '#f1f5f9' }]}>
                      <Text style={[styles.summaryBadgeItemText, { color: '#64748b' }]}>{getCategoryTranslation(catInfo.id)}</Text>
                    </View>
                    <View style={[styles.summaryBadgeItem, { backgroundColor: '#f1f5f9' }]}>
                      <Text style={[styles.summaryBadgeItemText, { color: '#64748b' }]}>{date}</Text>
                    </View>
                  </View>
                </View>
              </View>
              {!isEditPersonMode && <Ionicons name="chevron-down" size={16} color="#94a3b8" />}
            </View>

            {/* Form (Đổi sang dạng hộp xám nhạt bo góc boxInputContainer) */}
            <View style={styles.formContainer}>
              {/* Tên người */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  {bookType === 'receive' ? t('senderNameLabel') : t('receiverNameLabel')} <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
                <View style={styles.boxInputContainer}>
                  <TextInput
                    style={styles.boxTextInput}
                    placeholder={bookType === 'receive' ? t('enterSenderNamePlaceholder') : t('enterReceiverNamePlaceholder')}
                    placeholderTextColor="#94a3b8"
                    value={personName}
                    onChangeText={setPersonName}
                  />
                  {!isEditPersonMode && (
                    <TouchableOpacity 
                      style={styles.addNamePlusImageBtn}
                      activeOpacity={0.8}
                      onPress={() => handleSavePerson(true)}
                    >
                      <Image
                        source={require('../assets/images/icon/Component 46 – 10.png')}
                        style={styles.addNamePlusImage}
                        resizeMode="contain"
                      />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Số tiền */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{t('amountOnlyLabel')} <Text style={{ color: '#ef4444' }}>*</Text></Text>
                <View style={styles.boxInputContainer}>
                  <TextInput
                    style={styles.boxTextInput}
                    placeholder={t('enterAmountOnlyPlaceholder')}
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    value={amount}
                    onChangeText={handleAmountChange}
                  />
                  <Text style={styles.currencySymbol}>{getCurrencySymbol(currency)}</Text>
                </View>
                
                {/* Chọn nhanh số tiền (CÓ TRẠNG THÁI ACTIVE VIỀN TÍM) */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickAmountRow}>
                  {QUICK_AMOUNTS.map((quick) => {
                    const isActive = amount === quick.value;
                    return (
                      <TouchableOpacity
                        key={quick.value}
                        style={[
                          styles.quickAmountBtn,
                          isActive && styles.quickAmountBtnActive
                        ]}
                        onPress={() => setAmount(quick.value)}
                      >
                        <Text style={[
                          styles.quickAmountText,
                          isActive && styles.quickAmountTextActive
                        ]}>{t('all') === 'All' ? quick.labelEn : quick.labelVi}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Địa chỉ / quê quán */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{t('address').toUpperCase()}</Text>
                <View style={styles.boxInputContainer}>
                  <TextInput
                    style={styles.boxTextInput}
                    placeholder={t('enterAddress')}
                    placeholderTextColor="#94a3b8"
                    value={address}
                    onChangeText={setAddress}
                  />
                </View>
              </View>

              {/* Mối quan hệ */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{t('relationship').toUpperCase()}</Text>
                <View style={styles.boxInputContainer}>
                  <TouchableOpacity
                    style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                    activeOpacity={isEditPersonMode ? 1 : 0.8}
                    disabled={isEditPersonMode}
                    onPress={() => setShowDropdown(!showDropdown)}
                  >
                    <Text style={{ fontSize: 14, color: '#0f172a' }}>{getRelationshipTranslation(relationship)}</Text>
                    {!isEditPersonMode && (
                      <Ionicons name={showDropdown ? "chevron-up" : "chevron-forward"} size={16} color="#64748b" />
                    )}
                  </TouchableOpacity>
                </View>

                {/* Hàng gợi ý mối quan hệ nhanh dưới ô (Chỉ hiển thị ở màn Update) */}
                {isEditPersonMode && (
                  <View style={styles.suggestedRelRow}>
                    {['Họ hàng', 'Bạn bè', 'Đồng nghiệp', 'Hàng xóm'].map((rel) => {
                      const isActive = relationship === rel;
                      return (
                        <TouchableOpacity
                          key={rel}
                          style={[
                            styles.suggestedRelBtn,
                            isActive && styles.suggestedRelBtnActive
                          ]}
                          onPress={() => setRelationship(rel)}
                        >
                          <Text style={[
                            styles.suggestedRelText,
                            isActive && styles.suggestedRelTextActive
                          ]}>
                            {getRelationshipTranslation(rel)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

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

              {/* Thêm thông tin khác (Collapse) */}
              <View style={styles.collapseGroup}>
                <TouchableOpacity
                  style={styles.collapseHeader}
                  activeOpacity={0.8}
                  onPress={() => setShowMoreInfo(!showMoreInfo)}
                >
                  <Text style={styles.collapseTitle}>{t('addOtherInfo')}</Text>
                  <Ionicons name={showMoreInfo ? "chevron-up" : "chevron-down"} size={18} color="#64748b" />
                </TouchableOpacity>

                {showMoreInfo && (
                  <View style={styles.collapseContent}>
                    {/* Số điện thoại đưa vào collapse */}
                    <Text style={[styles.inputLabel, { marginTop: 10 }]}>{t('phoneNumber').toUpperCase()}</Text>
                    <View style={styles.boxInputContainer}>
                      <TextInput
                        style={styles.boxTextInput}
                        placeholder={t('enterPhoneNumber')}
                        placeholderTextColor="#94a3b8"
                        keyboardType="phone-pad"
                        value={phoneNumber}
                        onChangeText={setPhoneNumber}
                      />
                    </View>

                    <Text style={[styles.inputLabel, { marginTop: 15 }]}>{t('notesLabel')}</Text>
                    <View style={styles.boxInputContainer}>
                      <TextInput
                        style={styles.boxTextInput}
                        placeholder={t('enterOtherNotesPlaceholder')}
                        placeholderTextColor="#94a3b8"
                        value={tempNotes}
                        onChangeText={setTempNotes}
                      />
                    </View>
                  </View>
                )}
              </View>
            </View>
          </View>
        )}

      </ScrollView>

      {/* Footer Buttons */}
      {step <= 3 && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              isButtonEnabled() ? styles.buttonActive : styles.buttonDisabled
            ]}
            disabled={!isButtonEnabled()}
            activeOpacity={0.9}
            onPress={handleNext}
          >
            <Text style={[
              styles.actionButtonText,
              isButtonEnabled() ? styles.buttonTextActive : styles.buttonTextDisabled
            ]}>
              {isEditMode ? t('saveChanges') : (step === 3 ? t('createBookBtn') : t('continueBtn'))}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {step === 5 && (
        <View style={styles.footer}>
          {isEditPersonMode ? (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%' }}>
              <TouchableOpacity
                style={[styles.halfButton, styles.secondaryHalfButton]}
                activeOpacity={0.8}
                onPress={handleBack}
              >
                <Text style={styles.secondaryHalfButtonText}>{t('cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.halfButton,
                  personName.trim() && amount.trim() ? styles.primaryHalfButton : styles.disabledHalfButton
                ]}
                disabled={!personName.trim() || !amount.trim()}
                activeOpacity={0.9}
                onPress={handleSavePersonEdit}
              >
                <Text style={[
                  styles.primaryHalfButtonText,
                  personName.trim() && amount.trim() ? { color: '#ffffff' } : { color: '#94a3b8' }
                ]}>
                  {t('saveChanges')}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%' }}>
              <TouchableOpacity
                style={[styles.halfButton, styles.secondaryHalfButton]}
                activeOpacity={0.8}
                onPress={() => handleSavePerson(true)} // Lưu & thêm người khác
              >
                <Text style={styles.secondaryHalfButtonText}>{t('saveAndAddAnother')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.halfButton,
                  personName.trim() && amount.trim() ? styles.primaryHalfButton : styles.disabledHalfButton
                ]}
                disabled={!personName.trim() || !amount.trim()}
                activeOpacity={0.9}
                onPress={() => handleSavePerson(false)} // Lưu lại và về Sổ
              >
                <Text style={[
                  styles.primaryHalfButtonText,
                  personName.trim() && amount.trim() ? { color: '#ffffff' } : { color: '#94a3b8' }
                ]}>
                  {t('save')}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
      </SafeAreaView>
    </KeyboardAvoidingView>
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
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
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
    color: '#0f172a',
  },
  stepBadge: {
    backgroundColor: '#e0e7ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  stepBadgeText: {
    color: '#4f46e5',
    fontSize: 12,
    fontWeight: 'bold',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  stepContainer: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  stepTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
    marginBottom: 30,
  },
  
  // STEP 1 STYLES
  typeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  inactiveCard: {
    borderColor: '#e2e8f0',
  },
  typeImage: {
    width: 68,
    height: 68,
    marginRight: 16,
  },
  typeInfo: {
    flex: 1,
    paddingRight: 8,
  },
  typeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 6,
  },
  typeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
    marginRight: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  typeDescription: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 18,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },

  // STEP 2 STYLES
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    width: '100%',
  },
  gridCard: {
    width: '31%',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  gridCardInactive: {
    borderColor: '#e2e8f0',
  },
  gridCheck: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridImageWrapper: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  gridImage: {
    width: 48,
    height: 48,
  },
  gridText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    textAlign: 'center',
  },

  // STEP 3 STYLES
  formContainer: {
    width: '100%',
  },
  inputGroup: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  textInput: {
    fontSize: 16,
    color: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
    paddingBottom: 8,
    paddingTop: 4,
  },
  dateInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
    paddingBottom: 4,
  },
  calendarIcon: {
    paddingHorizontal: 8,
  },

  // STEP 4: MÀN HÌNH TẠO THÀNH CÔNG STYLES
  successContainer: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  successHeader: {
    alignItems: 'center',
    marginBottom: 35,
  },
  successIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#e6fbf2', // màu nền xanh lá nhạt
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  successTitleText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#10b981',
  },
  bookCover: {
    width: 140,
    height: 180,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 24,
  },
  bookCoverSpine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 8,
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
  },
  bookCoverCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  bookCoverImg: {
    width: 52,
    height: 52,
  },
  bookCoverName: {
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  createdBookName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 8,
    textAlign: 'center',
  },
  createdBookBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    marginBottom: 30,
  },
  createdBookBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  successSubtitleText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 10,
    marginBottom: 35,
  },
  successButtons: {
    width: '100%',
    alignItems: 'center',
  },
  primaryActionButton: {
    backgroundColor: '#4f46e5',
    width: '100%',
    height: 54,
    borderRadius: 27,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  primaryActionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryActionButton: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#4f46e5',
    width: '100%',
    height: 54,
    borderRadius: 27,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  secondaryActionButtonText: {
    color: '#4f46e5',
    fontSize: 16,
    fontWeight: 'bold',
  },
  homeActionButton: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 18,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  homeActionButtonText: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '600',
  },
  btnIcon: {
    marginRight: 8,
  },

  // BƯỚC 5: THÊM NGƯỜI STYLES
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 12,
    marginBottom: 25,
    shadowColor: '#000000',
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
  summaryInfo: {
    flex: 1,
  },
  summaryBookName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4f46e5',
    marginBottom: 4,
  },
  summaryBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  summaryBadgeItem: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginRight: 6,
    marginTop: 2,
  },
  summaryBadgeItemText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  inputWithIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
    paddingBottom: 4,
  },
  addNamePlusImageBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 2,
  },
  addNamePlusImage: {
    width: 24,
    height: 24,
  },
  currencyInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
    paddingBottom: 4,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f172a',
    paddingRight: 6,
  },
  quickAmountRow: {
    flexDirection: 'row',
    marginTop: 12,
    marginBottom: 4,
  },
  quickAmountBtn: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    marginRight: 8,
  },
  quickAmountText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '500',
  },
  boxInputContainer: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#f1f5f9',
    borderRadius: 12,
    height: 48,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  boxTextInput: {
    flex: 1,
    fontSize: 14,
    color: '#0f172a',
    padding: 0,
  },
  quickAmountBtnActive: {
    borderColor: '#4f46e5',
    borderWidth: 1.5,
    backgroundColor: '#ffffff',
  },
  quickAmountTextActive: {
    color: '#4f46e5',
    fontWeight: 'bold',
  },
  suggestedRelRow: {
    flexDirection: 'row',
    marginTop: 8,
    flexWrap: 'wrap',
  },
  suggestedRelBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 6,
  },
  suggestedRelBtnActive: {
    borderColor: '#4f46e5',
    borderWidth: 1.5,
  },
  suggestedRelText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  suggestedRelTextActive: {
    color: '#4f46e5',
    fontWeight: 'bold',
  },
  dropdownSelectorText: {
    fontSize: 16,
    color: '#0f172a',
  },
  dropdownMenu: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    marginTop: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  dropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  dropdownItemText: {
    fontSize: 15,
    color: '#334155',
  },
  collapseGroup: {
    marginTop: 10,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  collapseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  collapseTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#334155',
  },
  collapseContent: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 10,
  },

  // FOOTER BUTTON STYLES
  footer: {
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 20 : 30,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    backgroundColor: '#ffffff',
  },
  actionButton: {
    width: '100%',
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonActive: {
    backgroundColor: '#4f46e5',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  buttonDisabled: {
    backgroundColor: '#f1f5f9',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonTextActive: {
    color: '#ffffff',
  },
  buttonTextDisabled: {
    color: '#94a3b8',
  },
  
  // HALF BUTTONS
  halfButton: {
    flex: 0.48,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryHalfButton: {
    backgroundColor: '#4f46e5',
  },
  secondaryHalfButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
  },
  disabledHalfButton: {
    backgroundColor: '#f1f5f9',
  },
  primaryHalfButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  secondaryHalfButtonText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
