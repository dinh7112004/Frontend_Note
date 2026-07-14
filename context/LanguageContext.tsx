import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import * as SecureStore from 'expo-secure-store';

// Định nghĩa từ điển dịch thuật cho Tiếng Việt và English
export const translations = {
  'Tiếng Việt': {
    // General
    cancel: 'Hủy',
    save: 'Lưu',
    delete: 'Xóa',
    confirm: 'Xác nhận',
    warning: 'Cảnh báo',
    success: 'Thành công',
    error: 'Lỗi',
    loading: 'Đang tải...',
    all: 'Tất cả',
    login: 'Đăng nhập',
    copy: 'Sao chép',
    loginRequiredAgainTitle: 'Yêu cầu đăng nhập',
    loginExpiredDesc: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    
    // Tab Bar / Navigation
    tabHome: 'Trang chủ',
    tabStats: 'Thống kê',
    tabList: 'Danh sách',
    tabSettings: 'Cài đặt',

    // Home / Index Screen
    homeTitle: 'Sổ Lễ Nghĩa',
    searchPlaceholderBook: 'Tìm tên sổ',
    receiveMoneyLedgerShort: 'Sổ nhận tiền',
    sendMoneyLedgerShort: 'Sổ chi tiền',
    createFirstLedger: '+ Tạo cuốn sổ đầu tiên',
    noLedgers: 'Bạn chưa có cuốn sổ nào',
    noLedgersDesc: 'Tạo cuốn sổ đầu tiên để ghi danh sách người mừng cưới, phúng viếng, thăm hỏi hoặc các khoản bạn đã đi tiền.',
    noMatchingLedgers: 'Không tìm thấy cuốn sổ nào tương ứng.',
    onboardingTitle1: 'Ghi nhớ mọi lần\nmừng – viếng',
    onboardingDesc1: 'Lưu lại ai đã mừng, phúng viếng, thăm hỏi hay biếu quà cho bạn và gia đình.',
    onboardingTitle2: 'Biết lần sau nên đi\nbao nhiêu',
    onboardingDesc2: 'Xem lại lịch sử qua lại với từng người để mừng lại, viếng lại hoặc thăm hỏi cho chu toàn.',
    onboardingTitle3: 'Ghi nhanh, giữ\nriêng tư',
    onboardingDesc3: 'Nhập danh sách nhanh, tự cộng tổng tiền, khóa mã PIN và ẩn số tiền khi cần.',

    // Create Book Flow
    createBookTitle: 'Tạo sổ mới',
    step: 'Bước',
    whatKindBookQuestion: 'Bạn muốn tạo loại sổ nào?',
    chooseTypeBookDesc: 'Chọn hướng sổ để app dùng đúng cách gọi và thống kê',
    receiveMoneyGiftOption: 'Tôi nhận tiền / quà',
    receiveMoneyGiftDesc: 'Dùng khi người khác mừng cưới, phúng viếng, thăm hỏi hoặc biếu quà cho bạn hoặc gia đình bạn.',
    sendMoneyGiftOption: 'Tôi đi tiền / tặng quà',
    sendMoneyGiftDesc: 'Dùng khi bạn mừng cưới, phúng viếng, thăm hỏi, lì xì hoặc biếu quà cho người khác.',
    receiveBookLabel: 'Sổ nhận tiền',
    sendBookLabel: 'Sổ chi tiền',
    continueBtn: 'Tiếp tục',
    selectBookTypeTitle: 'Chọn loại sổ',
    changeLaterDesc: 'Bạn có thể đổi hoặc chỉnh sửa sau',
    gifts: 'Quà biếu',
    charity: 'Từ thiện',
    ledgerInfoTitle: 'Thông tin cuốn sổ',
    descriptiveNameDesc: 'Đặt tên dễ nhớ để sau này tìm lại nhanh',
    ledgerNameLabel: 'TÊN SỔ',
    ledgerNamePlaceholder: 'Nhập tên sổ',
    dateLabel: 'THỜI GIAN',
    locationLabel: 'ĐỊA ĐIỂM',
    enterLocationPlaceholder: 'Nhập địa điểm dịp / sự kiện',
    notesLabel: 'GHI CHÚ',
    addNotesPlaceholder: 'Thêm ghi chú',
    createBookBtn: 'Tạo sổ',
    createSuccessTitle: 'Tạo thành công',
    createSuccessDesc: 'Bây giờ bạn có thể thêm người đầu tiên hoặc nhập nhanh nhiều người vào sổ.',
    addFirstPersonBtn: 'Thêm người đầu tiên',
    quickAddMultipleBtn: 'Nhập nhanh nhiều người',
    backToHomeBtn: 'Về trang chủ',
    saveChanges: 'Lưu thay đổi',
    saveChangesSuccess: 'Đã lưu thay đổi thông tin sổ.',
    updateLedgerError: 'Không thể cập nhật thông tin sổ. Vui lòng thử lại.',
    createLedgerError: 'Không thể tạo sổ mới. Vui lòng thử lại.',
    missingInfoTitle: 'Thiếu thông tin',
    missingNameAmountDesc: 'Vui lòng nhập Tên và Số tiền',
    addSender: 'Thêm người gửi',
    addReceiver: 'Thêm người nhận',
    addSenderSuccess: 'Đã thêm người gửi. Mời bạn nhập tiếp!',
    addReceiverSuccess: 'Đã thêm người nhận. Mời bạn nhập tiếp!',
    saveAndAddAnother: 'Lưu & thêm người khác',
    completeTitle: 'Hoàn thành',
    addSenderDoneDesc: 'Đã lưu thông tin người gửi thành công!',
    addReceiverDoneDesc: 'Đã lưu thông tin người nhận thành công!',
    addPersonError: 'Không thể thêm người vào sổ. Vui lòng thử lại.',
    savePersonChangesSuccess: 'Đã lưu thay đổi thông tin người gửi.',
    savePersonChangesError: 'Không thể lưu thay đổi người gửi. Vui lòng thử lại.',
    senderNameLabel: 'TÊN NGƯỜI GỬI',
    receiverNameLabel: 'TÊN NGƯỜI NHẬN',
    enterSenderNamePlaceholder: 'Nhập tên người gửi',
    enterReceiverNamePlaceholder: 'Nhập tên người nhận',
    amountOnlyLabel: 'SỐ TIỀN',
    enterAmountOnlyPlaceholder: 'Nhập số tiền',
    addOtherInfo: 'Thêm thông tin khác',
    enterOtherNotesPlaceholder: 'Thêm ghi chú khác về quà, hiện vật đi kèm...',

    // Book Details Screen
    pin: 'Ghim',
    unpin: 'Bỏ ghim',
    editLedger: 'Chỉnh sửa',
    deleteLedgerTitle: 'Xóa sổ',
    deleteLedgerDesc: 'Bạn có chắc chắn muốn dời cuốn sổ này vào thùng rác?',
    moveToTrash: 'Dời vào thùng rác',
    noTransactionRecords: 'Chưa có danh sách người đi tiền.',
    deletePersonConfirmDesc: 'Bạn có chắc muốn xóa người này khỏi sổ?',
    pinStatusUpdateError: 'Không thể thay đổi trạng thái ghim.',
    deleteLedgerError: 'Không thể xóa sổ.',
    deletePersonError: 'Không thể xóa người này.',
    addPerson: 'Thêm người',
    quickAdd: 'Nhập nhanh',
    exportFile: 'Xuất file',
    filterTitle: 'Bộ lọc',
    sortByLabel: 'SẮP XẾP',
    newest: 'Mới nhất',
    oldest: 'Cũ nhất',
    alphabet: 'Tên A-Z',
    highestAmount: 'Số tiền cao nhất',
    lowestAmount: 'Số tiền thấp nhất',
    reset: 'Đặt lại',
    apply: 'Áp dụng',

    // Quick Add Screen
    quickAddListTitle: 'Nhập nhanh danh sách',
    enterNotesOptional: 'Nhập ghi chú (không bắt buộc)',
    addToTempList: 'Thêm vào danh sách tạm thời',
    recentlyAdded: 'DANH SÁCH VỪA NHẬP',
    noEntriesAdded: 'Chưa có dòng nào được nhập nhanh',
    finish: 'Hoàn tất',
    saveBulkSuccess: 'Đã lưu thành công {count} người vào sổ.',
    saveBulkError: 'Không thể lưu danh sách. Vui lòng thử lại.',

    // Export Screen
    selectFormat: 'CHỌN ĐỊNH DẠNG',
    formatImage: 'Hình ảnh',
    selectColumns: 'CHỌN CỘT XUẤT',
    previewFile: 'Xem trước file',
    exportSuccessTitle: 'Xuất file thành công',
    exportSuccessDesc: 'Đã xuất file sổ "{name}" định dạng {format} với {cols} cột thông tin.',

    // Export Preview Screen [NEW]
    reportLedger: 'BÁO CÁO',
    exportDateLabel: 'Ngày xuất',
    totalRowsCount: 'Tổng số {count} dòng',
    shareNotSupported: 'Thiết bị không hỗ trợ chia sẻ file.',
    exportError: 'Có lỗi xảy ra khi tạo file.',
    captureViewError: 'Không thể chụp vùng xem trước.',
    downloadFileBtn: 'Tải file về máy',
    fullFileEstimate: 'File đầy đủ sẽ gồm {count} dòng',

    // Settings Screen
    settingsTitle: 'Cài đặt',
    premiumTitle: 'NÂNG CẤP PREMIUM',
    premiumDesc: 'Lưu trữ không giới hạn số sổ, sao lưu dữ liệu, xuất file & nhiều hơn nữa.',
    premiumBtn: 'Nhận 3 ngày miễn phí của bạn',
    premiumSub: 'sau đó 149.000đ / năm',
    basicSettings: 'Cài đặt cơ bản',
    passcodeLock: 'Khóa mật mã',
    hideAmount: 'Ẩn số tiền trong danh sách',
    cloudSync: 'Đồng bộ & sao lưu Cloud',
    trash: 'Thùng rác',
    terms: 'Điều khoản sử dụng',
    privacy: 'Chính sách bảo mật',
    rateApp: 'Viết đánh giá',
    shareApp: 'Chia sẻ ứng dụng',
    logout: 'Đăng xuất',
    loginRequiredTitle: 'Yêu cầu đăng nhập',
    loginRequiredFeedbackDesc: 'Vui lòng đăng nhập tài khoản đám mây để gửi phản hồi, góp ý.',
    missingFeedbackDesc: 'Vui lòng nhập nội dung nhận xét trước khi gửi.',
    thankYouFeedbackTitle: 'Cảm ơn bạn!',
    feedbackSuccessDesc: 'Đánh giá của bạn đã được ghi nhận để cải tiến ứng dụng tốt hơn.',
    close: 'Đóng',
    feedbackSubmitError: 'Không thể gửi đánh giá lúc này, vui lòng thử lại sau.',
    feedbackQuestion: 'Bạn thấy ứng dụng thế nào?',
    feedbackSubtitle: 'Hãy chia sẻ trải nghiệm của bạn để giúp chúng tôi hoàn thiện Sổ Lễ Nghĩa tốt hơn mỗi ngày.',
    feedbackPlaceholder: 'Nhập ý kiến góp ý, lỗi bạn gặp phải hoặc tính năng bạn mong muốn xuất hiện...',
    submitReview: 'Gửi đánh giá',
    moodTerrible: 'Rất tệ',
    moodNotGood: 'Chưa tốt',
    moodNormal: 'Bình thường',
    moodHappy: 'Rất hài lòng',
    moodExcellent: 'Tuyệt vời!',
    logoutDesc: 'Bạn có chắc chắn muốn đăng xuất? Dữ liệu của bạn đã được bảo mật và lưu trữ an toàn trên đám mây.',
    notLoggedInLogoutDesc: 'Bạn chưa đăng nhập tài khoản Cloud, không thể đăng xuất.',
    logoutSuccessDesc: 'Đã đăng xuất tài khoản đám mây.',
    shareAppMessage: 'Sổ Lễ Nghĩa - Ứng dụng ghi chép quản lý tiền mừng cưới, phúng viếng, lì xì và sự kiện gia đình thông minh, bảo mật. Tải ngay tại: https://solenghia.com',
    cloudSyncEnabledDesc: 'Đồng bộ đám mây đã được bật.',
    premiumAccountPrefix: 'Tài khoản VIP',
    premiumUpgradeHigher: 'Nâng cấp lên gói cao hơn',
    premiumMonthlyPlan: 'Gói Tháng',
    premiumYearlyPlan: 'Gói Năm',
    premiumLifetimePlan: 'Gói Trọn Đời',
    premiumMonthlyUpgradeDesc: 'Bạn đang dùng Gói Tháng. Có thể nâng cấp lên Gói Năm hoặc Trọn Đời để tối ưu chi phí.',
    premiumYearlyUpgradeDesc: 'Bạn đang dùng Gói Năm. Có thể nâng cấp lên Gói Trọn Đời để dùng mãi mãi.',
    premiumLifetimeDesc: 'Bạn đang dùng Gói Trọn Đời.',
    premiumFeatureUnlimitedBooks: 'Không giới hạn số sổ',
    premiumFeatureUnlimitedPeople: 'Không giới hạn thêm người',
    premiumFeatureFullExport: 'Xuất file Excel / PDF đầy đủ',
    premiumFeatureICloudBackup: 'Sao lưu iCloud',
    premiumFeaturePasscode: 'Khóa mật mã an toàn',
    premiumFeatureNoAds: 'Không có quảng cáo',
    premiumTrialExpiredTitle: 'HẾT HẠN DÙNG THỬ 3 NGÀY',
    premiumTrialExpiredDesc: 'Vui lòng nâng cấp Premium hoặc Đăng nhập để tiếp tục sử dụng ứng dụng.',
    premiumCurrentPlanBadge: 'Đang sử dụng',
    premiumLowerPlanButton: 'Không thể hạ gói',
    premiumUpgradeNow: 'Nâng cấp ngay',
    premiumMonthlyDesc: 'Phù hợp nếu bạn muốn dùng thử ngắn hạn',
    premiumYearlyDesc: 'Dùng thử miễn phí 3 ngày.',
    premiumYearlyUpgradeShortDesc: 'Nâng cấp lên gói Năm tiết kiệm hơn.',
    premiumLifetimeShortDesc: 'Mua một lần, dùng mãi mãi.',
    premiumPopular: 'PHỔ BIẾN NHẤT',
    premiumMonthPeriod: '/ th',
    premiumYearPeriod: '/ năm',
    restore: 'Khôi phục',
    paymentPremiumTitle: 'Thanh toán Premium',
    paymentMonthlyName: 'Gói Hàng tháng (1 Tháng)',
    paymentYearlyName: 'Gói Hàng năm (12 Tháng)',
    paymentLifetimeName: 'Gói Trọn đời (Vĩnh viễn)',
    paymentSuccessTitle: 'Thanh toán thành công!',
    paymentSuccessDesc: 'Tài khoản của bạn đã được nâng cấp lên gói Premium. Trải nghiệm ngay các tính năng giới hạn!',
    getStarted: 'Bắt đầu',
    paymentLoading: 'Đang tạo mã QR thanh toán PayOS...',
    paymentInitErrorTitle: 'Lỗi khởi tạo',
    paymentCreateError: 'Không thể tạo liên kết thanh toán. Vui lòng thử lại sau.',
    paymentBack: 'Quay lại',
    paymentBankInstruction: 'Vui lòng mở ứng dụng ngân hàng quét mã QR dưới đây hoặc chuyển khoản đúng Số tiền & Nội dung để hệ thống tự động duyệt.',
    paymentListening: 'Tự động lắng nghe giao dịch',
    paymentManualTransferInfo: 'Thông tin chuyển khoản thủ công',
    paymentReceivingBank: 'Ngân hàng nhận',
    paymentAccountOwner: 'Chủ tài khoản',
    paymentAccountNumber: 'Số tài khoản',
    paymentTransferAmount: 'Số tiền chuyển',
    paymentTransferContent: 'Nội dung chuyển khoản',
    copiedTitle: 'Đã sao chép',
    copiedMessage: 'Đã sao chép {label} vào bộ nhớ tạm.',
    authEmailPasswordRequired: 'Vui lòng điền đầy đủ email và mật khẩu.',
    authPasswordMismatch: 'Mật khẩu nhập lại không khớp.',
    authLoginSuccess: 'Đăng nhập thành công và đã bật đồng bộ đám mây.',
    authRegisterSuccess: 'Đăng ký tài khoản thành công.',
    authGenericError: 'Có lỗi xảy ra, vui lòng thử lại.',
    authLoginTitle: 'Đăng nhập tài khoản',
    authRegisterTitle: 'Tạo tài khoản mới',
    authCloudTitle: 'Sao lưu & Đồng bộ Cloud',
    authCloudSubtitle: 'Lưu trữ an toàn sổ sách của bạn trên đám mây để không lo mất dữ liệu khi đổi thiết bị.',
    emailPlaceholder: 'Nhập địa chỉ email',
    passwordLabel: 'MẬT KHẨU',
    passwordPlaceholder: 'Nhập mật khẩu',
    confirmPasswordLabel: 'NHẬP LẠI MẬT KHẨU',
    confirmPasswordPlaceholder: 'Xác nhận lại mật khẩu',
    authLoginButton: 'Đăng nhập',
    authRegisterButton: 'Đăng ký tài khoản',
    authSwitchToRegister: 'Chưa có tài khoản? Đăng ký ngay',
    authSwitchToLogin: 'Đã có tài khoản? Đăng nhập ngay',
    passcodeDisableInstruction: 'Nhập mật mã hiện tại để tắt khóa bảo vệ.',
    passcodeUnlockInstruction: 'Nhập mật mã để mở khóa ứng dụng.',
    passcodeSetupInstruction: 'Nếu quên mật mã thì sẽ không thể khôi phục được.\nHãy cẩn thận để không bị quên.',
    passcodeDisabledSuccess: 'Đã tắt khóa mật mã thành công.',
    passcodeIncorrect: 'Mật mã vừa nhập không đúng. Vui lòng thử lại lần nữa.',
    passcodeConfirmInstruction: 'Nhập lại mật mã vừa thiết lập để xác nhận.',
    passcodeSetupSuccess: 'Thiết lập khóa mật mã thành công.',
    updateLanguageConfigError: 'Không thể cập nhật cấu hình ngôn ngữ.',
    updateCurrencyConfigError: 'Không thể cập nhật cấu hình tiền tệ.',
    updateDateFormatConfigError: 'Không thể cập nhật cấu hình định dạng ngày.',
    profileDeletedSuccess: 'Đã xóa hồ sơ thành công.',
    deleteProfileError: 'Không thể xóa hồ sơ.',
    saveError: 'Có lỗi xảy ra khi lưu.',
    passcodeUnlockTitle: 'Mở khóa ứng dụng',
    passcodeSetupTitle: 'Thiết lập khóa mật mã',
    passcodePrompt: 'Nhập mật mã',
    trashRestoreSuccess: 'Đã khôi phục cuốn sổ thành công.',
    trashRestoreError: 'Không thể khôi phục cuốn sổ.',
    trashDeletePermanentSuccess: 'Đã xóa vĩnh viễn cuốn sổ.',
    trashDeletePermanentError: 'Không thể xóa vĩnh viễn cuốn sổ.',
    trashEmptyConfirmTitle: 'Dọn sạch thùng rác?',
    trashEmptyConfirmDesc: 'Tất cả cuốn sổ trong thùng rác sẽ bị xóa vĩnh viễn. Thao tác này không thể hoàn tác.',
    trashDeleteAll: 'Xóa tất cả',
    trashEmptySuccess: 'Đã dọn sạch thùng rác.',
    trashEmptyError: 'Không thể dọn sạch thùng rác.',
    trashEmptyAction: 'Dọn sạch thùng rác',
    trashEmptyTitle: 'Thùng rác trống',
    trashEmptySubtitle: 'Các cuốn sổ bị xóa tạm sẽ xuất hiện tại đây.',
    deleteForever: 'Xóa vĩnh viễn',
    deleteForeverConfirmTitle: 'Xóa vĩnh viễn?',
    deleteForeverConfirmDesc: '"{name}" sẽ bị xóa vĩnh viễn. Thao tác này không thể hoàn tác lại.',

    // Basic Settings Screen
    basicSettingsTitle: 'Cài đặt cơ bản',
    language: 'Thay đổi ngôn ngữ',
    currency: 'Thay đổi tiền tệ',
    dateFormat: 'Định dạng ngày tháng',
    clearData: 'Xóa tất cả dữ liệu',
    clearDataDesc: 'Hành động khôi phục cài đặt gốc sẽ xóa vĩnh viễn mọi cuốn sổ mừng cưới, phúng viếng,... trên thiết bị này. Hãy chắc chắn bạn đã xuất lưu file dự phòng trước khi thực hiện.',
    clearDataConfirmTitle: 'Xóa tất cả?',
    clearDataConfirmDesc: 'Bạn có chắc chắn muốn xóa tất cả các dữ liệu không? Thao tác này không thể hoàn tác.',
    clearDataSuccess: 'Đã xóa toàn bộ dữ liệu ứng dụng.',
    clearDataError: 'Không thể xóa dữ liệu.',

    // Language Screen
    languageTitle: 'Thiết lập ngôn ngữ',
    savingSettings: 'Đang lưu cài đặt...',

    // Stats Screen
    statsTitle: 'Thống kê',
    totalBooks: 'Tổng số sổ',
    totalReceived: 'Tổng nhận',
    totalSent: 'Tổng chi',
    totalPeople: 'Tổng số người',
    statsByEvent: 'Thống kê theo sự kiện',
    recentTransactions: 'Giao dịch gần đây',
    received: 'Nhận',
    sent: 'Chi',
    wedding: 'Mừng cưới',
    funeral: 'Phúng viếng',
    sickness: 'Thăm ốm',
    housewarming: 'Tân gia',
    holiday: 'Lễ tết',
    loan: 'Vay nợ',
    gift: 'Quà biếu',
    birthday: 'Sinh nhật',
    babyShower: 'Đầy tháng',
    other: 'Khác',
    formatLabel: 'Định dạng',
    bookUnit: 'cuốn',
    peopleUnit: 'người',
    balance: 'Chênh lệch',
    receiveLedgers: 'Sổ nhận',
    sendLedgers: 'Sổ chi',
    detailByType: 'CHI TIẾT THEO LOẠI',
    category: 'Loại sổ',
    bookCountLabel: 'Số sổ',

    // List Screen
    listTitle: 'Mọi người',
    searchPlaceholder: 'Tìm tên, địa chỉ, quan hệ...',
    address: 'Địa chỉ',
    relationship: 'Quan hệ',
    noPeople: 'Chưa có người nào',
    noPeopleDesc: 'Danh sách người thân, họ hàng, bạn bè, đồng nghiệp, hàng xóm... sẽ hiện ở đây.',
    noAddress: 'Chưa ghi nhận địa chỉ',
    visitCount: 'lần qua lại',
    family: 'Gia đình',
    relatives: 'Họ hàng',
    friends: 'Bạn bè',
    neighbors: 'Hàng xóm',
    colleagues: 'Đồng nghiệp',

    // Person Detail Screen
    detailTitle: 'Hồ sơ cá nhân',
    history: 'Lịch sử qua lại',
    editPerson: 'Chỉnh sửa hồ sơ',
    deletePerson: 'Xóa hồ sơ',
    deletePersonConfirm: 'Xóa hồ sơ cá nhân',
    deletePersonDesc: 'Bạn có chắc chắn muốn xóa người này ra khỏi tất cả các cuốn sổ liên quan? Hành động này không thể hoàn tác.',
    noHistory: 'Chưa có lịch sử qua lại nào',
    totalReceivedPerson: 'Tổng nhận từ người này',
    totalSentPerson: 'Tổng chi cho người này',
    infoSection: 'THÔNG TIN',
    receiveMoneyLedger: 'Số nhận tiền',
    sendMoneyLedger: 'Số chi tiền',

    // Person Edit Screen
    editTitle: 'Chỉnh sửa thông tin',
    addTitle: 'Thêm hồ sơ mới',
    fullName: 'Họ và tên',
    phoneNumber: 'Số điện thoại',
    notes: 'Ghi chú',
    saveSuccess: 'Lưu thông tin thành công.',
    enterFullName: 'Nhập họ và tên',
    recordToLedger: 'GHI VÀO SỔ *',
    enterAddress: 'Nhập địa chỉ, quê quán',
    amountLabel: 'SỐ TIỀN (Đ) *',
    enterAmount: 'Nhập số tiền giao dịch',
    enterPhoneNumber: 'Nhập số điện thoại',
    enterNotes: 'Nhập ghi chú hoặc lời chúc...',
    errNameRequired: 'Vui lòng nhập họ và tên.',
    errLedgerRequired: 'Vui lòng chọn một cuốn sổ để ghi nhận.',
    errAmountRequired: 'Vui lòng nhập số tiền.',
    addSuccess: 'Đã thêm hồ sơ mới thành công.',
  },
  'English': {
    // General
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    confirm: 'Confirm',
    warning: 'Warning',
    success: 'Success',
    error: 'Error',
    loading: 'Loading...',
    all: 'All',
    login: 'Sign in',
    copy: 'Copy',
    loginRequiredAgainTitle: 'Login required',
    loginExpiredDesc: 'Your session has expired. Please sign in again.',

    // Tab Bar / Navigation
    tabHome: 'Home',
    tabStats: 'Statistics',
    tabList: 'Contacts',
    tabSettings: 'Settings',

    // Home / Index Screen
    homeTitle: 'Ledgers Book',
    searchPlaceholderBook: 'Search ledger name',
    receiveMoneyLedgerShort: 'Received money',
    sendMoneyLedgerShort: 'Sent money',
    createFirstLedger: '+ Create first ledger',
    noLedgers: 'You don\'t have any ledgers yet',
    noLedgersDesc: 'Create your first ledger to record wedding, funeral, visit gifts or cash you have sent.',
    noMatchingLedgers: 'No matching ledgers found.',
    onboardingTitle1: 'Remember every\ngift and visit',
    onboardingDesc1: 'Record who gave wedding, funeral, visit, holiday, or family gifts.',
    onboardingTitle2: 'Know what to return\nnext time',
    onboardingDesc2: 'Review each person’s history so you can return gifts thoughtfully.',
    onboardingTitle3: 'Fast notes,\nprivate by default',
    onboardingDesc3: 'Quickly enter lists, total amounts, lock with PIN, and hide amounts when needed.',

    // Create Book Flow
    createBookTitle: 'Create New Ledger',
    step: 'Step',
    whatKindBookQuestion: 'What kind of ledger do you want to create?',
    chooseTypeBookDesc: 'Choose ledger type to apply correct statistics and wording',
    receiveMoneyGiftOption: 'I receive money / gifts',
    receiveMoneyGiftDesc: 'Use when others gift/donate money for your wedding, funeral, visit or gifts.',
    sendMoneyGiftOption: 'I send money / give gifts',
    sendMoneyGiftDesc: 'Use when you gift/donate money for others\' wedding, funeral, visit, lucky money or gifts.',
    receiveBookLabel: 'Received ledger',
    sendBookLabel: 'Sent ledger',
    continueBtn: 'Continue',
    selectBookTypeTitle: 'Select Ledger Type',
    changeLaterDesc: 'You can change or edit this later',
    gifts: 'Gifts',
    charity: 'Charity',
    ledgerInfoTitle: 'Ledger Information',
    descriptiveNameDesc: 'Give it a descriptive name to search easily later',
    ledgerNameLabel: 'LEDGER NAME',
    ledgerNamePlaceholder: 'Enter ledger name',
    dateLabel: 'DATE',
    locationLabel: 'LOCATION',
    enterLocationPlaceholder: 'Enter event location',
    notesLabel: 'NOTES',
    addNotesPlaceholder: 'Add notes',
    createBookBtn: 'Create Ledger',
    createSuccessTitle: 'Created Successfully',
    createSuccessDesc: 'Now you can add the first sender or quick-add multiple senders to this ledger.',
    addFirstPersonBtn: 'Add first sender',
    quickAddMultipleBtn: 'Quick-add senders',
    backToHomeBtn: 'Back to Home',
    saveChanges: 'Save Changes',
    saveChangesSuccess: 'Ledger changes saved successfully.',
    updateLedgerError: 'Failed to update ledger. Please try again.',
    createLedgerError: 'Failed to create new ledger. Please try again.',
    missingInfoTitle: 'Missing Info',
    missingNameAmountDesc: 'Please enter Name and Amount',
    addSender: 'Add sender',
    addReceiver: 'Add receiver',
    addSenderSuccess: 'Sender added. Please continue!',
    addReceiverSuccess: 'Receiver added. Please continue!',
    saveAndAddAnother: 'Save & add another',
    completeTitle: 'Completed',
    addSenderDoneDesc: 'Sender information saved successfully!',
    addReceiverDoneDesc: 'Receiver information saved successfully!',
    addPersonError: 'Failed to add person. Please try again.',
    savePersonChangesSuccess: 'Sender changes saved successfully.',
    savePersonChangesError: 'Failed to save changes. Please try again.',
    senderNameLabel: 'SENDER NAME',
    receiverNameLabel: 'RECEIVER NAME',
    enterSenderNamePlaceholder: 'Enter sender name',
    enterReceiverNamePlaceholder: 'Enter receiver name',
    amountOnlyLabel: 'AMOUNT',
    enterAmountOnlyPlaceholder: 'Enter amount',
    addOtherInfo: 'Add other info',
    enterOtherNotesPlaceholder: 'Add other notes about gifts, items...',

    // Book Details Screen
    pin: 'Pin',
    unpin: 'Unpin',
    editLedger: 'Edit',
    deleteLedgerTitle: 'Delete Ledger',
    deleteLedgerDesc: 'Are you sure you want to move this ledger to trash?',
    moveToTrash: 'Move to trash',
    noTransactionRecords: 'No transaction records yet.',
    deletePersonConfirmDesc: 'Are you sure you want to delete this person from ledger?',
    pinStatusUpdateError: 'Could not change pin status.',
    deleteLedgerError: 'Could not delete ledger.',
    deletePersonError: 'Could not delete person.',
    addPerson: 'Add Person',
    quickAdd: 'Quick Add',
    exportFile: 'Export File',
    filterTitle: 'Filter',
    sortByLabel: 'SORT BY',
    newest: 'Newest',
    oldest: 'Oldest',
    alphabet: 'Alphabet A-Z',
    highestAmount: 'Highest amount',
    lowestAmount: 'Lowest amount',
    reset: 'Reset',
    apply: 'Apply',

    // Quick Add Screen
    quickAddListTitle: 'Quick Add List',
    enterNotesOptional: 'Enter notes (optional)',
    addToTempList: 'Add to temporary list',
    recentlyAdded: 'RECENTLY ADDED',
    noEntriesAdded: 'No entries added yet.',
    finish: 'Finish',
    saveBulkSuccess: 'Successfully saved {count} people to ledger.',
    saveBulkError: 'Failed to save list. Please try again.',

    // Export Screen
    selectFormat: 'SELECT FORMAT',
    formatImage: 'Image',
    selectColumns: 'SELECT COLUMNS',
    previewFile: 'Preview File',
    exportSuccessTitle: 'Export Successful',
    exportSuccessDesc: 'Successfully exported ledger "{name}" in {format} format with {cols} columns.',

    // Export Preview Screen [NEW]
    reportLedger: 'REPORT',
    exportDateLabel: 'Export date',
    totalRowsCount: 'Total {count} rows',
    shareNotSupported: 'Device does not support file sharing.',
    exportError: 'An error occurred while generating file.',
    captureViewError: 'Could not capture the preview region.',
    downloadFileBtn: 'Download File',
    fullFileEstimate: 'The full file will contain {count} rows',

    // Settings Screen
    settingsTitle: 'Settings',
    premiumTitle: 'UPGRADE PREMIUM',
    premiumDesc: 'Unlimited ledgers, cloud backup, file export & more.',
    premiumBtn: 'Get 3 days free trial',
    premiumSub: 'then 149,000đ / year',
    basicSettings: 'Basic Settings',
    passcodeLock: 'Passcode Lock',
    hideAmount: 'Hide amount in list',
    cloudSync: 'Cloud Sync & Backup',
    trash: 'Trash',
    terms: 'Terms of Use',
    privacy: 'Privacy Policy',
    rateApp: 'Write a review',
    shareApp: 'Share App',
    logout: 'Log out',
    loginRequiredTitle: 'Login required',
    loginRequiredFeedbackDesc: 'Please sign in to your cloud account to send feedback.',
    missingFeedbackDesc: 'Please enter your review before submitting.',
    thankYouFeedbackTitle: 'Thank you!',
    feedbackSuccessDesc: 'Your review has been recorded to help us improve the app.',
    close: 'Close',
    feedbackSubmitError: 'Unable to send your review right now. Please try again later.',
    feedbackQuestion: 'How do you like the app?',
    feedbackSubtitle: 'Share your experience to help us make Ledgers Book better every day.',
    feedbackPlaceholder: 'Enter feedback, bugs you found, or features you would like to see...',
    submitReview: 'Submit review',
    moodTerrible: 'Terrible',
    moodNotGood: 'Not good',
    moodNormal: 'Okay',
    moodHappy: 'Very satisfied',
    moodExcellent: 'Excellent!',
    logoutDesc: 'Are you sure you want to log out? Your data is secure and safely stored in the cloud.',
    notLoggedInLogoutDesc: 'You are not signed in to a cloud account, so you cannot log out.',
    logoutSuccessDesc: 'Signed out of your cloud account.',
    shareAppMessage: 'Ledgers Book - A secure app for recording wedding gifts, funeral donations, lucky money, and family events. Download now: https://solenghia.com',
    cloudSyncEnabledDesc: 'Cloud sync has been enabled.',
    premiumAccountPrefix: 'VIP Account',
    premiumUpgradeHigher: 'Upgrade to a higher plan',
    premiumMonthlyPlan: 'Monthly Plan',
    premiumYearlyPlan: 'Yearly Plan',
    premiumLifetimePlan: 'Lifetime Plan',
    premiumMonthlyUpgradeDesc: 'You are using the Monthly Plan. You can upgrade to Yearly or Lifetime to save more.',
    premiumYearlyUpgradeDesc: 'You are using the Yearly Plan. You can upgrade to Lifetime for permanent access.',
    premiumLifetimeDesc: 'You are using the Lifetime Plan.',
    premiumFeatureUnlimitedBooks: 'Unlimited ledgers',
    premiumFeatureUnlimitedPeople: 'Unlimited people entries',
    premiumFeatureFullExport: 'Full Excel / PDF export',
    premiumFeatureICloudBackup: 'iCloud backup',
    premiumFeaturePasscode: 'Secure passcode lock',
    premiumFeatureNoAds: 'No ads',
    premiumTrialExpiredTitle: '3-DAY TRIAL EXPIRED',
    premiumTrialExpiredDesc: 'Please upgrade to Premium or sign in to continue using the app.',
    premiumCurrentPlanBadge: 'Current plan',
    premiumLowerPlanButton: 'Cannot downgrade',
    premiumUpgradeNow: 'Upgrade now',
    premiumMonthlyDesc: 'Best if you want to try it short term',
    premiumYearlyDesc: 'Includes a 3-day free trial.',
    premiumYearlyUpgradeShortDesc: 'Upgrade to Yearly to save more.',
    premiumLifetimeShortDesc: 'Pay once, use forever.',
    premiumPopular: 'MOST POPULAR',
    premiumMonthPeriod: '/ mo',
    premiumYearPeriod: '/ year',
    restore: 'Restore',
    paymentPremiumTitle: 'Premium Payment',
    paymentMonthlyName: 'Monthly Plan (1 Month)',
    paymentYearlyName: 'Yearly Plan (12 Months)',
    paymentLifetimeName: 'Lifetime Plan (Forever)',
    paymentSuccessTitle: 'Payment successful!',
    paymentSuccessDesc: 'Your account has been upgraded to Premium. Enjoy all unlocked features!',
    getStarted: 'Get started',
    paymentLoading: 'Creating PayOS payment QR...',
    paymentInitErrorTitle: 'Setup error',
    paymentCreateError: 'Could not create the payment link. Please try again later.',
    paymentBack: 'Go back',
    paymentBankInstruction: 'Open your banking app to scan the QR code below, or transfer the exact amount with the exact content so the system can approve it automatically.',
    paymentListening: 'Automatically listening for payment',
    paymentManualTransferInfo: 'Manual transfer information',
    paymentReceivingBank: 'Receiving bank',
    paymentAccountOwner: 'Account owner',
    paymentAccountNumber: 'Account number',
    paymentTransferAmount: 'Transfer amount',
    paymentTransferContent: 'Transfer content',
    copiedTitle: 'Copied',
    copiedMessage: 'Copied {label} to clipboard.',
    authEmailPasswordRequired: 'Please enter both email and password.',
    authPasswordMismatch: 'Password confirmation does not match.',
    authLoginSuccess: 'Signed in successfully and cloud sync is enabled.',
    authRegisterSuccess: 'Account created successfully.',
    authGenericError: 'Something went wrong. Please try again.',
    authLoginTitle: 'Sign in',
    authRegisterTitle: 'Create account',
    authCloudTitle: 'Cloud Backup & Sync',
    authCloudSubtitle: 'Safely store your ledgers in the cloud so you do not lose data when changing devices.',
    emailPlaceholder: 'Enter email address',
    passwordLabel: 'PASSWORD',
    passwordPlaceholder: 'Enter password',
    confirmPasswordLabel: 'CONFIRM PASSWORD',
    confirmPasswordPlaceholder: 'Confirm password',
    authLoginButton: 'Sign in',
    authRegisterButton: 'Create account',
    authSwitchToRegister: 'No account yet? Create one',
    authSwitchToLogin: 'Already have an account? Sign in',
    passcodeDisableInstruction: 'Enter your current passcode to turn off protection.',
    passcodeUnlockInstruction: 'Enter your passcode to unlock the app.',
    passcodeSetupInstruction: 'If you forget this passcode, it cannot be recovered.\nPlease choose one carefully.',
    passcodeDisabledSuccess: 'Passcode lock has been turned off.',
    passcodeIncorrect: 'The passcode is incorrect. Please try again.',
    passcodeConfirmInstruction: 'Enter the new passcode again to confirm.',
    passcodeSetupSuccess: 'Passcode lock has been set up.',
    updateLanguageConfigError: 'Could not update language configuration.',
    updateCurrencyConfigError: 'Could not update currency configuration.',
    updateDateFormatConfigError: 'Could not update date format configuration.',
    profileDeletedSuccess: 'Profile deleted successfully.',
    deleteProfileError: 'Could not delete profile.',
    saveError: 'An error occurred while saving.',
    passcodeUnlockTitle: 'Unlock App',
    passcodeSetupTitle: 'Set Passcode',
    passcodePrompt: 'Enter passcode',
    trashRestoreSuccess: 'Ledger restored successfully.',
    trashRestoreError: 'Could not restore this ledger.',
    trashDeletePermanentSuccess: 'Ledger permanently deleted.',
    trashDeletePermanentError: 'Could not permanently delete this ledger.',
    trashEmptyConfirmTitle: 'Empty trash?',
    trashEmptyConfirmDesc: 'All ledgers in Trash will be permanently deleted. This action cannot be undone.',
    trashDeleteAll: 'Delete all',
    trashEmptySuccess: 'Trash has been emptied.',
    trashEmptyError: 'Could not empty Trash.',
    trashEmptyAction: 'Empty trash',
    trashEmptyTitle: 'Trash is empty',
    trashEmptySubtitle: 'Temporarily deleted ledgers will appear here.',
    deleteForever: 'Delete forever',
    deleteForeverConfirmTitle: 'Delete forever?',
    deleteForeverConfirmDesc: '"{name}" will be permanently deleted. This action cannot be undone.',

    // Basic Settings Screen
    basicSettingsTitle: 'Basic Settings',
    language: 'Change Language',
    currency: 'Change Currency',
    dateFormat: 'Date Format',
    clearData: 'Clear All Data',
    clearDataDesc: 'Factory reset will permanently erase all wedding, funeral,... books on this device. Please make sure you have exported backups before proceeding.',
    clearDataConfirmTitle: 'Delete all?',
    clearDataConfirmDesc: 'Are you sure you want to delete all data? This action cannot be undone.',
    clearDataSuccess: 'All app data has been deleted.',
    clearDataError: 'Could not delete data.',

    // Language Screen
    languageTitle: 'Language Settings',
    savingSettings: 'Saving settings...',

    // Stats Screen
    statsTitle: 'Statistics',
    totalBooks: 'Total books',
    totalReceived: 'Total received',
    totalSent: 'Total sent',
    totalPeople: 'Total people',
    statsByEvent: 'Stats by events',
    recentTransactions: 'Recent Transactions',
    received: 'Received',
    sent: 'Sent',
    wedding: 'Wedding',
    funeral: 'Funeral',
    sickness: 'Sickness Visit',
    housewarming: 'Housewarming',
    holiday: 'Holiday',
    loan: 'Loan',
    gift: 'Gift',
    birthday: 'Birthday',
    babyShower: 'Baby Shower',
    other: 'Other',
    formatLabel: 'Format',
    bookUnit: 'ledgers',
    peopleUnit: 'people',
    balance: 'Balance',
    receiveLedgers: 'Received ledgers',
    sendLedgers: 'Sent ledgers',
    detailByType: 'DETAILS BY TYPE',
    category: 'Ledger Type',
    bookCountLabel: 'Books',

    // List Screen
    listTitle: 'Everyone',
    searchPlaceholder: 'Search name, address, relationship...',
    address: 'Address',
    relationship: 'Relationship',
    noPeople: 'No contacts found',
    noPeopleDesc: 'List of family, relatives, friends, colleagues, neighbors... will appear here.',
    noAddress: 'No address recorded',
    visitCount: 'interactions',
    family: 'Family',
    relatives: 'Relatives',
    friends: 'Friends',
    neighbors: 'Neighbors',
    colleagues: 'Colleagues',

    // Person Detail Screen
    detailTitle: 'Personal Profile',
    history: 'Transaction History',
    editPerson: 'Edit Profile',
    deletePerson: 'Delete Profile',
    deletePersonConfirm: 'Delete Profile',
    deletePersonDesc: 'Are you sure you want to delete this person from all related ledgers? This action cannot be undone.',
    noHistory: 'No transaction history.',
    totalReceivedPerson: 'Total received from this person',
    totalSentPerson: 'Total sent to this person',
    infoSection: 'INFORMATION',
    receiveMoneyLedger: 'Received',
    sendMoneyLedger: 'Sent',

    // Person Edit Screen
    editTitle: 'Edit Info',
    addTitle: 'Add New Profile',
    fullName: 'Full Name',
    phoneNumber: 'Phone Number',
    notes: 'Notes',
    saveSuccess: 'Information saved successfully.',
    enterFullName: 'Enter full name',
    recordToLedger: 'RECORD TO LEDGER *',
    enterAddress: 'Enter address, hometown',
    amountLabel: 'AMOUNT (Đ) *',
    enterAmount: 'Enter transaction amount',
    enterPhoneNumber: 'Enter phone number',
    enterNotes: 'Enter notes or wishes...',
    errNameRequired: 'Please enter full name.',
    errLedgerRequired: 'Please select a ledger.',
    errAmountRequired: 'Please enter amount.',
    addSuccess: 'New profile added successfully.',
  }
};

export type LanguageType = 'Tiếng Việt' | 'English';

interface LanguageContextProps {
  language: LanguageType;
  currency: string;
  dateFormat: string;
  hideAmount: boolean;
  t: (key: keyof typeof translations['Tiếng Việt']) => string;
  changeLanguage: (lang: LanguageType) => Promise<void>;
  changeCurrency: (curr: string) => Promise<void>;
  changeDateFormat: (format: string) => Promise<void>;
  changeHideAmount: (val: boolean) => Promise<void>;
  loading: boolean;
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<LanguageType>('Tiếng Việt');
  const [currency, setCurrency] = useState<string>('đ');
  const [dateFormat, setDateFormat] = useState<string>('dd/mm/yyyy');
  const [hideAmount, setHideAmount] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  // Lấy cấu hình ngôn ngữ từ API backend khi khởi động ứng dụng
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await api.get('/api/settings');
        if (response.data) {
          if (response.data.language) {
            setLanguage(response.data.language as LanguageType);
          }
          if (response.data.currency) {
            setCurrency(response.data.currency);
          }
          if (response.data.dateFormat) {
            setDateFormat(response.data.dateFormat);
          }
        }
        // Đọc hideAmount từ SecureStore
        const savedHide = await SecureStore.getItemAsync('app_hide_amount');
        if (savedHide) {
          setHideAmount(savedHide === 'true');
        }
      } catch (error) {
        // Offline hoặc backend chưa chạy: giữ cài đặt local/mặc định.
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const changeLanguage = async (lang: LanguageType) => {
    try {
      setLanguage(lang);
      await api.post('/api/settings', { language: lang });
    } catch (error) {
      console.error('Không thể đồng bộ ngôn ngữ lên API:', error);
    }
  };

  const changeCurrency = async (curr: string) => {
    try {
      setCurrency(curr);
      await api.post('/api/settings', { currency: curr });
    } catch (error) {
      console.error('Không thể đồng bộ tiền tệ lên API:', error);
    }
  };

  const changeDateFormat = async (format: string) => {
    try {
      setDateFormat(format);
      await api.post('/api/settings', { dateFormat: format });
    } catch (error) {
      console.error('Không thể đồng bộ định dạng ngày tháng lên API:', error);
    }
  };

  const changeHideAmount = async (val: boolean) => {
    try {
      setHideAmount(val);
      await SecureStore.setItemAsync('app_hide_amount', val ? 'true' : 'false');
    } catch (error) {
      console.error('Không thể lưu trạng thái ẩn số tiền:', error);
    }
  };

  const t = (key: keyof typeof translations['Tiếng Việt']): string => {
    const dict = translations[language] || translations['Tiếng Việt'];
    return dict[key] || translations['Tiếng Việt'][key] || String(key);
  };

  return (
    <LanguageContext.Provider value={{ language, currency, dateFormat, hideAmount, t, changeLanguage, changeCurrency, changeDateFormat, changeHideAmount, loading }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
