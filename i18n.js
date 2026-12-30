/**
 * Bộ chuyển đổi ngôn ngữ tức thì Việt <-> Anh (1-Click Bilingual Switcher)
 * Phục vụ bán phần mềm tại Việt Nam (Zalo, FB, TopCode, ShareCode) & Quốc tế (Whop, Gumroad, CodeCanyon)
 */

window.I18N_DICT = {
  vi: {
    appSub: 'Tự động tìm & lọc khách hàng thật trên Facebook & Threads → Bắn thông báo về Telegram',
    badgePro: 'Đa Dịch Vụ + AI Pro',
    btnDemo: '🧪 Chạy Thử Demo',
    btnThreads: '🧵 Quét Threads',
    btnScanAll: '⚡ Quét Tất Cả',
    tabLeads: '📊 Khách Hàng Tiềm Năng',
    tabServices: '🗂️ Quản Lý Đa Dịch Vụ & Từ Khóa',
    tabSettings: '⚙️ Cấu Hình Telegram, AI & Quét Ngầm',
    tabExtension: '🧩 Chrome Extension (Group Kín)',
    statScannedLabel: 'Tổng bài đã kiểm tra',
    statQualifiedLabel: '🎯 Khách thật lọc được',
    statQualifiedSub: 'Đúng nhu cầu cần mua/thuê',
    statRejectedLabel: '🛡️ Đã chặn Seller / Quảng cáo',
    statRejectedSub: 'Loại bỏ đối thủ & bài rác',
    statTeleLabel: '📨 Đã bắn về Telegram',
    statTeleSub: 'Thông báo tức thì cho sale',
    searchPlaceholder: '🔍 Tìm theo nội dung, SĐT, người đăng...',
    exportCsv: '📥 Xuất CSV',
    clearAll: '🗑️ Xóa hết',
    btnNewService: '➕ Thêm Nhóm Dịch Vụ Mới',
    btnSaveSettings: '💾 Lưu Toàn Bộ Cấu Hình',
    // License Screen
    licTitle: '🔐 Kích Hoạt Bản Quyền Phần Mềm',
    licSubtitle: 'FB & Threads Lead Hunter Pro — Hệ thống AI săn khách đa dịch vụ tự động',
    licMachineLabel: 'MÃ MÁY CỦA BẠN (MACHINE ID):',
    licCopyId: '📋 Copy Mã Máy',
    licKeyLabel: 'NHẬP MÃ KÍCH HOẠT (LICENSE KEY):',
    licKeyPlaceholder: 'Dán mã LH-VIP-... hoặc LH-GLB-... vào đây',
    licActivateBtn: '🔓 Kích Hoạt & Mở Khóa Ngay',
    licVnGuideTitle: '💳 Chưa có Key? Mua / Thuê Bản Quyền Chính Hãng:',
    licGlobalGuide: '💡 Nếu bạn mua trên Whop / Gumroad: Hãy dán mã License Key trong email đơn hàng vào ô trên để mở khóa ngay lập tức!'
  },
  en: {
    appSub: 'Auto-discover & AI-filter real buyers on Facebook & Threads → Instant Telegram Alerts',
    badgePro: 'Multi-Service + AI Pro',
    btnDemo: '🧪 Run Demo',
    btnThreads: '🧵 Scan Threads',
    btnScanAll: '⚡ Scan All Now',
    tabLeads: '📊 Qualified Leads',
    tabServices: '🗂️ Services & Keywords',
    tabSettings: '⚙️ Telegram, AI & Search API',
    tabExtension: '🧩 Chrome Extension',
    statScannedLabel: 'Total Posts Scanned',
    statQualifiedLabel: '🎯 Verified Buyers Found',
    statQualifiedSub: 'High-intent customers looking to buy/hire',
    statRejectedLabel: '🛡️ Blocked Ads & Sellers',
    statRejectedSub: 'Filtered out competitors & spam',
    statTeleLabel: '📨 Sent to Telegram',
    statTeleSub: 'Real-time instant alerts',
    searchPlaceholder: '🔍 Search content, phone, author...',
    exportCsv: '📥 Export CSV',
    clearAll: '🗑️ Clear All',
    btnNewService: '➕ Add New Service Category',
    btnSaveSettings: '💾 Save All Settings',
    // License Screen
    licTitle: '🔐 Software License Activation',
    licSubtitle: 'FB & Threads Lead Hunter Pro — Automated AI Social Lead Engine',
    licMachineLabel: 'YOUR DEVICE / MACHINE ID:',
    licCopyId: '📋 Copy ID',
    licKeyLabel: 'ENTER YOUR LICENSE KEY:',
    licKeyPlaceholder: 'Paste your LH-GLB-... or LH-VIP-... key here',
    licActivateBtn: '🔓 Activate & Unlock Software',
    licVnGuideTitle: '💳 Need a License Key?',
    licGlobalGuide: '💡 Purchased via Whop / Gumroad? Paste the License Key from your order receipt above to unlock all Pro features instantly!'
  }
};

window.currentLang = localStorage.getItem('fblh_lang') || 'vi';

window.applyLanguage = function (lang) {
  window.currentLang = lang === 'en' ? 'en' : 'vi';
  localStorage.setItem('fblh_lang', window.currentLang);
  const d = window.I18N_DICT[window.currentLang];

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (d[key]) el.textContent = d[key];
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (d[key]) el.setAttribute('placeholder', d[key]);
  });

  // Update language button highlight
  document.querySelectorAll('.lang-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.lang === window.currentLang);
  });

  // Toggle VN payment helper visibility based on language
  const vnPayBox = document.getElementById('licVnPaymentBox');
  if (vnPayBox) {
    vnPayBox.classList.toggle('hidden', window.currentLang === 'en');
  }
};
