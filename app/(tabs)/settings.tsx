import React, { useState } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, Alert, StatusBar, Dimensions, Share } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../../context/LanguageContext';
import { deletePasscode, hasPasscode } from '../../utils/secureStore';
import * as SecureStore from 'expo-secure-store';
import { useBooks } from '../../context/BookContext';

const { width } = Dimensions.get('window');

type PremiumPlan = 'monthly' | 'yearly' | 'lifetime';

// Custom Switch chắc chắn, không méo mó, không ẻo lả
const CustomSwitch = ({ value, onValueChange }: { value: boolean; onValueChange: (val: boolean) => void }) => {
  return (
    <TouchableOpacity 
      activeOpacity={0.8}
      onPress={() => onValueChange(!value)}
      style={[
        styles.switchBg, 
        value ? styles.switchBgActive : styles.switchBgInactive
      ]}
    >
      <View style={[
        styles.switchThumb,
        value ? styles.switchThumbActive : styles.switchThumbInactive
      ]} />
    </TouchableOpacity>
  );
};

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, hideAmount, changeHideAmount } = useLanguage();
  const { refreshBooks, isPremium, premiumPlan } = useBooks();
  const currentPremiumPlan = ['monthly', 'yearly', 'lifetime'].includes(premiumPlan || '')
    ? premiumPlan as PremiumPlan
    : null;
  const premiumPlanLabels: Record<PremiumPlan, string> = {
    monthly: t('premiumMonthlyPlan'),
    yearly: t('premiumYearlyPlan'),
    lifetime: t('premiumLifetimePlan'),
  };
  const premiumUpgradeText: Record<PremiumPlan, string> = {
    monthly: t('premiumMonthlyUpgradeDesc'),
    yearly: t('premiumYearlyUpgradeDesc'),
    lifetime: t('premiumLifetimeDesc'),
  };

  // State quản lý các nút Switch gạt bật/tắt
  const [passcodeEnabled, setPasscodeEnabled] = useState(false);
  const [syncEnabled, setSyncEnabled] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Đọc trạng thái khóa mật mã và đồng bộ mỗi khi màn hình được Focus
  useFocusEffect(
    React.useCallback(() => {
      const checkSettings = async () => {
        const enabled = await hasPasscode();
        setPasscodeEnabled(enabled);

        const savedSync = await SecureStore.getItemAsync('app_sync_enabled');
        setSyncEnabled(savedSync === 'true');

        const token = await SecureStore.getItemAsync('user_token');
        setIsLoggedIn(!!token);
      };
      checkSettings();
    }, [])
  );

  const handlePasscodeSwitch = async (val: boolean) => {
    const enabled = await hasPasscode();
    if (val && !enabled) {
      // Bật -> chuyển sang màn hình thiết lập mật mã
      router.push('/settings/passcode?mode=setup');
    } else if (!val && enabled) {
      // Tắt -> chuyển sang màn hình nhập mật mã hiện tại để tắt
      router.push('/settings/passcode?mode=disable');
    }
  };

  const handleSyncSwitch = async (val: boolean) => {
    if (val) {
      // Bật đồng bộ
      const token = await SecureStore.getItemAsync('user_token');
      if (!token) {
        // Chưa đăng nhập -> Điều hướng sang màn hình login/register
        router.push('/auth');
      } else {
        // Đã đăng nhập -> Bật đồng bộ đám mây
        await SecureStore.setItemAsync('app_sync_enabled', 'true');
        setSyncEnabled(true);
        Alert.alert(t('success'), t('cloudSyncEnabledDesc'));
      }
    } else {
      // Tắt đồng bộ
      await SecureStore.setItemAsync('app_sync_enabled', 'false');
      setSyncEnabled(false);
    }
  };

  const handleLogout = async () => {
    const token = await SecureStore.getItemAsync('user_token');
    if (!token) {
      Alert.alert(t('warning'), t('notLoggedInLogoutDesc'));
      return;
    }

    Alert.alert(
      t('logout'),
      t('logoutDesc'),
      [
        { text: t('cancel'), style: 'cancel' },
        { 
          text: t('logout'), 
          style: 'destructive',
          onPress: async () => {
            await SecureStore.deleteItemAsync('user_token');
            await SecureStore.setItemAsync('app_sync_enabled', 'false');
            await SecureStore.deleteItemAsync('app_user_is_premium');
            await SecureStore.deleteItemAsync('app_user_premium_plan');
            await deletePasscode();
            setSyncEnabled(false);
            setPasscodeEnabled(false);
            setIsLoggedIn(false);
            await refreshBooks();
            Alert.alert(t('success'), t('logoutSuccessDesc'));
          }
        }
      ]
    );
  };

  const handleRateApp = async () => {
    const token = await SecureStore.getItemAsync('user_token');
    if (!token) {
      Alert.alert(
        t('loginRequiredTitle'),
        t('loginRequiredFeedbackDesc'),
        [
          { text: t('cancel'), style: 'cancel' },
          { text: t('login'), onPress: () => router.push('/auth') }
        ]
      );
      return;
    }
    router.push('/settings/feedback');
  };

  const handleShareApp = async () => {
    try {
      await Share.share({
        message: t('shareAppMessage'),
      });
    } catch (error: any) {
      Alert.alert(t('error'), error.message);
    }
  };

  const handleUnderDevelopment = (title: string) => {
    Alert.alert(t('warning'), title);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.headerTitle}>{t('settingsTitle')}</Text>
      </View>

      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* BANNER PREMIUM NÂNG CẤP */}
        {currentPremiumPlan === 'lifetime' ? null : isPremium && currentPremiumPlan ? (
          <View style={[styles.premiumBanner, { backgroundColor: '#fffbeb', borderColor: '#fcd34d', borderWidth: 1 }]}>
            <View style={styles.premiumHeader}>
              <FontAwesome5 name="crown" size={28} color="#f59e0b" style={{ marginRight: 12, marginTop: 4 }} />
              <View style={styles.premiumHeaderTextWrapper}>
                <Text style={[styles.premiumTitle, { color: '#78350f' }]}>
                  {t('premiumAccountPrefix')} - {premiumPlanLabels[currentPremiumPlan]}
                </Text>
                <Text style={[styles.premiumDesc, { color: '#92400e', fontSize: 12 }]}>
                  {premiumUpgradeText[currentPremiumPlan]}
                </Text>
              </View>
            </View>

            <TouchableOpacity 
              style={[styles.premiumBtn, { backgroundColor: '#f59e0b', width: '100%', alignItems: 'center', justifyContent: 'center' }]} 
              activeOpacity={0.8}
              onPress={() => router.push('/premium')}
            >
              <Text style={[styles.premiumBtnText, { color: '#78350f' }]}>{t('premiumUpgradeHigher')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.premiumBanner}>
            <View style={styles.premiumHeader}>
              <Image 
                source={require('../../assets/images/icon/Group 24821.png')} 
                style={styles.premiumCrownIcon} 
                resizeMode="contain"
              />
              <View style={styles.premiumHeaderTextWrapper}>
                <Text style={styles.premiumTitle}>{t('premiumTitle')}</Text>
                <Text style={styles.premiumDesc}>
                  {t('premiumDesc')}
                </Text>
              </View>
            </View>

            <TouchableOpacity 
              style={styles.premiumBtn} 
              activeOpacity={0.9}
              onPress={() => router.push('/premium')}
            >
              <Text style={styles.premiumBtnText}>{t('premiumBtn')}</Text>
            </TouchableOpacity>

            <Text style={styles.premiumSubDesc}>{t('premiumSub')}</Text>
          </View>
        )}

        {/* NHÓM CÀI ĐẶT 1: Cài đặt cơ bản */}
        <View style={styles.menuGroup}>
          <TouchableOpacity 
            style={styles.menuItem} 
            activeOpacity={0.7}
            onPress={() => router.push('/settings/basic')}
          >
            <View style={styles.menuItemLeft}>
              <Image 
                source={require('../../assets/images/icon/Component 88 – 3.png')} 
                style={styles.menuIcon} 
                resizeMode="contain" 
              />
              <Text style={styles.menuText}>{t('basicSettings')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#cbd5e1" />
          </TouchableOpacity>
        </View>

        {/* NHÓM CÀI ĐẶT 2: Bảo mật & Dữ liệu */}
        <View style={styles.menuGroup}>
          {/* Khóa mật mã */}
          <View style={styles.menuItemRow}>
            <View style={styles.menuItemLeft}>
              <Image 
                source={require('../../assets/images/icon/Component 79 – 3.png')} 
                style={styles.menuIcon} 
                resizeMode="contain" 
              />
              <Text style={styles.menuText}>{t('passcodeLock')}</Text>
            </View>
             <CustomSwitch
              onValueChange={handlePasscodeSwitch}
              value={passcodeEnabled}
            />
          </View>
          <View style={styles.divider} />

          {/* Ẩn số tiền */}
          <View style={styles.menuItemRow}>
            <View style={styles.menuItemLeft}>
              <Image 
                source={require('../../assets/images/icon/Component 80 – 3.png')} 
                style={styles.menuIcon} 
                resizeMode="contain" 
              />
              <Text style={styles.menuText}>{t('hideAmount')}</Text>
            </View>
            <CustomSwitch
              onValueChange={changeHideAmount}
              value={hideAmount}
            />
          </View>
          <View style={styles.divider} />

          {/* Đồng bộ Cloud */}
          <View style={styles.menuItemRow}>
            <View style={styles.menuItemLeft}>
              <Image 
                source={require('../../assets/images/icon/Component 81 – 2.png')} 
                style={styles.menuIcon} 
                resizeMode="contain" 
              />
              <Text style={styles.menuText}>{t('cloudSync')}</Text>
            </View>
             <CustomSwitch
              onValueChange={handleSyncSwitch}
              value={syncEnabled}
            />
          </View>
          <View style={styles.divider} />

          {/* Thùng rác */}
          <TouchableOpacity 
            style={styles.menuItem} 
            activeOpacity={0.7}
            onPress={() => router.push('/settings/trash')}
          >
            <View style={styles.menuItemLeft}>
              <Image 
                source={require('../../assets/images/icon/Component 62 – 15.png')} 
                style={styles.menuIcon} 
                resizeMode="contain" 
              />
              <Text style={styles.menuText}>{t('trash')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#cbd5e1" />
          </TouchableOpacity>

        </View>

        {/* NHÓM CÀI ĐẶT 3: Thông tin pháp lý & tương tác */}
        <View style={styles.menuGroup}>
          {/* Điều khoản sử dụng */}
          <TouchableOpacity 
            style={styles.menuItem} 
            activeOpacity={0.7}
            onPress={() => router.push('/settings/terms')}
          >
            <View style={styles.menuItemLeft}>
              <Image 
                source={require('../../assets/images/icon/Component 84 – 3.png')} 
                style={styles.menuIcon} 
                resizeMode="contain" 
              />
              <Text style={styles.menuText}>{t('terms')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#cbd5e1" />
          </TouchableOpacity>
          <View style={styles.divider} />

          {/* Chính sách bảo mật */}
          <TouchableOpacity 
            style={styles.menuItem} 
            activeOpacity={0.7}
            onPress={() => router.push('/settings/privacy')}
          >
            <View style={styles.menuItemLeft}>
              <Image 
                source={require('../../assets/images/icon/Component 83 – 3.png')} 
                style={styles.menuIcon} 
                resizeMode="contain" 
              />
              <Text style={styles.menuText}>{t('privacy')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#cbd5e1" />
          </TouchableOpacity>
          <View style={styles.divider} />

          {/* Viết đánh giá */}
          <TouchableOpacity 
            style={styles.menuItem} 
            activeOpacity={0.7}
            onPress={handleRateApp}
          >
            <View style={styles.menuItemLeft}>
              <Image 
                source={require('../../assets/images/icon/Component 86 – 3.png')} 
                style={styles.menuIcon} 
                resizeMode="contain" 
              />
              <Text style={styles.menuText}>{t('rateApp')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#cbd5e1" />
          </TouchableOpacity>
          <View style={styles.divider} />

          {/* Chia sẻ ứng dụng */}
          <TouchableOpacity 
            style={styles.menuItem} 
            activeOpacity={0.7}
            onPress={handleShareApp}
          >
            <View style={styles.menuItemLeft}>
              <Image 
                source={require('../../assets/images/icon/Component 87 – 3.png')} 
                style={styles.menuIcon} 
                resizeMode="contain" 
              />
              <Text style={styles.menuText}>{t('shareApp')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#cbd5e1" />
          </TouchableOpacity>
        </View>

        {/* NHÓM CÀI ĐẶT 4: Đăng xuất riêng biệt dưới cùng */}
        <View style={[styles.menuGroup, { marginBottom: 36 }]}>
          <TouchableOpacity 
            style={styles.menuItem} 
            activeOpacity={0.7}
            onPress={handleLogout}
          >
            <View style={styles.menuItemLeft}>
              <Ionicons name="log-out-outline" size={20} color="#ef4444" style={{ marginRight: 12, marginLeft: 2 }} />
              <Text style={[styles.menuText, { color: '#ef4444' }]}>{t('logout')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#cbd5e1" />
          </TouchableOpacity>
        </View>

      </ScrollView>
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
    paddingHorizontal: 20,
    paddingBottom: 10,
    backgroundColor: '#ffffff',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },

  // SCROLL SCENE
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },

  // BANNER PREMIUM
  premiumBanner: {
    backgroundColor: '#fffdf5',
    borderColor: '#fde047',
    borderWidth: 1,
    borderRadius: 20,
    marginHorizontal: 20,
    marginTop: 15,
    marginBottom: 20,
    padding: 20,
    shadowColor: '#fef08a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  premiumHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  premiumCrownIcon: {
    width: 44,
    height: 44,
    marginRight: 16,
  },
  premiumHeaderTextWrapper: {
    flex: 1,
  },
  premiumTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#854d0e',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  premiumDesc: {
    fontSize: 13,
    color: '#a16207',
    fontFamily: 'Quicksand-Medium',
    lineHeight: 18,
  },
  premiumBtn: {
    backgroundColor: '#eab308',
    borderRadius: 14,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#eab308',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 2,
  },
  premiumBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
  premiumSubDesc: {
    fontSize: 12,
    color: '#ca8a04',
    fontFamily: 'Quicksand-Medium',
    textAlign: 'center',
  },

  // DANH MỤC CARD MENU
  menuGroup: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.01,
    shadowRadius: 6,
    elevation: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  menuItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuIcon: {
    width: 22,
    height: 22,
    marginRight: 14,
  },
  menuText: {
    fontSize: 14.5,
    color: '#1e293b',
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
  },

  // SWITCH TOGGLE STYLES (Độ phản hồi chắc chắn, không méo mó, không ẻo lả)
  switchBg: {
    width: 44,
    height: 24,
    borderRadius: 12,
    padding: 2,
    justifyContent: 'center',
  },
  switchBgActive: {
    backgroundColor: '#22c55e',
  },
  switchBgInactive: {
    backgroundColor: '#cbd5e1',
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
    elevation: 2,
  },
  switchThumbActive: {
    alignSelf: 'flex-end',
  },
  switchThumbInactive: {
    alignSelf: 'flex-start',
  },
});
