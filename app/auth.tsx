import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ActivityIndicator, StatusBar, Alert, Dimensions, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useLanguage } from '../context/LanguageContext';
import { useBooks } from '../context/BookContext';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../services/api';
import * as SecureStore from 'expo-secure-store';

const { width } = Dimensions.get('window');

export default function AuthScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { refreshBooks } = useBooks();

  const [isLogin, setIsLogin] = useState(true); // Toggle giữa Đăng nhập và Đăng ký
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [securePassword, setSecurePassword] = useState(true);
  const [secureConfirmPassword, setSecureConfirmPassword] = useState(true);

  const handleSubmit = async () => {
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      Alert.alert(t('error'), t('authEmailPasswordRequired'));
      return;
    }

    if (!isLogin && cleanPassword !== confirmPassword.trim()) {
      Alert.alert(t('error'), t('authPasswordMismatch'));
      return;
    }

    try {
      setLoading(true);
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const response = await api.post(endpoint, {
        email: cleanEmail,
        password: cleanPassword,
      });

      const { token } = response.data;
      
      // 1. Lưu token bảo mật
      await SecureStore.setItemAsync('user_token', token);
      
      // 2. Kích hoạt cờ đồng bộ Cloud
      await SecureStore.setItemAsync('app_sync_enabled', 'true');

      // 3. Cập nhật lại danh sách sổ chính chủ từ backend
      await refreshBooks();

      Alert.alert(
        t('success'), 
        isLogin ? t('authLoginSuccess') : t('authRegisterSuccess'),
        [
          { 
            text: 'OK', 
            onPress: () => {
              router.back();
            } 
          }
        ]
      );
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || t('authGenericError');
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
          <Text style={styles.headerTitle}>
            {isLogin ? t('authLoginTitle') : t('authRegisterTitle')}
          </Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo hoặc Hình minh họa */}
          <View style={styles.logoContainer}>
            <Ionicons name="cloud-done-outline" size={80} color="#4f46e5" />
            <Text style={styles.logoTitle}>{t('authCloudTitle')}</Text>
            <Text style={styles.logoSubtitle}>
              {t('authCloudSubtitle')}
            </Text>
          </View>

          {/* Form inputs */}
          <View style={styles.formCard}>
            {/* Input Email */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>EMAIL</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="mail-outline" size={18} color="#94a3b8" style={styles.inputIcon} />
                <TextInput
                  style={styles.textInput}
                  placeholder={t('emailPlaceholder')}
                  placeholderTextColor="#94a3b8"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                />
              </View>
            </View>

            {/* Input Mật khẩu */}
            <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{t('passwordLabel')}</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="lock-closed-outline" size={18} color="#94a3b8" style={styles.inputIcon} />
                <TextInput
                  style={styles.textInput}
                  placeholder={t('passwordPlaceholder')}
                  placeholderTextColor="#94a3b8"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={securePassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                />
                <TouchableOpacity 
                  onPress={() => setSecurePassword(!securePassword)}
                  style={styles.eyeBtn}
                >
                  <Ionicons 
                    name={securePassword ? 'eye-off-outline' : 'eye-outline'} 
                    size={18} 
                    color="#64748b" 
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Nhập lại mật khẩu (chỉ hiển thị ở màn Đăng ký) */}
            {!isLogin && (
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{t('confirmPasswordLabel')}</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="lock-closed-outline" size={18} color="#94a3b8" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder={t('confirmPasswordPlaceholder')}
                    placeholderTextColor="#94a3b8"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={secureConfirmPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loading}
                  />
                  <TouchableOpacity 
                    onPress={() => setSecureConfirmPassword(!secureConfirmPassword)}
                    style={styles.eyeBtn}
                  >
                    <Ionicons 
                      name={secureConfirmPassword ? 'eye-off-outline' : 'eye-outline'} 
                      size={18} 
                      color="#64748b" 
                    />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Nút hành động chính */}
            <TouchableOpacity 
              style={styles.submitButton} 
              activeOpacity={0.8}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.submitButtonText}>
                  {isLogin ? t('authLoginButton') : t('authRegisterButton')}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.switchButton} 
              activeOpacity={0.7}
              onPress={() => {
                setIsLogin(!isLogin);
              }}
              disabled={loading}
            >
              <Text style={styles.switchButtonText}>
                {isLogin ? t('authSwitchToRegister') : t('authSwitchToLogin')}
              </Text>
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
    padding: 24,
    alignItems: 'center',
  },

  // LOGO & INTRO
  logoContainer: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 28,
    paddingHorizontal: 16,
  },
  logoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
    marginTop: 16,
    marginBottom: 8,
  },
  logoSubtitle: {
    fontSize: 13,
    color: '#64748b',
    fontFamily: 'Quicksand-Medium',
    textAlign: 'center',
    lineHeight: 18,
  },

  // FORM CARD
  formCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 20,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 2,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#94a3b8',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    color: '#334155',
    fontFamily: 'Quicksand-Medium',
  },
  eyeBtn: {
    padding: 6,
  },

  // SUBMIT BUTTON
  submitButton: {
    height: 48,
    backgroundColor: '#4f46e5',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 2,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },

  // SWITCH BUTTON
  switchButton: {
    marginTop: 16,
    paddingVertical: 8,
    alignItems: 'center',
  },
  switchButtonText: {
    color: '#4f46e5',
    fontSize: 13,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
  },
});
