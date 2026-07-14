import axios from 'axios';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

export const isAuthTokenError = (error: any) => {
  const status = error?.response?.status;
  const message = error?.response?.data?.error || '';
  return status === 403 && typeof message === 'string' && message.toLowerCase().includes('token');
};

const getBaseUrl = () => {
  if (process.env.EXPO_PUBLIC_API_BASE_URL) {
    return process.env.EXPO_PUBLIC_API_BASE_URL;
  }

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    return `http://${ip}:5050`;
  }

  const configuredUrl = Constants.expoConfig?.extra?.apiBaseUrl;
  if (configuredUrl) {
    return configuredUrl;
  }

  return 'https://solenghia.com';
};

const api = axios.create({
  baseURL: getBaseUrl(),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const getGuestId = async () => {
  let guestId = await SecureStore.getItemAsync('app_guest_id');
  if (!guestId) {
    const uuid = globalThis.crypto?.randomUUID?.().replace(/-/g, '');
    guestId = uuid ? `guest_${uuid}` : `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    await SecureStore.setItemAsync('app_guest_id', guestId);
  }
  return guestId;
};

// Tự động đính kèm Token bảo mật vào tiêu đề Authorization nếu người dùng đã đăng nhập
api.interceptors.request.use(
  async (config) => {
    try {
      const guestId = await getGuestId();
      config.headers['x-guest-id'] = guestId;

      const token = await SecureStore.getItemAsync('user_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      console.error('Lỗi khi đọc token từ SecureStore:', e);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.error || '';

    if (isAuthTokenError(error)) {
      await SecureStore.deleteItemAsync('user_token');
      await SecureStore.setItemAsync('app_sync_enabled', 'false');
      await SecureStore.deleteItemAsync('app_user_is_premium');
      await SecureStore.deleteItemAsync('app_user_premium_plan');
    }

    return Promise.reject(error);
  }
);

export default api;
