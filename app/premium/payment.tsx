import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, ActivityIndicator, StatusBar, Alert, Platform, Linking } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import * as SecureStore from 'expo-secure-store';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';

const PAYMENT_BANK = {
  bankCode: 'MB',
  accountNumber: '0711200459999',
  displayAccountNumber: '0711 2004 5999 9',
  accountName: 'PHUNG QUANG DINH',
  bankName: 'MB Bank (Ngân hàng Quân Đội)',
};

const buildVietQrImageUrl = (amount?: number, description?: string) => {
  const params = new URLSearchParams({
    amount: String(amount || 0),
    addInfo: description || '',
    accountName: PAYMENT_BANK.accountName,
  });

  return `https://img.vietqr.io/image/${PAYMENT_BANK.bankCode}-${PAYMENT_BANK.accountNumber}-compact2.png?${params.toString()}`;
};

const buildQrImageUrl = (qrCode?: string, amount?: number, description?: string, forceVietQr = false) => {
  if (forceVietQr || !qrCode) {
    return buildVietQrImageUrl(amount, description);
  }

  if (/^(https?:\/\/|data:image\/)/i.test(qrCode)) {
    return qrCode;
  }

  return `https://api.qrserver.com/v1/create-qr-code/?size=420x420&margin=12&data=${encodeURIComponent(qrCode)}`;
};

export default function PaymentScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { plan } = useLocalSearchParams<{ plan: string }>();
  const { t } = useLanguage();
  const planNames: Record<string, string> = {
    monthly: t('paymentMonthlyName'),
    yearly: t('paymentYearlyName'),
    lifetime: t('paymentLifetimeName'),
  };

  const [loading, setLoading] = useState<boolean>(true);
  const [redirectingToAuth, setRedirectingToAuth] = useState<boolean>(false);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [pollingActive, setPollingActive] = useState<boolean>(false);
  const [qrLoadFailed, setQrLoadFailed] = useState<boolean>(false);

  useEffect(() => {
    // 1. Tạo liên kết thanh toán PayOS VietQR
    const createPaymentLink = async () => {
      let shouldRedirectToAuth = false;
      try {
        setLoading(true);
        const token = await SecureStore.getItemAsync('user_token');
        if (!token) {
          shouldRedirectToAuth = true;
          setRedirectingToAuth(true);
          router.replace('/auth');
          return;
        }

        const response = await api.post('/api/payment/create-link', { plan });
        setPaymentData(response.data);
        setQrLoadFailed(false);
        setPollingActive(true);
      } catch (error: any) {
        console.error('Lỗi tạo thanh toán:', error);
        const errorMsg = error.response?.data?.error || t('paymentCreateError');
        Alert.alert(t('paymentInitErrorTitle'), errorMsg, [{ text: t('paymentBack'), onPress: () => router.back() }]);
      } finally {
        if (!shouldRedirectToAuth) {
          setLoading(false);
        }
      }
    };

    if (plan) {
      createPaymentLink();
    }
  }, [plan]);

  // 2. Cơ chế Polling kiểm tra trạng thái thanh toán từ PayOS
  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | undefined;

    const checkPaymentStatus = async () => {
      if (!paymentData?.orderCode) return;
      try {
        const response = await api.get(`/api/payment/status/${paymentData.orderCode}`);
        if (response.data.status === 'PAID') {
          setPollingActive(false);
          Alert.alert(
            t('paymentSuccessTitle'),
            t('paymentSuccessDesc'),
            [
              {
                text: t('getStarted'),
                onPress: () => {
                  router.dismissAll();
                  router.replace('/(tabs)');
                },
              },
            ]
          );
        }
      } catch (error) {
        console.error('Lỗi kiểm tra status:', error);
      }
    };

    if (pollingActive && paymentData?.orderCode) {
      intervalId = setInterval(checkPaymentStatus, 3000); // Polling mỗi 3 giây
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [pollingActive, paymentData]);

  const handleCopy = async (text: string, label: string) => {
    await Clipboard.setStringAsync(text);
    Alert.alert(t('copiedTitle'), t('copiedMessage').replace('{label}', label));
  };

  const handleOpenBrowser = () => {
    if (paymentData?.checkoutUrl) {
      Linking.openURL(paymentData.checkoutUrl);
    }
  };

  const qrImageUrl = buildQrImageUrl(
    paymentData?.qrCode,
    paymentData?.amount,
    paymentData?.description,
    qrLoadFailed
  );

  if (loading || redirectingToAuth || !paymentData) {
    return (
      <View style={styles.loadingContainer}>
        {!redirectingToAuth && <ActivityIndicator size="large" color="#4f46e5" />}
        {!redirectingToAuth && <Text style={styles.loadingText}>{t('paymentLoading')}</Text>}
      </View>
    );
  }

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
        <Text style={styles.headerTitle}>{t('paymentPremiumTitle')}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hướng dẫn quét QR */}
        <View style={styles.introCard}>
          <Text style={styles.planName}>{planNames[plan || 'yearly']}</Text>
          <Text style={styles.planAmount}>
            {(paymentData?.amount || 0).toLocaleString('vi-VN')}đ
          </Text>
          <Text style={styles.planDesc}>
            {t('paymentBankInstruction')}
          </Text>
        </View>

        {/* Mã QR Code VietQR */}
        <View style={styles.qrCard}>
          <Image
            source={{ uri: qrImageUrl }}
            style={styles.qrImage}
            resizeMode="contain"
            onError={() => {
              if (!qrLoadFailed) {
                setQrLoadFailed(true);
              }
            }}
          />

          <View style={styles.vietqrLogoRow}>
            <Text style={styles.vietqrText}>VietQR PRO</Text>
            <View style={styles.pulseDot} />
            <Text style={styles.statusLive}>{t('paymentListening')}</Text>
          </View>
        </View>

        {/* Thông tin chuyển khoản text để copy */}
        <View style={styles.detailsCard}>
          <Text style={styles.detailsCardTitle}>{t('paymentManualTransferInfo')}</Text>

          {/* Ngân hàng */}
          <View style={styles.detailRow}>
            <View>
              <Text style={styles.detailLabel}>{t('paymentReceivingBank')}</Text>
              <Text style={styles.detailValue}>{PAYMENT_BANK.bankName}</Text>
            </View>
          </View>
          
          <View style={styles.divider} />

          {/* Chủ tài khoản */}
          <View style={styles.detailRow}>
            <View>
              <Text style={styles.detailLabel}>{t('paymentAccountOwner')}</Text>
              <Text style={styles.detailValue}>{PAYMENT_BANK.accountName}</Text>
            </View>
          </View>
          
          <View style={styles.divider} />

          {/* Số tài khoản */}
          <View style={styles.detailRow}>
            <View>
              <Text style={styles.detailLabel}>{t('paymentAccountNumber')}</Text>
              <Text style={styles.detailValue}>{PAYMENT_BANK.displayAccountNumber}</Text>
            </View>
            <TouchableOpacity 
              style={styles.copyButton} 
              onPress={() => handleCopy(PAYMENT_BANK.accountNumber, t('paymentAccountNumber'))}
              activeOpacity={0.7}
            >
              <Text style={styles.copyButtonText}>{t('copy')}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          {/* Số tiền */}
          <View style={styles.detailRow}>
            <View>
              <Text style={styles.detailLabel}>{t('paymentTransferAmount')}</Text>
              <Text style={[styles.detailValue, { color: '#f97316', fontWeight: 'bold' }]}>
                {(paymentData?.amount || 0).toLocaleString('vi-VN')}đ
              </Text>
            </View>
            <TouchableOpacity 
              style={styles.copyButton} 
              onPress={() => handleCopy(paymentData?.amount?.toString() || '0', t('paymentTransferAmount'))}
              activeOpacity={0.7}
            >
              <Text style={styles.copyButtonText}>{t('copy')}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          {/* Nội dung */}
          <View style={styles.detailRow}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <Text style={styles.detailLabel}>{t('paymentTransferContent')}</Text>
              <Text style={[styles.detailValue, { color: '#4f46e5', fontWeight: 'bold' }]}>
                {paymentData?.description}
              </Text>
            </View>
            <TouchableOpacity 
              style={styles.copyButton} 
              onPress={() => handleCopy(paymentData?.description || '', t('paymentTransferContent'))}
              activeOpacity={0.7}
            >
              <Text style={styles.copyButtonText}>{t('copy')}</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.footerSpace} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 14,
    fontSize: 14,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
    textAlign: 'center',
  },
  
  // HEADER
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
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
    alignItems: 'center',
  },

  // INTRO CARD
  introCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 20,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 2,
  },
  planName: {
    fontSize: 14,
    color: '#64748b',
    fontFamily: 'Quicksand-Bold',
    marginBottom: 4,
  },
  planAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#f97316',
    marginBottom: 10,
  },
  planDesc: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
    fontFamily: 'Quicksand-Medium',
    textAlign: 'center',
  },

  // QR CARD
  qrCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 20,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 2,
  },
  qrImage: {
    width: 210,
    height: 210,
    marginBottom: 14,
  },
  vietqrLogoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vietqrText: {
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#005baa',
    marginRight: 10,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
    marginRight: 6,
  },
  statusLive: {
    fontSize: 11,
    color: '#10b981',
    fontFamily: 'Quicksand-Bold',
  },

  // DETAILS CARD
  detailsCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 18,
    marginBottom: 14,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 2,
  },
  detailsCardTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  detailLabel: {
    fontSize: 11,
    color: '#94a3b8',
    fontFamily: 'Quicksand-Medium',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 13,
    color: '#334155',
    fontFamily: 'Quicksand-Bold',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
  },
  copyButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  copyButtonText: {
    fontSize: 11,
    color: '#2563eb',
    fontFamily: 'Quicksand-Bold',
  },

  // WEB PAY BUTTON
  webPayButton: {
    width: '100%',
    height: 48,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#4f46e5',
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  webPayButtonText: {
    color: '#4f46e5',
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },

  // WAITING CHECKOUT
  waitingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  waitingText: {
    fontSize: 12,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
  },
  footerSpace: {
    height: 40,
  },
});
