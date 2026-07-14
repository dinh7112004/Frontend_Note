import * as SecureStore from 'expo-secure-store';

const PASSCODE_KEY = 'app_passcode_key';

export const savePasscode = async (passcode: string): Promise<void> => {
  try {
    await SecureStore.setItemAsync(PASSCODE_KEY, passcode);
  } catch (error) {
    console.error('Lỗi khi lưu mật mã bảo mật:', error);
    throw error;
  }
};

export const getPasscode = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(PASSCODE_KEY);
  } catch (error) {
    console.error('Lỗi khi đọc mật mã bảo mật:', error);
    return null;
  }
};

export const deletePasscode = async (): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(PASSCODE_KEY);
  } catch (error) {
    console.error('Lỗi khi xóa mật mã bảo mật:', error);
    throw error;
  }
};

export const hasPasscode = async (): Promise<boolean> => {
  const code = await getPasscode();
  return !!code;
};
