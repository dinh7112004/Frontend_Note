import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, Text, View, Image, Dimensions, TouchableOpacity, ScrollView, NativeSyntheticEvent, NativeScrollEvent, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import * as FileSystem from 'expo-file-system/legacy';
import { useLanguage } from '../context/LanguageContext';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: 1,
    image: require('../assets/images/image/onboarding 1.png'),
    titleKey: 'onboardingTitle1',
    descriptionKey: 'onboardingDesc1',
  },
  {
    id: 2,
    image: require('../assets/images/image/onboarding 2.png'),
    titleKey: 'onboardingTitle2',
    descriptionKey: 'onboardingDesc2',
  },
  {
    id: 3,
    image: require('../assets/images/image/onboarding 3.png'),
    titleKey: 'onboardingTitle3',
    descriptionKey: 'onboardingDesc3',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkAppLockStatus = async () => {
      try {
        // Kiểm tra xem đây có phải là lần cài đặt mới/cài đặt lại hay không (dùng Sandbox filesystem để kiểm tra)
        const flagPath = `${FileSystem.documentDirectory}app_installed_flag.txt`;
        const flagExists = await FileSystem.getInfoAsync(flagPath);

        if (!flagExists.exists) {
          // Lần cài đặt mới/cài lại: iOS Keychain có thể còn sót key cũ, nên dọn sạch trạng thái phiên.
          const keysToReset = [
            'app_passcode_key',
            'user_token',
            'app_has_onboarded',
            'app_user_is_premium',
            'app_user_premium_plan',
            'app_guest_id',
          ];

          await Promise.all(keysToReset.map((key) => SecureStore.deleteItemAsync(key)));
          await SecureStore.setItemAsync('app_sync_enabled', 'false');
          
          // Ghi file cờ đánh dấu đã cài đặt
          await FileSystem.writeAsStringAsync(flagPath, 'installed');
        }

        // 1. Chỉ khóa app khi còn phiên đăng nhập. Logout phải về trạng thái sạch.
        const token = await SecureStore.getItemAsync('user_token');
        const savedPasscode = await SecureStore.getItemAsync('app_passcode_key');
        if (savedPasscode && token) {
          router.replace('/settings/passcode?mode=unlock');
          return;
        }

        if (savedPasscode && !token) {
          await SecureStore.deleteItemAsync('app_passcode_key');
        }

        // 2. Kiểm tra xem người dùng đã hoàn thành onboarding chưa
        const onboarded = await SecureStore.getItemAsync('app_has_onboarded');
        if (onboarded === 'true') {
          router.replace('/(tabs)');
          return;
        }
      } catch (e) {
        console.error('Lỗi khi kiểm tra bảo mật & onboarding:', e);
      } finally {
        setChecking(false);
      }
    };

    checkAppLockStatus();
  }, []);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const scrollOffset = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollOffset / width);
    setActiveIndex(index);
  };

  const handleNext = async () => {
    if (activeIndex < SLIDES.length - 1) {
      scrollViewRef.current?.scrollTo({
        x: (activeIndex + 1) * width,
        animated: true,
      });
      setActiveIndex(activeIndex + 1);
    } else {
      // Đánh dấu đã hoàn tất onboarding
      await SecureStore.setItemAsync('app_has_onboarded', 'true');
      router.replace('/(tabs)');
    }
  };

  if (checking) {
    return null; // Không hiển thị gì trong lúc check điều hướng tránh bị nhấp nháy giao diện
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Slides Scroll */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        bounces={false}
        scrollEventThrottle={16}
        style={styles.scrollStyle}
      >
        {SLIDES.map((slide) => (
          <View key={slide.id} style={styles.slide}>
            <View style={styles.imageContainer}>
              <Image source={slide.image} style={styles.image} resizeMode="contain" />
            </View>
            <View style={styles.textContainer}>
            <Text style={styles.title}>{t(slide.titleKey as any)}</Text>
            <Text style={styles.description}>{t(slide.descriptionKey as any)}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Indicator & Navigation Button */}
      <View style={styles.footerContainer}>
        {/* Indicator dots */}
        <View style={styles.indicatorContainer}>
          {SLIDES.map((_, index) => (
            <View
              key={index}
              style={[
                styles.indicatorDot,
                activeIndex === index ? styles.activeDot : styles.inactiveDot,
              ]}
            />
          ))}
        </View>

        {/* Next Button */}
        <TouchableOpacity style={styles.button} onPress={handleNext} activeOpacity={0.8}>
          <Text style={styles.buttonText}>{t('continueBtn')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollStyle: {
    flex: 1,
  },
  slide: {
    width: width,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  imageContainer: {
    flex: 0.55,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    paddingTop: 20,
  },
  image: {
    width: width * 0.85,
    height: '100%',
  },
  textContainer: {
    flex: 0.35,
    alignItems: 'center',
    justifyContent: 'flex-start',
    width: '100%',
    paddingTop: 10,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
    lineHeight: 34,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif-medium',
    marginBottom: 16,
  },
  description: {
    fontSize: 15,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 10,
  },
  footerContainer: {
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 20 : 30,
    alignItems: 'center',
  },
  indicatorContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 35,
  },
  indicatorDot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  activeDot: {
    width: 20,
    backgroundColor: '#4f46e5',
  },
  inactiveDot: {
    width: 8,
    backgroundColor: '#cbd5e1',
  },
  button: {
    backgroundColor: '#4f46e5',
    width: '100%',
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
