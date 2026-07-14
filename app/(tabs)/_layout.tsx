import { Tabs, useRouter } from 'expo-router';
import { Image, Platform, StyleSheet } from 'react-native';
import React, { useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useBooks } from '../../context/BookContext';

const ICONS = {
  home: {
    active: require('../../assets/images/icon/Home bold.png'),
    inactive: require('../../assets/images/icon/Home.png'),
  },
  list: {
    active: require('../../assets/images/icon/Component 58 – 20.png'),
    inactive: require('../../assets/images/icon/Component 58 – 2.png'),
  },
  stats: {
    active: require('../../assets/images/icon/Component 59 – 3.png'),
    inactive: require('../../assets/images/icon/Component 59 – 2.png'),
  },
  settings: {
    active: require('../../assets/images/icon/Component 60 – 3.png'),
    inactive: require('../../assets/images/icon/Component 60 – 2.png'),
  },
};

export default function TabLayout() {
  const { t } = useLanguage();
  const router = useRouter();
  const { isPremium, isTrialExpired } = useBooks();

  useEffect(() => {
    if (isTrialExpired && !isPremium) {
      router.replace({ pathname: '/premium', params: { trialExpired: 'true' } });
    }
  }, [isTrialExpired, isPremium]);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#000000', // Đen khi active
        tabBarInactiveTintColor: '#8e8e93', // Xám khi inactive
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopColor: '#e5e7eb',
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingTop: 8,
          paddingBottom: Platform.OS === 'ios' ? 28 : 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
          marginTop: 4,
          fontFamily: 'Quicksand-Medium',
        },
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabHome'),
          tabBarIcon: ({ focused }) => (
            <Image
              source={focused ? ICONS.home.active : ICONS.home.inactive}
              style={styles.tabIcon}
              resizeMode="contain"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="list"
        options={{
          title: t('tabList'),
          tabBarIcon: ({ focused }) => (
            <Image
              source={focused ? ICONS.list.active : ICONS.list.inactive}
              style={styles.tabIcon}
              resizeMode="contain"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: t('tabStats'),
          tabBarIcon: ({ focused }) => (
            <Image
              source={focused ? ICONS.stats.active : ICONS.stats.inactive}
              style={styles.tabIcon}
              resizeMode="contain"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('tabSettings'),
          tabBarIcon: ({ focused }) => (
            <Image
              source={focused ? ICONS.settings.active : ICONS.settings.inactive}
              style={styles.tabIcon}
              resizeMode="contain"
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabIcon: {
    width: 24,
    height: 24,
  },
});
