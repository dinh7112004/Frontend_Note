import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Image, ActivityIndicator, StatusBar, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useLanguage } from '../../context/LanguageContext';
import { Ionicons, FontAwesome } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../services/api';
import * as SecureStore from 'expo-secure-store';
import { useEffect } from 'react';

const MOODS = {
  1: { color: '#ef4444', bg: '#fef2f2' },
  2: { color: '#f97316', bg: '#fff7ed' },
  3: { color: '#d97706', bg: '#fef3c7' },
  4: { color: '#10b981', bg: '#ecfdf5' },
  5: { color: '#6366f1', bg: '#e0e7ff' },
};

export default function FeedbackScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const moodLabels = {
    1: t('moodTerrible'),
    2: t('moodNotGood'),
    3: t('moodNormal'),
    4: t('moodHappy'),
    5: t('moodExcellent'),
  };

  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [isFocused, setIsFocused] = useState<boolean>(false);

  useEffect(() => {
    const checkAuth = async () => {
      const token = await SecureStore.getItemAsync('user_token');
      if (!token) {
        Alert.alert(
          t('loginRequiredTitle'),
          t('loginRequiredFeedbackDesc'),
          [
            {
              text: t('close'),
              onPress: () => {
                router.back();
              }
            }
          ]
        );
      }
    };
    checkAuth();
  }, []);

  const handleSubmit = async () => {
    if (!comment.trim()) {
      Alert.alert(t('missingInfoTitle'), t('missingFeedbackDesc'));
      return;
    }

    try {
      setLoading(true);
      await api.post('/api/feedback', {
        rating,
        comment: comment.trim(),
      });

      Alert.alert(
        t('thankYouFeedbackTitle'),
        t('feedbackSuccessDesc'),
        [
          {
            text: t('close'),
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || t('feedbackSubmitError');
      Alert.alert(t('error'), errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <TouchableOpacity
            style={styles.backButton}
            activeOpacity={0.8}
            onPress={() => router.back()}
            disabled={loading}
          >
            <Ionicons name="arrow-back" size={20} color="#0f172a" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('rateApp')}</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Card Đánh giá chính */}
          <View style={styles.feedbackCard}>
            {/* Ảnh quyển sổ mặt cười đồng bộ từ trang chủ */}
            <Image
              source={require('../../assets/images/image/empty - Home.png')}
              style={styles.illustration}
              resizeMode="contain"
            />

            <Text style={styles.cardTitle}>{t('feedbackQuestion')}</Text>
            <Text style={styles.cardSubtitle}>
              {t('feedbackSubtitle')}
            </Text>

            {/* Hàng 5 Ngôi sao */}
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((starNum) => (
                <TouchableOpacity
                  key={starNum}
                  activeOpacity={0.7}
                  disabled={loading}
                  onPress={() => setRating(starNum)}
                  style={styles.starTouchable}
                >
                  <FontAwesome
                    name={starNum <= rating ? 'star' : 'star-o'}
                    size={32}
                    color={starNum <= rating ? '#ffb800' : '#cbd5e1'}
                  />
                </TouchableOpacity>
              ))}
            </View>

            {/* Nhãn trạng thái cảm xúc */}
            <View style={[styles.moodBadge, { backgroundColor: MOODS[rating as keyof typeof MOODS].bg }]}>
              <Text style={[styles.moodText, { color: MOODS[rating as keyof typeof MOODS].color }]}>
                {moodLabels[rating as keyof typeof moodLabels]}
              </Text>
            </View>

            {/* Ô nhập ý kiến đóng góp */}
            <View style={[
              styles.inputWrapper,
              isFocused ? styles.inputWrapperFocused : styles.inputWrapperUnfocused
            ]}>
              <TextInput
                style={styles.textInput}
                placeholder={t('feedbackPlaceholder')}
                placeholderTextColor="#94a3b8"
                multiline
                numberOfLines={4}
                value={comment}
                onChangeText={setComment}
                maxLength={500}
                textAlignVertical="top"
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                editable={!loading}
              />
              <Text style={styles.charCount}>{comment.length}/500</Text>
            </View>

            {/* Nút gửi đánh giá */}
            <TouchableOpacity
              style={styles.submitButton}
              activeOpacity={0.8}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.submitButtonText}>{t('submitReview')}</Text>
              )}
            </TouchableOpacity>

          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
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

  // SCROLL CONTAINER
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    alignItems: 'center',
  },

  // CARD CONTAINER
  feedbackCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 20,
    alignItems: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 2,
    marginTop: 8,
  },
  illustration: {
    width: 110,
    height: 110,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
    marginBottom: 8,
    textAlign: 'center',
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
    marginBottom: 20,
  },

  // STARS ROW
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  starTouchable: {
    padding: 4,
    marginHorizontal: 4,
  },

  // MOOD BADGE
  moodBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 20,
  },
  moodText: {
    fontSize: 13,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },

  // INPUT WRAPPER
  inputWrapper: {
    width: '100%',
    borderWidth: 1.5,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    padding: 12,
    marginBottom: 20,
  },
  inputWrapperFocused: {
    borderColor: '#6366f1',
    backgroundColor: '#ffffff',
  },
  inputWrapperUnfocused: {
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
  },
  textInput: {
    height: 100,
    fontSize: 13,
    color: '#334155',
    fontFamily: 'Quicksand-Medium',
  },
  charCount: {
    alignSelf: 'flex-end',
    fontSize: 11,
    color: '#94a3b8',
    fontFamily: 'Quicksand-Medium',
    marginTop: 4,
  },

  // SUBMIT BUTTON
  submitButton: {
    width: '100%',
    height: 48,
    backgroundColor: '#4f46e5',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
});
