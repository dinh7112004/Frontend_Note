import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Alert, StatusBar, Dimensions } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useLanguage } from '../../context/LanguageContext';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { savePasscode, getPasscode, deletePasscode } from '../../utils/secureStore';
import * as SecureStore from 'expo-secure-store';

const { width } = Dimensions.get('window');

const KEYPAD_ROWS = [
  [
    { num: '1', letters: '' },
    { num: '2', letters: 'A B C' },
    { num: '3', letters: 'D E F' },
  ],
  [
    { num: '4', letters: 'G H I' },
    { num: '5', letters: 'J K L' },
    { num: '6', letters: 'M N O' },
  ],
  [
    { num: '7', letters: 'P Q R S' },
    { num: '8', letters: 'T U V' },
    { num: '9', letters: 'W X Y Z' },
  ],
  [
    { num: '', letters: '' }, // Ô trống
    { num: '0', letters: '' },
    { num: 'delete', letters: '' }, // Nút xóa
  ],
];

export default function PasscodeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { mode, onSuccess } = useLocalSearchParams<{ mode: 'setup' | 'disable' | 'unlock'; onSuccess?: string }>();

  // State quản lý mã PIN đang gõ
  const [pin, setPin] = useState('');
  
  // States phục vụ cho chế độ setup (thiết lập)
  const [step, setStep] = useState<1 | 2>(1);
  const [tempPin, setTempPin] = useState(''); // Lưu PIN nhập lần đầu để so khớp ở lần 2
  
  // Chỉ dẫn hiển thị
  const [instruction, setInstruction] = useState('');
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    const clearStaleUnlock = async () => {
      if (mode !== 'unlock') return;

      const token = await SecureStore.getItemAsync('user_token');
      if (!token) {
        await deletePasscode();
        router.replace('/auth');
      }
    };

    clearStaleUnlock();

    // Khởi tạo chỉ dẫn ban đầu dựa trên mode
    if (mode === 'disable') {
      setInstruction(t('passcodeDisableInstruction'));
    } else if (mode === 'unlock') {
      setInstruction(t('passcodeUnlockInstruction'));
    } else {
      // Mặc định là setup bước 1
      setInstruction(t('passcodeSetupInstruction'));
    }
  }, [mode, router, t]);

  // Xử lý khi nhấn nút trên bàn phím số
  const handleKeyPress = (val: string) => {
    if (val === 'delete') {
      setPin((prev) => prev.slice(0, -1));
      setIsError(false);
      return;
    }

    if (pin.length >= 4) return;

    const newPin = pin + val;
    setPin(newPin);

    // Khi gõ đủ 4 số
    if (newPin.length === 4) {
      // Thực hiện logic sau 150ms để người dùng kịp nhìn thấy chấm tròn cuối cùng sáng lên
      setTimeout(() => {
        handleCompletePin(newPin);
      }, 150);
    }
  };

  const handleCompletePin = async (completedPin: string) => {
    if (mode === 'disable') {
      // Mode tắt mật mã
      const saved = await getPasscode();
      if (completedPin === saved) {
        await deletePasscode();
        Alert.alert(t('success'), t('passcodeDisabledSuccess'));
        router.back();
      } else {
        setPin('');
        setIsError(true);
        setInstruction(t('passcodeIncorrect'));
      }
    } else if (mode === 'unlock') {
      // Mode mở khóa ứng dụng
      const saved = await getPasscode();
      if (completedPin === saved) {
        // Mở khóa thành công, quay lại hoặc điều hướng
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/(tabs)');
        }
      } else {
        setPin('');
        setIsError(true);
        setInstruction(t('passcodeIncorrect'));
      }
    } else {
      // Mode setup (thiết lập mới)
      if (step === 1) {
        // Lưu tạm pin lần đầu và chuyển sang bước xác nhận
        setTempPin(completedPin);
        setPin('');
        setStep(2);
        setInstruction(t('passcodeConfirmInstruction'));
      } else {
        // So khớp 2 lần nhập
        if (completedPin === tempPin) {
          await savePasscode(completedPin);
          Alert.alert(t('success'), t('passcodeSetupSuccess'));
          router.back();
        } else {
          // Không khớp -> bắt nhập lại bước 2
          setPin('');
          setIsError(true);
          setInstruction(t('passcodeIncorrect'));
        }
      }
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Header (Không hiện nút back ở màn hình mở khóa bắt buộc unlock) */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        {mode !== 'unlock' ? (
          <TouchableOpacity 
            style={styles.backButton} 
            activeOpacity={0.8}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={20} color="#0f172a" />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 36 }} />
        )}
        <Text style={styles.headerTitle}>
          {mode === 'unlock' ? t('passcodeUnlockTitle') : t('passcodeSetupTitle')}
        </Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Vùng hiển thị ô tròn mật mã */}
      <View style={styles.content}>
        <Text style={styles.promptText}>{t('passcodePrompt')}</Text>

        {/* 4 ô tròn mật mã */}
        <View style={styles.dotsRow}>
          {[0, 1, 2, 3].map((index) => {
            const hasValue = pin.length > index;
            return (
              <View key={index} style={styles.dotContainer}>
                {hasValue ? (
                  <View style={styles.dotFilled} />
                ) : (
                  <View style={styles.dotEmpty} />
                )}
              </View>
            );
          })}
        </View>

        {/* Dòng chỉ dẫn */}
        <Text style={[styles.instructionText, isError && styles.instructionTextError]}>
          {instruction}
        </Text>
      </View>

      {/* BÀN PHÍM SỐ CUSTOM */}
      <View style={[styles.keypadWrapper, { paddingBottom: insets.bottom + 10 }]}>
        {KEYPAD_ROWS.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.keypadRow}>
            {row.map((key, keyIndex) => {
              if (key.num === '') {
                // Ô trống ở góc trái dưới
                return <View key={keyIndex} style={styles.keypadButtonEmpty} />;
              }

              if (key.num === 'delete') {
                return (
                  <TouchableOpacity
                    key={keyIndex}
                    style={styles.keypadButtonDelete}
                    activeOpacity={0.7}
                    onPress={() => handleKeyPress('delete')}
                  >
                    <Ionicons name="backspace-outline" size={24} color="#0f172a" />
                  </TouchableOpacity>
                );
              }

              return (
                <TouchableOpacity
                  key={keyIndex}
                  style={styles.keypadButton}
                  activeOpacity={0.7}
                  onPress={() => handleKeyPress(key.num)}
                >
                  <Text style={styles.keypadNumberText}>{key.num}</Text>
                  {key.letters !== '' && (
                    <Text style={styles.keypadLettersText}>{key.letters}</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>

    </View>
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

  // CONTENT
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    marginTop: -40, // Đẩy lùi lên chút cho cân đối với bàn phím ở dưới
  },
  promptText: {
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
    marginBottom: 32,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 40,
  },
  dotContainer: {
    width: 56,
    height: 72,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotEmpty: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#cbd5e1',
  },
  dotFilled: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#0f172a',
  },
  instructionText: {
    fontSize: 13,
    color: '#94a3b8',
    fontFamily: 'Quicksand-Medium',
    textAlign: 'center',
    lineHeight: 20,
    minHeight: 40, // Giữ chỗ để văn bản 2 dòng không làm lệch layout
  },
  instructionTextError: {
    color: '#475569', // Xám đậm theo thiết kế ảnh 3
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },

  // KEYPAD
  keypadWrapper: {
    backgroundColor: '#f1f5f9',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 16,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 10,
  },
  keypadButton: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  keypadButtonEmpty: {
    flex: 1,
    height: 52,
  },
  keypadButtonDelete: {
    flex: 1,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
  },
  keypadNumberText: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },
  keypadLettersText: {
    fontSize: 8,
    color: '#64748b',
    fontFamily: 'Quicksand-Bold',
    marginTop: 2,
  },
});
