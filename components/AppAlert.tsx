import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert as RNAlert,
  AlertButton,
  AlertOptions,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type AlertPayload = {
  title?: string;
  message?: string;
  buttons: AlertButton[];
  options?: AlertOptions;
};

const getAlertTone = (title?: string) => {
  const normalized = (title || '').toLowerCase();
  if (normalized.includes('lỗi') || normalized.includes('error') || normalized.includes('xóa') || normalized.includes('delete')) {
    return {
      icon: 'alert-circle' as const,
      color: '#ef4444',
      bg: '#fef2f2',
    };
  }
  if (
    normalized.includes('thành công') ||
    normalized.includes('hoàn thành') ||
    normalized.includes('success') ||
    normalized.includes('complete') ||
    normalized.includes('completed') ||
    normalized.includes('done') ||
    normalized.includes('cảm ơn') ||
    normalized.includes('thank')
  ) {
    return {
      icon: 'checkmark-circle' as const,
      color: '#10b981',
      bg: '#ecfdf5',
    };
  }
  if (normalized.includes('cảnh báo') || normalized.includes('warning') || normalized.includes('yêu cầu') || normalized.includes('required')) {
    return {
      icon: 'information-circle' as const,
      color: '#f59e0b',
      bg: '#fffbeb',
    };
  }
  return {
    icon: 'sparkles' as const,
    color: '#4f46e5',
    bg: '#eef2ff',
  };
};

const normalizeButtons = (buttons?: AlertButton[]) => {
  if (buttons && buttons.length > 0) {
    return buttons;
  }

  return [{ text: 'OK' }];
};

export const AppAlertProvider = ({ children }: { children: React.ReactNode }) => {
  const [payload, setPayload] = useState<AlertPayload | null>(null);

  useEffect(() => {
    const originalAlert = RNAlert.alert;

    (RNAlert as any).alert = (
      title?: string,
      message?: string,
      buttons?: AlertButton[],
      options?: AlertOptions
    ) => {
      setPayload({
        title,
        message,
        buttons: normalizeButtons(buttons),
        options,
      });
    };

    return () => {
      (RNAlert as any).alert = originalAlert;
    };
  }, []);

  const tone = useMemo(() => getAlertTone(payload?.title), [payload?.title]);
  const buttons = payload?.buttons || [];
  const isVisible = !!payload;

  const close = (button?: AlertButton) => {
    setPayload(null);
    requestAnimationFrame(() => {
      button?.onPress?.();
    });
  };

  const handleBackdropPress = () => {
    if (payload?.options?.cancelable) {
      const cancelButton = buttons.find((button) => button.style === 'cancel');
      close(cancelButton);
    }
  };

  return (
    <>
      {children}
      <Modal visible={isVisible} transparent animationType="fade" statusBarTranslucent>
        <Pressable style={styles.overlay} onPress={handleBackdropPress}>
          <Pressable style={styles.card}>
            <View style={[styles.iconWrap, { backgroundColor: tone.bg }]}>
              <Ionicons name={tone.icon} size={30} color={tone.color} />
            </View>

            {!!payload?.title && <Text style={styles.title}>{payload.title}</Text>}
            {!!payload?.message && <Text style={styles.message}>{payload.message}</Text>}

            <View style={[styles.actions, buttons.length > 2 && styles.actionsVertical]}>
              {buttons.map((button, index) => {
                const isCancel = button.style === 'cancel';
                const isDestructive = button.style === 'destructive';
                const isPrimary = !isCancel && index === buttons.length - 1;
                return (
                  <TouchableOpacity
                    key={`${button.text || 'OK'}-${index}`}
                    activeOpacity={0.85}
                    style={[
                      styles.button,
                      buttons.length <= 2 && styles.buttonInline,
                      isPrimary && styles.primaryButton,
                      isCancel && styles.cancelButton,
                      isDestructive && styles.destructiveButton,
                    ]}
                    onPress={() => close(button)}
                  >
                    <Text
                      style={[
                        styles.buttonText,
                        isPrimary && styles.primaryButtonText,
                        isCancel && styles.cancelButtonText,
                        isDestructive && styles.destructiveButtonText,
                      ]}
                    >
                      {button.text || 'OK'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.38)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.18,
    shadowRadius: 28,
    elevation: 10,
  },
  iconWrap: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
    fontFamily: 'Quicksand-Medium',
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 20,
  },
  actions: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },
  actionsVertical: {
    flexDirection: 'column',
  },
  button: {
    minHeight: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: '#f1f5f9',
  },
  buttonInline: {
    flex: 1,
  },
  primaryButton: {
    backgroundColor: '#4f46e5',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 2,
  },
  cancelButton: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  destructiveButton: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  buttonText: {
    fontSize: 15,
    fontFamily: 'Quicksand-Bold',
    fontWeight: 'bold',
    color: '#334155',
  },
  primaryButtonText: {
    color: '#ffffff',
  },
  cancelButtonText: {
    color: '#64748b',
  },
  destructiveButtonText: {
    color: '#dc2626',
  },
});
