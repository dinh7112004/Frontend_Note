import React from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, StatusBar } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../../context/LanguageContext';

const TERMS_CONTENT = {
  'Tiếng Việt': {
    header: 'Điều khoản sử dụng',
    introTitle: 'Điều khoản hoạt động',
    lastUpdated: 'Cập nhật lần cuối: Ngày 13 tháng 07 năm 2026',
    introText: 'Vui lòng đọc kỹ các điều khoản dưới đây trước khi trải nghiệm ứng dụng Sổ Lễ Nghĩa. Việc tiếp tục sử dụng đồng nghĩa với việc bạn đồng ý tuân thủ các quy chuẩn này.',
    sections: [
      {
        icon: 'checkmark-circle-outline' as const,
        title: '1. Chấp nhận điều khoản',
        body: 'Bằng việc tải xuống, cài đặt và sử dụng ứng dụng "Sổ Lễ Nghĩa", bạn đồng ý chịu sự ràng buộc bởi các Điều khoản sử dụng này. Nếu không đồng ý với bất kỳ phần nào, vui lòng ngừng sử dụng ứng dụng.',
      },
      {
        icon: 'ribbon-outline' as const,
        title: '2. Quyền sở hữu trí tuệ',
        body: 'Toàn bộ giao diện thiết kế, logo thương hiệu, cơ sở dữ liệu và mã nguồn ứng dụng thuộc quyền sở hữu trí tuệ duy nhất của chúng tôi. Nghiêm cấm mọi hành vi sao chép, phân phối hoặc can thiệp dịch ngược ứng dụng khi chưa có sự đồng ý bằng văn bản.',
      },
      {
        icon: 'create-outline' as const,
        title: '3. Trách nhiệm sử dụng',
        body: 'Bạn có quyền tự do ghi chép và lưu trữ dữ liệu cá nhân của mình. Tuy nhiên, bạn cần cam kết:',
        bullets: [
          'Không sử dụng ứng dụng cho các hoạt động tài chính bất hợp pháp hoặc vi phạm pháp luật.',
          'Tự chịu trách nhiệm hoàn toàn về tính chính xác và trung thực của toàn bộ số liệu do bạn nhập vào.',
        ],
      },
      {
        icon: 'cloud-upload-outline' as const,
        title: '4. Đồng bộ Cloud & Bảo mật',
        body: 'Khi kích hoạt chức năng "Đồng bộ & sao lưu Cloud", thông tin của bạn sẽ được mã hóa đường truyền để đồng bộ lên máy chủ đám mây. Bạn chịu trách nhiệm tự quản lý và bảo mật mật khẩu của mình để tránh rò rỉ thông tin cá nhân.',
      },
      {
        icon: 'alert-circle-outline' as const,
        title: '5. Giới hạn trách nhiệm',
        body: 'Chúng tôi luôn nỗ lực đảm bảo chất lượng hệ thống hoạt động liên tục và ổn định. Tuy nhiên, chúng tôi không chịu trách nhiệm đối với bất kỳ mất mát dữ liệu hoặc thiệt hại tài chính gián tiếp phát sinh từ các lỗi thiết bị của bạn hoặc sự cố đường truyền mạng.',
      },
    ],
  },
  English: {
    header: 'Terms of Use',
    introTitle: 'Service Terms',
    lastUpdated: 'Last updated: July 13, 2026',
    introText: 'Please read these terms carefully before using Ledgers Book. By continuing to use the app, you agree to follow these terms.',
    sections: [
      {
        icon: 'checkmark-circle-outline' as const,
        title: '1. Acceptance of Terms',
        body: 'By downloading, installing, and using "Ledgers Book", you agree to be bound by these Terms of Use. If you do not agree with any part of them, please stop using the app.',
      },
      {
        icon: 'ribbon-outline' as const,
        title: '2. Intellectual Property',
        body: 'All interface designs, brand assets, databases, and app source code are our exclusive intellectual property. Copying, distributing, or reverse engineering the app without written permission is prohibited.',
      },
      {
        icon: 'create-outline' as const,
        title: '3. User Responsibilities',
        body: 'You may freely record and store your personal data. However, you agree to:',
        bullets: [
          'Not use the app for illegal financial activities or any activity that violates the law.',
          'Take full responsibility for the accuracy and honesty of all data you enter.',
        ],
      },
      {
        icon: 'cloud-upload-outline' as const,
        title: '4. Cloud Sync & Security',
        body: 'When you enable "Cloud Sync & Backup", your information is transmitted securely to sync with our cloud servers. You are responsible for protecting your password to prevent personal information leaks.',
      },
      {
        icon: 'alert-circle-outline' as const,
        title: '5. Limitation of Liability',
        body: 'We work to keep the system stable and reliable. However, we are not responsible for data loss or indirect financial damages caused by your device issues or network connection problems.',
      },
    ],
  },
};

export default function TermsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { language } = useLanguage();
  const content = TERMS_CONTENT[language];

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
        <Text style={styles.headerTitle}>{content.header}</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Content */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.introCard}>
          <Ionicons name="document-text" size={40} color="#4f46e5" />
          <Text style={styles.introTitle}>{content.introTitle}</Text>
          <Text style={styles.lastUpdated}>{content.lastUpdated}</Text>
          <Text style={styles.introText}>{content.introText}</Text>
        </View>

        {content.sections.map((section) => (
          <View key={section.title} style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.iconWrapper}>
                <Ionicons name={section.icon} size={20} color="#4f46e5" />
              </View>
              <Text style={styles.sectionTitle}>{section.title}</Text>
            </View>
            <Text style={styles.paragraph}>{section.body}</Text>
            {section.bullets?.map((bullet) => (
              <View key={bullet} style={styles.bulletRow}>
                <Text style={styles.bullet}>•</Text>
                <Text style={styles.bulletText}>{bullet}</Text>
              </View>
            ))}
          </View>
        ))}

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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  
  // INTRO CARD
  introCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 2,
  },
  introTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
    marginTop: 10,
    marginBottom: 4,
  },
  lastUpdated: {
    fontSize: 11,
    color: '#64748b',
    fontStyle: 'italic',
    fontFamily: 'Quicksand-Medium',
    marginBottom: 12,
  },
  introText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
    fontFamily: 'Quicksand-Medium',
    textAlign: 'center',
  },

  // CARD ITEM
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.01,
    shadowRadius: 4,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  iconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f0efff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },
  paragraph: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 19,
    fontFamily: 'Quicksand-Medium',
    textAlign: 'justify',
  },
  bulletRow: {
    flexDirection: 'row',
    marginTop: 6,
    paddingHorizontal: 6,
  },
  bullet: {
    fontSize: 13,
    color: '#4f46e5',
    marginRight: 8,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
    fontFamily: 'Quicksand-Medium',
    textAlign: 'justify',
  },
  footerSpace: {
    height: 30,
  },
});
