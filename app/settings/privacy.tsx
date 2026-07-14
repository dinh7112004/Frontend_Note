import React from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, StatusBar } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../../context/LanguageContext';

const PRIVACY_CONTENT = {
  'Tiếng Việt': {
    header: 'Chính sách bảo mật',
    introTitle: 'Quyền riêng tư của bạn',
    lastUpdated: 'Cập nhật lần cuối: Ngày 13 tháng 07 năm 2026',
    introText: 'Chúng tôi hiểu dữ liệu tài chính gia đình là vô cùng nhạy cảm. Sổ Lễ Nghĩa cam kết tuyệt đối tôn trọng và bảo vệ thông tin cá nhân của bạn.',
    sections: [
      {
        icon: 'shield-outline' as const,
        title: '1. Nguyên tắc bảo mật',
        body: 'Mọi dữ liệu bạn ghi chép (tên người gửi/nhận, số tiền mừng, địa chỉ, sự kiện...) đều thuộc quyền sở hữu riêng tư duy nhất của bạn. Chúng tôi cam kết không bán, không chia sẻ hay cung cấp thông tin này cho bất kỳ cá nhân hay tổ chức bên thứ ba nào.',
      },
      {
        icon: 'server-outline' as const,
        title: '2. Dữ liệu thu thập',
        body: 'Chúng tôi chỉ lưu giữ các thông tin tối thiểu cần thiết để phục vụ dịch vụ:',
        bullets: [
          'Thông tin tài khoản: Email đăng ký và mật khẩu được băm một chiều bảo mật trên hệ thống cloud của chúng tôi.',
          'Thông tin giao dịch: Danh sách sổ sách và người đi tiền được mã hóa trên đường truyền dữ liệu HTTPS khi thực hiện đồng bộ.',
        ],
      },
      {
        icon: 'key-outline' as const,
        title: '3. Cơ chế tự bảo vệ',
        body: 'Để tăng cường an toàn, ứng dụng cung cấp cơ chế khóa mật mã PIN 4 số. Việc thiết lập mã PIN này giúp bảo mật dữ liệu cục bộ ngay trên máy của bạn, tránh trường hợp người khác cầm điện thoại và tò mò xem trộm.',
      },
      {
        icon: 'trash-outline' as const,
        title: '4. Xóa dữ liệu vĩnh viễn',
        body: 'Bạn có toàn quyền quản lý dữ liệu của mình. Khi bạn chọn xóa vĩnh viễn các cuốn sổ trong Thùng rác, hệ thống của chúng tôi sẽ xóa bỏ hoàn toàn dữ liệu đó khỏi máy chủ và không thể phục hồi.',
      },
      {
        icon: 'mail-outline' as const,
        title: '5. Liên hệ hỗ trợ bảo mật',
        body: 'Nếu bạn phát hiện sự cố bảo mật hoặc có nhu cầu xóa toàn bộ thông tin tài khoản đám mây vĩnh viễn, xin vui lòng gửi email yêu cầu trực tiếp về hòm thư:',
        email: 'support@solenghia.com',
      },
    ],
  },
  English: {
    header: 'Privacy Policy',
    introTitle: 'Your Privacy',
    lastUpdated: 'Last updated: July 13, 2026',
    introText: 'We understand that family financial records are sensitive. Ledgers Book is committed to respecting and protecting your personal information.',
    sections: [
      {
        icon: 'shield-outline' as const,
        title: '1. Privacy Principles',
        body: 'All data you record, including sender or recipient names, gift amounts, addresses, and events, belongs solely to you. We do not sell, share, or provide this information to any third party.',
      },
      {
        icon: 'server-outline' as const,
        title: '2. Data We Collect',
        body: 'We only store the minimum information needed to provide the service:',
        bullets: [
          'Account information: Your registered email and password are securely one-way hashed in our cloud system.',
          'Transaction information: Ledger lists and transaction people are transmitted over HTTPS when cloud sync is enabled.',
        ],
      },
      {
        icon: 'key-outline' as const,
        title: '3. Self-Protection',
        body: 'To improve safety, the app provides a 4-digit PIN passcode. Setting this PIN helps protect local data on your device from unauthorized viewing.',
      },
      {
        icon: 'trash-outline' as const,
        title: '4. Permanent Data Deletion',
        body: 'You have full control over your data. When you permanently delete ledgers from Trash, our system removes that data from the server and it cannot be recovered.',
      },
      {
        icon: 'mail-outline' as const,
        title: '5. Security Support Contact',
        body: 'If you discover a security issue or need to permanently delete all cloud account information, please email your request to:',
        email: 'support@solenghia.com',
      },
    ],
  },
};

export default function PrivacyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { language } = useLanguage();
  const content = PRIVACY_CONTENT[language];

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
          <Ionicons name="shield-checkmark" size={40} color="#10b981" />
          <Text style={styles.introTitle}>{content.introTitle}</Text>
          <Text style={styles.lastUpdated}>{content.lastUpdated}</Text>
          <Text style={styles.introText}>{content.introText}</Text>
        </View>

        {content.sections.map((section) => (
          <View key={section.title} style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconWrapper, { backgroundColor: '#ecfdf5' }]}>
                <Ionicons name={section.icon} size={18} color="#10b981" />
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
            {section.email && <Text style={styles.contactEmail}>{section.email}</Text>}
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
  boldText: {
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#0f172a',
  },
  bulletRow: {
    flexDirection: 'row',
    marginTop: 6,
    paddingHorizontal: 6,
  },
  bullet: {
    fontSize: 13,
    color: '#10b981',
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
  contactEmail: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'Quicksand-Bold',
    color: '#10b981',
    marginTop: 8,
    textAlign: 'center',
  },
  footerSpace: {
    height: 30,
  },
});
