import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, Platform, Dimensions, BackHandler } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useBooks } from '../context/BookContext';
import { useLanguage } from '../context/LanguageContext';

const { height } = Dimensions.get('window');

type Plan = 'monthly' | 'yearly' | 'lifetime';

const PLAN_RANK: Record<Plan, number> = {
  monthly: 1,
  yearly: 2,
  lifetime: 3,
};

export default function PremiumScreen() {
  const router = useRouter();
  const { trialExpired } = useLocalSearchParams<{ trialExpired: string }>();
  const { premiumPlan } = useBooks();
  const { t } = useLanguage();
  const [selectedPlan, setSelectedPlan] = useState<Plan>('yearly');
  const currentPlan = ['monthly', 'yearly', 'lifetime'].includes(premiumPlan || '') ? premiumPlan as Plan : null;
  const features = [
    t('premiumFeatureUnlimitedBooks'),
    t('premiumFeatureUnlimitedPeople'),
    t('premiumFeatureFullExport'),
    t('premiumFeatureICloudBackup'),
    t('premiumFeaturePasscode'),
    t('premiumFeatureNoAds'),
  ];
  const plans: Array<{
    id: Plan;
    name: string;
    sub: string;
    upgradeSub?: string;
    price: string;
    period?: string;
    popular?: boolean;
  }> = [
    {
      id: 'monthly',
      name: t('premiumMonthlyPlan'),
      sub: t('premiumMonthlyDesc'),
      price: '49.000đ',
      period: t('premiumMonthPeriod'),
    },
    {
      id: 'yearly',
      name: t('premiumYearlyPlan'),
      sub: t('premiumYearlyDesc'),
      upgradeSub: t('premiumYearlyUpgradeShortDesc'),
      price: '149.000đ',
      period: t('premiumYearPeriod'),
      popular: true,
    },
    {
      id: 'lifetime',
      name: t('premiumLifetimePlan'),
      sub: t('premiumLifetimeShortDesc'),
      price: '495.000đ',
    },
  ];

  useEffect(() => {
    if (trialExpired === 'true') {
      const backAction = () => {
        return true; // Chặn phím Back vật lý trên Android
      };
      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction
      );
      return () => backHandler.remove();
    }
  }, [trialExpired]);

  useEffect(() => {
    if (currentPlan) {
      setSelectedPlan(currentPlan);
    }
  }, [currentPlan]);

  // Điều chỉnh tỷ lệ kích thước dựa trên chiều cao màn hình để luôn vừa vặn 1 trang
  const isShortScreen = height < 750;
  const selectedRank = PLAN_RANK[selectedPlan];
  const currentRank = currentPlan ? PLAN_RANK[currentPlan] : 0;
  const isCurrentPlan = selectedPlan === currentPlan;
  const isLowerPlan = !!currentPlan && selectedRank < currentRank;
  const isDisabled = isCurrentPlan || isLowerPlan || currentPlan === 'lifetime';
  const buttonText = isCurrentPlan
    ? t('premiumCurrentPlanBadge')
    : isLowerPlan
      ? t('premiumLowerPlanButton')
      : t('premiumUpgradeNow');

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={[styles.header, trialExpired === 'true' && { justifyContent: 'flex-end', borderBottomWidth: 0 }]}>
        {trialExpired === 'true' ? (
          <TouchableOpacity 
            style={styles.loginTextBtn} 
            activeOpacity={0.8}
            onPress={() => router.push('/auth')}
          >
            <Text style={styles.loginText}>{t('login')}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={styles.closeButton} 
            activeOpacity={0.8}
            onPress={() => router.back()}
          >
            <Ionicons name="close" size={18} color="#0f172a" />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.mainContent}>
        {/* Logo and Title */}
        <View style={[styles.logoContainer, isShortScreen && { marginBottom: 10 }]}>
          <Image 
            source={require('../assets/images/image/Premium.png')} 
            style={[styles.logoImage, isShortScreen ? { width: 90, height: 90 } : { width: 110, height: 110 }]}
            resizeMode="contain"
          />
          <Text style={[styles.title, isShortScreen && { fontSize: 18, marginTop: 6 }, trialExpired === 'true' && { color: '#ef4444' }]}>
            {trialExpired === 'true' ? t('premiumTrialExpiredTitle') : t('premiumTitle')}
          </Text>
          {trialExpired === 'true' && (
            <Text style={styles.expiredAlertText}>
              {t('premiumTrialExpiredDesc')}
            </Text>
          )}
        </View>

        {/* Feature List */}
        <View style={[styles.featuresContainer, isShortScreen && { marginBottom: 12, paddingVertical: 6 }]}>
          {features.map((feature, index) => (
            <View key={index} style={[styles.featureItem, isShortScreen ? { paddingVertical: 5 } : { paddingVertical: 7 }]}>
              <View style={styles.checkIconWrapper}>
                <Ionicons name="checkmark" size={12} color="#f97316" />
              </View>
              <Text style={[styles.featureText, isShortScreen && { fontSize: 13 }]}>{feature}</Text>
            </View>
          ))}
        </View>

        {/* Plans Selection */}
        <View style={[styles.plansContainer, isShortScreen && { marginBottom: 15 }]}>
          {plans.map((plan, index) => {
            const selected = selectedPlan === plan.id;
            const isCurrent = currentPlan === plan.id;
            const isLower = !!currentPlan && PLAN_RANK[plan.id] < currentRank;
            return (
              <TouchableOpacity
                key={plan.id}
                style={[
                  styles.planCard,
                  selected ? styles.activePlanCard : styles.inactivePlanCard,
                  isCurrent && styles.currentPlanCard,
                  isLower && styles.lowerPlanCard,
                  isShortScreen
                    ? { minHeight: 54, paddingVertical: 8, marginBottom: index === plans.length - 1 ? 0 : 8 }
                    : { minHeight: 58, paddingVertical: 10, marginBottom: index === plans.length - 1 ? 0 : 10 }
                ]}
                activeOpacity={0.95}
                onPress={() => setSelectedPlan(plan.id)}
              >
                {plan.popular && (
                  <View style={[styles.selectedTag, isShortScreen && { top: -10 }]}>
                    <Text style={styles.selectedTagText}>
                      {t('premiumPopular')}
                    </Text>
                  </View>
                )}

                <View style={styles.planRadioRow}>
                  <View style={styles.planRadioAndText}>
                    <View style={[
                      styles.radioButton,
                      selected && styles.radioButtonActive
                    ]}>
                      {selected && <View style={styles.radioButtonInner} />}
                    </View>
                    <View style={styles.planInfo}>
                      <View style={styles.planTitleRow}>
                        <Text style={styles.planName}>{plan.name}</Text>
                        {isCurrent && (
                          <View style={styles.currentPlanBadge}>
                            <Text style={styles.currentPlanBadgeText}>{t('premiumCurrentPlanBadge')}</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.planSub}>
                        {currentPlan === 'monthly' && plan.upgradeSub ? plan.upgradeSub : plan.sub}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.planPriceContainer}>
                    <Text style={styles.planPrice}>{plan.price}</Text>
                    {plan.period && <Text style={styles.planPeriod}>{plan.period}</Text>}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Upgrade Button */}
        <TouchableOpacity
          style={[
            styles.upgradeButton,
            isShortScreen ? { height: 48, marginBottom: 15 } : { height: 52, marginBottom: 20 },
            isDisabled && { backgroundColor: '#cbd5e1', shadowOpacity: 0 }
          ]}
          activeOpacity={0.9}
          disabled={isDisabled}
          onPress={() => router.push({ pathname: '/premium/payment', params: { plan: selectedPlan } })}
        >
          <Text style={[styles.upgradeButtonText, isDisabled && { color: '#64748b' }]}>{buttonText}</Text>
        </TouchableOpacity>

        {/* Footer Links */}
        <View style={styles.footerLinks}>
          <TouchableOpacity><Text style={styles.footerLinkText}>{t('privacy')}</Text></TouchableOpacity>
          <Text style={styles.footerDivider}>|</Text>
          <TouchableOpacity><Text style={styles.footerLinkText}>{t('restore')}</Text></TouchableOpacity>
          <Text style={styles.footerDivider}>|</Text>
          <TouchableOpacity><Text style={styles.footerLinkText}>{t('terms')}</Text></TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fffdf9',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 5 : 15,
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  mainContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between', // Phân bổ đều các cụm giao diện trong 1 trang
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 10 : 20,
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: 5,
    marginBottom: 15,
  },
  logoImage: {
    width: 110,
    height: 110,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: '#ea580c',
    letterSpacing: 0.5,
    marginTop: 8,
  },
  featuresContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    paddingVertical: 10,
    paddingHorizontal: 20,
    width: '100%',
    marginBottom: 15,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
  },
  checkIconWrapper: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ffedd5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  featureText: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '500',
  },
  plansContainer: {
    width: '100%',
    marginBottom: 20,
  },
  planCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 2,
    justifyContent: 'center',
  },
  activePlanCard: {
    borderColor: '#f97316',
    backgroundColor: '#fff7ed',
  },
  currentPlanCard: {
    backgroundColor: '#fff7ed',
  },
  lowerPlanCard: {
    opacity: 0.75,
  },
  inactivePlanCard: {
    borderColor: '#f1f5f9',
  },
  selectedPlanCard: {
    position: 'relative',
  },
  selectedTag: {
    position: 'absolute',
    top: -11,
    right: 20,
    backgroundColor: '#f97316',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 8,
  },
  selectedTagText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '900',
  },
  planRadioRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flex: 1,
  },
  planRadioAndText: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 10,
  },
  radioButton: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  radioButtonActive: {
    borderColor: '#f97316',
  },
  radioButtonInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#f97316',
  },
  planInfo: {
    flex: 1,
    minWidth: 0,
  },
  planTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  planName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  currentPlanBadge: {
    backgroundColor: '#ffedd5',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginLeft: 8,
  },
  currentPlanBadgeText: {
    color: '#c2410c',
    fontSize: 9,
    fontWeight: '900',
  },
  planSub: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 1,
  },
  planPriceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'flex-end',
    width: 112,
    alignSelf: 'center',
  },
  planPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  planPeriod: {
    fontSize: 10,
    color: '#64748b',
  },
  upgradeButton: {
    backgroundColor: '#f97316',
    width: '100%',
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#f97316',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  upgradeButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  footerLinks: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    marginTop: 5,
  },
  footerLinkText: {
    fontSize: 11,
    color: '#94a3b8',
  },
  footerDivider: {
    fontSize: 11,
    color: '#cbd5e1',
    marginHorizontal: 6,
  },
  loginTextBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  loginText: {
    fontSize: 12,
    color: '#2563eb',
    fontWeight: 'bold',
  },
  expiredAlertText: {
    color: '#ef4444',
    fontFamily: 'Quicksand-Medium',
    fontSize: 12,
    marginTop: 6,
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 18,
  },
});
