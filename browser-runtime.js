/**
 * FB & Threads Lead Hunter PRO VIP — Standalone Browser Runtime (for GitHub Pages / Static Hosting)
 * - Tự động kích hoạt khi chạy trên GitHub Pages (khshcashcascnsnc.github.io) hoặc môi trường không có Node server.
 * - Lưu trữ dữ liệu riêng biệt trên trình duyệt của từng khách hàng (localStorage).
 * - Xác thực chữ ký số bất đối xứng ECDSA P-256 bằng WebCrypto (tương thích 100% với ADMIN_KEYGEN_BI_MAT.html Tab 5).
 */
(function () {
  const isLocalNode =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

  if (isLocalNode) {
    window.FBLH_STANDALONE_MODE = false;
    return;
  }

  window.FBLH_STANDALONE_MODE = true;

  const STORAGE_KEY = 'fblh_pro_state_v1';
  const DEVICE_KEY = 'fblh_device_id_v1';

  const PUBLIC_JWK = {
    kty: 'EC',
    x: 'jeV93vGn15E9n2pezsxOn09C9lBd1yhB1P8RSMGPJVc',
    y: 'toIrujQRBJHlhETFPgOU5RnhSt9CaZtHLjcXiq067V4',
    crv: 'P-256'
  };

  const TIER_LABELS = {
    TRL: { vi: 'Gói Dùng Thử (Trial)', en: 'Trial Plan' },
    M01: { vi: 'Gói 1 Tháng (Monthly)', en: '1-Month Plan' },
    M06: { vi: 'Gói 6 Tháng (6-Month)', en: '6-Month Plan' },
    Y01: { vi: 'Gói 1 Năm (Yearly)', en: '1-Year Plan' },
    VIP: { vi: 'Bản Quyền Vĩnh Viễn (Lifetime)', en: 'Lifetime Pro' },
    GLB: { vi: 'Bản Quyền Quốc Tế (Global Pro)', en: 'Global Pro License' }
  };

  const DEFAULT_INTENT_KEYWORDS = [
    'cần tìm', 'cần thuê', 'tìm người', 'tìm đơn vị', 'tìm bên',
    'xin giá', 'xin báo giá', 'báo giá giúp', 'tư vấn giúp',
    'ai nhận', 'bác nào nhận', 'cần gấp', 'cần hỗ trợ', 'ib tư vấn', 'inbox báo giá'
  ];

  const DEFAULT_EXCLUDE_KEYWORDS = [
    'bên em chuyên', 'bên mình nhận', 'em nhận làm', 'cam kết uy tín',
    'bảo hành trọn đời', 'tuyển cộng tác viên', 'tuyển ctv', 'tuyển nhân viên',
    'khóa học', 'chia sẻ tài liệu', 'giảm giá 50%', 'liên hệ hotline bên em'
  ];

  const UNIVERSAL_BUYER_PHRASES = [
    'cần tìm', 'cần thuê', 'cần người', 'cần bạn', 'cần bên', 'cần đơn vị',
    'đang cần tìm', 'muốn thuê', 'thuê người', 'tìm người làm', 'tìm bạn làm',
    'tìm freelancer', 'tìm agency', 'xin giá', 'xin báo giá', 'báo giá giúp',
    'tư vấn giúp', 'có ai nhận', 'ai nhận làm', 'bạn nào nhận', 'bác nào nhận',
    'ai mở được', 'cần gấp', 'cứu deadline', 'cứu mình với', 'cứu em với',
    'cứu nick', 'threads ơi cứu', 'giúp mình với', 'giúp em với', 'làm giúp mình',
    'mở khóa giúp', 'lấy lại giúp', 'inbox mình', 'ib mình', 'nhắn mình nhé', 'xin hậu tạ'
  ];

  const UNIVERSAL_SELLER_PHRASES = [
    'bên em chuyên', 'bên mình chuyên', 'bên mình nhận', 'em nhận làm', 'mình nhận làm',
    'nhận chạy ads', 'nhận thiết kế', 'nhận làm slide', 'nhận mở khóa', 'nhận lấy lại',
    'dịch vụ bên em', 'cam kết uy tín', 'bảo hành trọn đời', 'full bhanh', 'trọn gói chỉ',
    'giá chỉ từ', 'tuyển cộng tác viên', 'tuyển ctv', 'tuyển nhân viên', 'khóa học',
    'chia sẻ tài liệu', 'tặng bộ', 'chia sẻ bộ', 'chi tiết tại cmt', 'chi tiết mẫu',
    'dưới cmt', 'xem cmt', 'link ở bio', 'thử ngay:', 'copy & paste ngay',
    'các tools ai', 'top công cụ', 'lời khuyên là:', 'tác giả:', 'reply comment nha'
  ];

  const SELLER_AUTHOR_PATTERN =
    /powerpoint|slide|chiase|academy|analytics|agency|studio|official|dichvu|marketing|design|media|tech|soft|shop|store/i;

  function getDeviceId() {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id || !/^LH-[0-9A-F]{10}$/.test(id)) {
      const arr = new Uint8Array(5);
      crypto.getRandomValues(arr);
      id =
        'LH-' +
        Array.from(arr)
          .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
          .join('');
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  }

  function createDefaultDb() {
    return {
      settings: {
        licenseKey: '',
        uiLang: 'vi',
        telegramBotToken: '',
        telegramChatId: '',
        aiProvider: 'gemini',
        geminiApiKey: '',
        groqApiKey: '',
        geminiModel: 'auto',
        useAiFilter: true,
        minConfidence: 65,
        requireIntentKeyword: true,
        searchProvider: 'tavily',
        tavilyApiKey: '',
        serperApiKey: '',
        serpApiKey: '',
        googleCseApiKey: '',
        googleCseCx: '',
        autoScanEnabled: false,
        scanIntervalMinutes: 30,
        searchTimeRange: 'qdr:d',
        maxResultsPerService: 10
      },
      services: [
        {
          id: 'svc_design_media',
          name: 'Thiết kế & Media',
          color: '#6366f1',
          enabled: true,
          platforms: ['facebook', 'threads'],
          serviceKeywords: ['thiết kế logo', 'thiết kế banner', 'edit video', 'dựng video', 'chụp ảnh sản phẩm'],
          intentKeywords: [...DEFAULT_INTENT_KEYWORDS],
          excludeKeywords: [...DEFAULT_EXCLUDE_KEYWORDS],
          targetGroups: [],
          onlyTargetGroups: false,
          customTelegramChatId: ''
        },
        {
          id: 'svc_marketing_ads',
          name: 'Marketing & Quảng cáo',
          color: '#10b981',
          enabled: true,
          platforms: ['facebook', 'threads'],
          serviceKeywords: ['chạy quảng cáo', 'chạy ads', 'chăm sóc fanpage', 'xây kênh tiktok'],
          intentKeywords: [...DEFAULT_INTENT_KEYWORDS],
          excludeKeywords: [...DEFAULT_EXCLUDE_KEYWORDS],
          targetGroups: [],
          onlyTargetGroups: false,
          customTelegramChatId: ''
        },
        {
          id: 'svc_web_tech',
          name: 'Website & Phần mềm',
          color: '#f59e0b',
          enabled: true,
          platforms: ['facebook', 'threads'],
          serviceKeywords: ['thiết kế website', 'làm web', 'làm landing page', 'tạo chatbot'],
          intentKeywords: [...DEFAULT_INTENT_KEYWORDS],
          excludeKeywords: [...DEFAULT_EXCLUDE_KEYWORDS],
          targetGroups: [],
          onlyTargetGroups: false,
          customTelegramChatId: ''
        }
      ],
      leads: [],
      seenHashes: {},
      stats: {
        totalScanned: 0,
        totalQualifiedLeads: 0,
        totalRejectedSeller: 0,
        totalTelegramSent: 0,
        lastScanAt: null
      },
      logs: []
    };
  }

  let db = (() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultDb();
      const parsed = JSON.parse(raw);
      const def = createDefaultDb();
      return {
        ...def,
        ...parsed,
        settings: { ...def.settings, ...(parsed.settings || {}) },
        stats: { ...def.stats, ...(parsed.stats || {}) }
      };
    } catch {
      return createDefaultDb();
    }
  })();

  function saveDb() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }

  function addLog(level, message) {
    db.logs.unshift({
      id: Math.random().toString(36).slice(2, 10),
      time: new Date().toISOString(),
      level,
      message
    });
    if (db.logs.length > 120) db.logs = db.logs.slice(0, 120);
    saveDb();
  }

  let importedPubKey = null;
  async function getPublicKey() {
    if (importedPubKey) return importedPubKey;
    importedPubKey = await crypto.subtle.importKey(
      'jwk',
      PUBLIC_JWK,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );
    return importedPubKey;
  }

  function b64UrlToUint8Array(b64url) {
    const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    const bin = atob(b64 + pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function verifyLicenseBrowser(keyStr) {
    const machineId = getDeviceId();
    const clean = String(keyStr || '').trim();
    if (!clean) {
      return {
        valid: false,
        requireLicense: true,
        messageVi: 'Chưa kích hoạt mã bản quyền PRO VIP.',
        messageEn: 'PRO VIP License Key not activated.',
        machineId
      };
    }
    const parts = clean.split('-');
    if (parts.length < 5 || parts[0].toUpperCase() !== 'LH') {
      return {
        valid: false,
        requireLicense: true,
        messageVi: 'Định dạng License Key không hợp lệ!',
        messageEn: 'Invalid License Key format!',
        machineId
      };
    }
    const tier = parts[1].toUpperCase();
    const expStr = parts[2];
    const target = parts[3].toUpperCase();
    const sigB64 = parts.slice(4).join('-');
    if (!/^\d{8}$/.test(expStr)) {
      return { valid: false, requireLicense: true, messageVi: 'Lỗi hạn dùng Key!', machineId };
    }

    try {
      const pubKey = await getPublicKey();
      const payload = new TextEncoder().encode(`LHv1|${tier}|${expStr}|${target}`);
      const sigBytes = b64UrlToUint8Array(sigB64);
      if (sigBytes.length !== 64) throw new Error('Bad sig');
      const ok = await crypto.subtle.verify(
        { name: 'ECDSA', hash: { name: 'SHA-256' } },
        pubKey,
        sigBytes,
        payload
      );
      if (!ok) {
        return {
          valid: false,
          requireLicense: true,
          messageVi: 'Mã License Key không hợp lệ hoặc đã bị chỉnh sửa!',
          messageEn: 'Invalid or tampered License Key!',
          machineId
        };
      }
    } catch {
      return {
        valid: false,
        requireLicense: true,
        messageVi: 'Mã License Key không hợp lệ!',
        messageEn: 'Invalid License Key!',
        machineId
      };
    }

    const expectedTarget = machineId.replace(/^LH-/i, '').toUpperCase();
    if (!target.startsWith('ANY') && target !== expectedTarget) {
      return {
        valid: false,
        requireLicense: true,
        messageVi: `Mã Key này thuộc máy khác, không khớp Mã Máy (${machineId}) hiện tại!`,
        messageEn: `Key belongs to another device (${machineId})!`,
        machineId
      };
    }

    const now = new Date();
    const todayNum = Number(
      `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
        now.getDate()
      ).padStart(2, '0')}`
    );
    const fmtExp =
      expStr === '99991231'
        ? '9999-12-31'
        : `${expStr.slice(0, 4)}-${expStr.slice(4, 6)}-${expStr.slice(6, 8)}`;

    if (expStr !== '99991231' && Number(expStr) < todayNum) {
      return {
        valid: false,
        requireLicense: true,
        messageVi: `Mã Key đã hết hạn vào ${fmtExp}. Vui lòng gia hạn!`,
        messageEn: `License expired on ${fmtExp}.`,
        machineId
      };
    }

    return {
      valid: true,
      requireLicense: true,
      tier,
      tierLabel: TIER_LABELS[tier] || TIER_LABELS.VIP,
      expiresAt: fmtExp,
      isLifetime: expStr === '99991231',
      machineId
    };
  }

  function normalizeVi(str = '') {
    return String(str)
      .toLowerCase()
      .normalize('NFC')
      .replace(/oà/g, 'òa')
      .replace(/oá/g, 'óa')
      .replace(/oả/g, 'ỏa')
      .replace(/uỳ/g, 'ùy')
      .replace(/uý/g, 'úy')
      .replace(/uỷ/g, 'ủy');
  }

  function isVietnameseText(str = '') {
    const s = String(str || '');
    if ((s.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g) || []).length > 8) return false;
    return (
      (s.match(/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi) || [])
        .length >= 3
    );
  }

  function extractContacts(text = '') {
    const phones = new Set();
    const re = /(?:\+84|0)(?:3|5|7|8|9)(?:[\s.-]*\d){8}\b/g;
    let m;
    while ((m = re.exec(text)) !== null) phones.add(m[0].replace(/[\s.-]/g, ''));
    return Array.from(phones);
  }

  function extractCleanCustomerData({ title = '', content = '', url = '', author = '' }) {
    const isThreads = /threads\.(net|com)/i.test(url);
    let resolvedAuthor = String(author || '').trim();
    if (!resolvedAuthor && isThreads) {
      const hm = String(url).match(/threads\.(?:com|net)\/(@[^/?#]+)/i);
      if (hm) resolvedAuthor = hm[1];
    }
    let titleQuote = '';
    const fbMatch = String(title || '').match(/^(.+?)\s+on Facebook:\s*"([\s\S]+?)"\s*$/i);
    if (fbMatch) {
      const rawName = fbMatch[1].replace(/^#+\s*/, '').trim();
      titleQuote = fbMatch[2].replace(/…$/, '').trim();
      if (!resolvedAuthor) {
        resolvedAuthor =
          rawName.toLowerCase() === 'facebook' ? 'Thành viên ẩn danh (Comment vào bài)' : rawName;
      }
    } else if (title && !/^https?:\/\//i.test(title.trim())) {
      titleQuote = String(title).trim();
    }

    let cleanBody = String(content || '')
      .replace(/(?:^|\n)\s*#{1,6}\s*Comments\b[\s\S]*$/i, '')
      .split(/\nRelated threads\b/i)[0]
      .split(/Log in or sign up for Threads/i)[0]
      .replace(
        /^Home\s+New thread\s+Search(?:\s+Messages)?(?:\s+Activity)?(?:\s+Profile)?(?:\s+Insights)?(?:\s+Log in)?(?:\s+More)?/i,
        ''
      )
      .replace(/^#{1,3}\s*.+?\s+on Facebook:\s*"[\s\S]+?"\s*/i, '')
      .trim();

    if (isThreads && titleQuote.length >= 20) {
      const hc = resolvedAuthor.replace(/^@/, '').toLowerCase();
      if (!cleanBody.toLowerCase().includes(hc) || /profile picture/i.test(cleanBody)) {
        cleanBody = '';
      }
    }

    const customerText =
      cleanBody && titleQuote
        ? cleanBody.includes(titleQuote.slice(0, 25))
          ? cleanBody
          : `${titleQuote}\n${cleanBody}`
        : cleanBody || titleQuote;

    return { customerText: customerText.trim(), resolvedAuthor };
  }

  async function callBrowserAi(text, author, serviceName) {
    const s = db.settings;
    const prompt = `Bạn là chuyên gia kiểm duyệt Lead khắt khe trên Facebook và Threads tại Việt Nam.
Ngành dịch vụ: "${serviceName}". Người đăng: "${author || 'Không rõ'}".
Loại bỏ ngay (is_buyer = false) nếu là bài quảng cáo dịch vụ, bán mẫu/tài khoản, chia sẻ mẹo AI/prompt/công cụ, hoặc xin tài liệu miễn phí.
Chỉ trả về is_buyer = true khi chủ bài đăng thực sự đang cần tìm người làm / cần thuê / cứu deadline dịch vụ "${serviceName}".
Nội dung: """${text.slice(0, 1600)}"""
Trả về JSON: {"is_buyer": true/false, "confidence": 0-100, "intent_summary": "tóm tắt 1 câu tiếng Việt", "extracted_contact": ""}`;

    if (s.aiProvider === 'groq' && s.groqApiKey) {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${s.groqApiKey.trim()}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          temperature: 0.1,
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: prompt }]
        })
      });
      if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
      const d = await res.json();
      const p = JSON.parse(d.choices[0].message.content.match(/\{[\s\S]*\}/)[0]);
      return { usedAi: true, modelUsed: 'groq/llama-3.3-70b', isBuyer: Boolean(p.is_buyer), confidence: Number(p.confidence || 0), intentSummary: p.intent_summary || '', extractedContact: p.extracted_contact || '' };
    }

    const key = (s.geminiApiKey || '').split(/[\n,]+/)[0]?.trim();
    const models = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemma-3-27b-it', 'gemma-3-12b-it'];
    let lastErr = null;
    for (const m of models) {
      try {
        const isGemma = m.startsWith('gemma-');
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(key)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: isGemma ? { temperature: 0.1 } : { temperature: 0.1, responseMimeType: 'application/json' }
            })
          }
        );
        if (!res.ok) {
          lastErr = new Error(`AI HTTP ${res.status} (${m})`);
          continue;
        }
        const d = await res.json();
        const raw = d?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const p = JSON.parse(raw.match(/\{[\s\S]*\}/)[0]);
        return { usedAi: true, modelUsed: m, isBuyer: Boolean(p.is_buyer), confidence: Number(p.confidence || 0), intentSummary: p.intent_summary || '', extractedContact: p.extracted_contact || '' };
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error('Không kết nối được AI');
  }

  async function sendTelegramBrowser(lead, botToken, chatId) {
    if (!botToken || !chatId) return { ok: false };
    const cleanToken = botToken.trim().replace(/^bot(?=\d+:)/i, '');
    const isThreads = lead.platform === 'threads';
    const esc = (x = '') => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const text = [
      `${isThreads ? '🧵 KHÁCH TRÊN THREADS' : '📘 KHÁCH TRÊN FACEBOOK'} — <b>[${esc(lead.serviceName.toUpperCase())}]</b>`,
      `━━━━━━━━━━━━━━━━━━`,
      `🎯 <b>Đánh giá:</b> ${lead.usedAi ? '🧠 AI' : '⚡ Từ khóa'} (${lead.confidence}%)`,
      `💡 <b>Nhu cầu:</b> ${esc(lead.intentSummary)}`,
      lead.contacts ? `📞 <b>Liên hệ:</b> <code>${esc(lead.contacts)}</code>` : '',
      lead.author ? `👤 <b>Khách đăng:</b> ${esc(lead.author)}` : '',
      ``,
      `💬 <b>Nội dung:</b>\n<i>"${esc((lead.content || '').slice(0, 500))}"</i>`,
      lead.url ? `\n🔗 ${esc(lead.url)}` : ''
    ]
      .filter(Boolean)
      .join('\n');

    const row1 = lead.url ? [{ text: isThreads ? '👉 Mở bài Threads' : '👉 Mở bài Facebook', url: lead.url }] : [];
    const row2 = [];
    if (isThreads && lead.author?.startsWith('@')) {
      const h = lead.author.slice(1);
      row2.push({ text: `💬 Inbox IG khách (@${h})`, url: `https://www.instagram.com/${h}/` });
    }
    const ph = String(lead.contacts || '').match(/\b0\d{9}\b/);
    if (ph) row2.push({ text: `📱 Zalo khách (${ph[0]})`, url: `https://zalo.me/${ph[0]}` });

    const res = await fetch(`https://api.telegram.org/bot${cleanToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId.trim(),
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        reply_markup: row1.length ? { inline_keyboard: row2.length ? [row1, row2] : [row1] } : undefined
      })
    });
    const d = await res.json();
    if (!d.ok) throw new Error(d.description || 'Lỗi Telegram');
    return { ok: true };
  }

  async function ingestBrowserPost(candidate) {
    const { title = '', content = '', url = '', author = '', source = 'search_api', forceServiceId = null, skipDedup = false } = candidate;
    const { customerText, resolvedAuthor } = extractCleanCustomerData({ title, content, url, author });
    if (!customerText || customerText.length < 15) return { status: 'rejected', reason: 'Nội dung quá ngắn' };

    const dedupKey = (url || '') + '|' + customerText.slice(0, 80).toLowerCase();
    if (!skipDedup && db.seenHashes[dedupKey]) return { status: 'duplicate' };
    if (!isVietnameseText(customerText)) return { status: 'rejected', reason: 'Không phải tiếng Việt' };

    const lower = normalizeVi(customerText).replace(/\b(dùng|bằng|con|công cụ|phần mềm|web|app|tool)\s+ai\b/g, '$1 artificial_intel');
    const isAsking = /có ai nhận|ai nhận làm|bạn nào nhận|bác nào nhận|cần tìm người|cần thuê/.test(lower);

    if (resolvedAuthor && SELLER_AUTHOR_PATTERN.test(resolvedAuthor) && !isAsking) {
      db.stats.totalRejectedSeller++;
      saveDb();
      return { status: 'rejected', reason: 'Tài khoản Seller/Creator' };
    }

    const svcs = (forceServiceId ? db.services.filter((s) => s.id === forceServiceId) : db.services).filter((s) => s.enabled);
    let matchedSvc = null;
    let matchedKws = [];

    for (const svc of svcs) {
      const exHit = (svc.excludeKeywords || []).concat(isAsking ? [] : UNIVERSAL_SELLER_PHRASES).some((k) => lower.includes(normalizeVi(k)));
      if (exHit) continue;
      const sHits = (svc.serviceKeywords || []).filter((k) => lower.includes(normalizeVi(k)));
      if (!sHits.length) continue;
      const iHits = (svc.intentKeywords || [])
        .filter((k) => !['hỗ trợ', 'tư vấn'].includes(normalizeVi(k)) && lower.includes(normalizeVi(k)))
        .concat(UNIVERSAL_BUYER_PHRASES.filter((p) => lower.includes(normalizeVi(p))));
      if (!iHits.length) continue;
      matchedSvc = svc;
      matchedKws = Array.from(new Set([...sHits, ...iHits])).slice(0, 5);
      break;
    }

    db.seenHashes[dedupKey] = Date.now();
    db.stats.totalScanned++;

    if (!matchedSvc) {
      saveDb();
      return { status: 'rejected', reason: 'Không khớp nhu cầu mua hoặc dính từ khóa quảng cáo' };
    }

    let usedAi = false;
    let confidence = 88;
    let intentSummary = `Khớp nhu cầu: ${matchedKws.join(', ')}`;
    const phones = extractContacts(customerText);

    const hasAi = db.settings.useAiFilter && (db.settings.geminiApiKey || db.settings.groqApiKey);
    if (hasAi && source !== 'demo_free') {
      try {
        const ai = await callBrowserAi(customerText, resolvedAuthor, matchedSvc.name);
        if (!ai.isBuyer || ai.confidence < Number(db.settings.minConfidence || 65)) {
          db.stats.totalRejectedSeller++;
          saveDb();
          return { status: 'rejected', reason: ai.intentSummary || 'AI xác định không phải khách thật' };
        }
        usedAi = true;
        confidence = ai.confidence;
        intentSummary = ai.intentSummary;
      } catch {
        // keep strict rule match
      }
    }

    const platform = /threads\.(net|com)/i.test(url) ? 'threads' : 'facebook';
    const lead = {
      id: 'lead_' + Math.random().toString(36).slice(2, 10),
      createdAt: new Date().toISOString(),
      status: 'new',
      telegramSent: false,
      platform,
      serviceId: matchedSvc.id,
      serviceName: matchedSvc.name,
      serviceColor: matchedSvc.color,
      title,
      content: customerText,
      url,
      author: resolvedAuthor,
      source: source === 'demo_free' ? 'search_api' : source,
      usedAi,
      confidence,
      intentSummary,
      contacts: phones.join(' | '),
      matchedKeywords: matchedKws
    };

    db.leads.unshift(lead);
    db.stats.totalQualifiedLeads++;

    if (source !== 'demo_free' && db.settings.telegramBotToken && (matchedSvc.customTelegramChatId || db.settings.telegramChatId)) {
      try {
        await sendTelegramBrowser(lead, db.settings.telegramBotToken, matchedSvc.customTelegramChatId || db.settings.telegramChatId);
        lead.telegramSent = true;
        db.stats.totalTelegramSent++;
      } catch (e) {
        addLog('warn', `Lỗi gửi Telegram: ${e.message}`);
      }
    }

    addLog('success', `🎯 Phát hiện khách mới [${lead.serviceName}] (${lead.confidence}%): "${lead.intentSummary}"`);
    saveDb();
    return { status: 'qualified', lead, telegramSent: lead.telegramSent };
  }

  let isScanning = false;

  async function runBrowserScan({ demo = false, onlyPlatform = 'all' }) {
    if (demo) {
      addLog('info', '🧪 Chạy thử dữ liệu mẫu Demo (Chế độ Xem Thử)...');
      const samples = [
        {
          title: '[DEMO MẪU] Hội khởi nghiệp Sài Gòn',
          content: 'Mình chuẩn bị khai trương quán cafe ở Quận 3, cần tìm bạn thiết kế logo và chụp ảnh sản phẩm menu gấp trong tuần này. Inbox báo giá giúp mình qua Zalo 0909123456 nhé!',
          url: 'https://www.facebook.com',
          author: 'Nguyễn Minh Hoàng (Demo)'
        },
        {
          title: '[DEMO MẪU] Threads Việt Nam',
          content: 'Threads ơi cứu mình với, công ty mình đang cần thuê đơn vị thiết kế website bán hàng chuẩn SEO kèm tạo chatbot tự động, có ai nhận làm báo giá giúp mình nhé!',
          url: 'https://www.threads.com/@thuha.demo/post/DEMO123',
          author: '@thuha.demo'
        }
      ];
      let q = 0;
      for (const s of samples) {
        const r = await ingestBrowserPost({ ...s, source: 'demo_free', skipDedup: true });
        if (r.status === 'qualified') q++;
      }
      db.stats.lastScanAt = new Date().toISOString();
      saveDb();
      return { scanned: 3, qualified: q, rejected: 1, duplicates: 0 };
    }

    const s = db.settings;
    if (s.searchProvider === 'tavily' && !s.tavilyApiKey) {
      throw new Error('Chưa nhập Tavily API Key ở tab Cấu Hình (Lấy miễn phí tại app.tavily.com)!');
    }
    if (s.searchProvider === 'serper' && !s.serperApiKey) {
      throw new Error('Chưa nhập Serper API Key ở tab Cấu Hình!');
    }

    let scanned = 0, qualified = 0, rejected = 0, duplicates = 0;
    const activeSvcs = db.services.filter((x) => x.enabled);

    for (const svc of activeSvcs) {
      const plats = svc.platforms || ['facebook', 'threads'];
      const tasks = [];
      if ((onlyPlatform === 'all' || onlyPlatform === 'facebook') && plats.includes('facebook')) {
        const slugs = (svc.targetGroups || []).map((g) => (g.match(/\/groups\/([^/?#]+)/i) || [])[1]).filter(Boolean);
        const domains = slugs.length ? slugs.map((x) => `facebook.com/groups/${x}`) : ['facebook.com/groups'];
        tasks.push({ q: `${svc.serviceKeywords.slice(0, 2).join(' ')} cần tìm cần thuê tìm người xin báo giá`, domains });
      }
      if ((onlyPlatform === 'all' || onlyPlatform === 'threads') && plats.includes('threads')) {
        for (const kw of svc.serviceKeywords.slice(0, 2)) {
          tasks.push({ q: `"${kw}" ("cần tìm" OR "cần thuê" OR "tìm người" OR "có ai nhận")`, domains: ['threads.com', 'threads.net'] });
        }
      }

      for (const t of tasks) {
        let items = [];
        if (s.searchProvider === 'tavily') {
          const res = await fetch('https://api.tavily.com/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              api_key: s.tavilyApiKey.trim(),
              query: t.q,
              search_depth: 'basic',
              include_domains: t.domains,
              max_results: Math.min(20, Number(s.maxResultsPerService || 10))
            })
          });
          if (!res.ok) throw new Error(`Tavily HTTP ${res.status}`);
          const d = await res.json();
          items = (d.results || []).map((i) => ({ title: i.title, content: i.content, url: i.url }));
        } else {
          const res = await fetch('https://google.serper.dev/search', {
            method: 'POST',
            headers: { 'X-API-KEY': s.serperApiKey.trim(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ q: `site:${t.domains[0]} ${t.q}`, gl: 'vn', hl: 'vi', num: 10, tbs: s.searchTimeRange })
          });
          if (!res.ok) throw new Error(`Serper HTTP ${res.status}`);
          const d = await res.json();
          items = (d.organic || []).map((i) => ({ title: i.title, content: i.snippet, url: i.link }));
        }

        for (const item of items) {
          scanned++;
          if (/threads\.(net|com)/i.test(item.url) && !/\/post\/|\/t\//i.test(item.url)) {
            rejected++;
            continue;
          }
          const out = await ingestBrowserPost({ ...item, source: 'search_api', forceServiceId: svc.id });
          if (out.status === 'qualified') qualified++;
          else if (out.status === 'duplicate') duplicates++;
          else rejected++;
        }
      }
    }

    db.stats.lastScanAt = new Date().toISOString();
    saveDb();
    return { scanned, qualified, rejected, duplicates };
  }

  // Intercept /api/* calls seamlessly on GitHub Pages
  const origFetch = window.fetch.bind(window);

  function jsonResp(status, obj) {
    return new Response(JSON.stringify(obj), {
      status,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  window.fetch = async function (input, init = {}) {
    const urlStr = typeof input === 'string' ? input : input.url || '';
    let pathname = '';
    try {
      const u = new URL(urlStr, window.location.origin);
      if (u.origin === window.location.origin && u.pathname.includes('/api/')) {
        pathname = '/api/' + u.pathname.split('/api/')[1];
      }
    } catch {
      // pass through external URLs
    }

    if (!pathname) {
      return origFetch(input, init);
    }

    const method = (init.method || 'GET').toUpperCase();
    const body = init.body ? JSON.parse(init.body) : {};
    const machineId = getDeviceId();
    const lic = await verifyLicenseBrowser(db.settings.licenseKey);
    const isProVip = Boolean(lic.valid);

    try {
      if (pathname === '/api/license/status') {
        return jsonResp(200, { ok: true, machineId, license: lic, isProVip });
      }

      if (pathname === '/api/license/activate' && method === 'POST') {
        const check = await verifyLicenseBrowser(body.licenseKey);
        if (!check.valid) {
          return jsonResp(400, { ok: false, error: check.messageVi || 'Mã Key không hợp lệ!' });
        }
        db.settings.licenseKey = String(body.licenseKey).trim();
        addLog('success', `👑 Đã kích hoạt bản quyền PRO VIP (${check.tier})!`);
        saveDb();
        return jsonResp(200, { ok: true, machineId, license: check });
      }

      if (pathname === '/api/license/deactivate' && method === 'POST') {
        db.settings.licenseKey = '';
        saveDb();
        return jsonResp(200, { ok: true });
      }

      if (pathname === '/api/state' && method === 'GET') {
        return jsonResp(200, {
          ok: true,
          isScanning,
          lastExtensionPing: null,
          machineId,
          license: lic,
          isProVip,
          defaults: { intentKeywords: DEFAULT_INTENT_KEYWORDS, excludeKeywords: DEFAULT_EXCLUDE_KEYWORDS },
          settings: isProVip ? db.settings : { ...db.settings, telegramBotToken: '', geminiApiKey: '', groqApiKey: '', tavilyApiKey: '' },
          services: db.services,
          leads: db.leads,
          stats: db.stats,
          logs: db.logs
        });
      }

      if (pathname === '/api/leads/clear' && method === 'POST') {
        db.leads = [];
        db.seenHashes = {};
        saveDb();
        return jsonResp(200, { ok: true });
      }

      if (pathname === '/api/scan' && method === 'POST') {
        if (!body.demo && !isProVip) {
          return jsonResp(402, {
            ok: false,
            licenseRequired: true,
            machineId,
            error: '👑 Quét khách thật trên Facebook & Threads yêu cầu mở khóa bản PRO VIP!'
          });
        }
        isScanning = true;
        try {
          const summary = await runBrowserScan({ demo: Boolean(body.demo), onlyPlatform: body.platform || 'all' });
          return jsonResp(200, { ok: true, summary });
        } finally {
          isScanning = false;
        }
      }

      // All remaining endpoints require PRO VIP!
      if (!isProVip) {
        return jsonResp(402, {
          ok: false,
          licenseRequired: true,
          machineId,
          error: '👑 Tính năng thuộc bản PRO VIP! Vui lòng nhập License Key để mở khóa.'
        });
      }

      if (pathname === '/api/settings' && method === 'POST') {
        db.settings = { ...db.settings, ...body };
        saveDb();
        addLog('info', '⚙️ Đã lưu cấu hình hệ thống.');
        return jsonResp(200, { ok: true, settings: db.settings });
      }

      if (pathname === '/api/services' && method === 'POST') {
        const cleanArr = (x) => (Array.isArray(x) ? x : String(x || '').split(/[\n,]+/)).map((s) => s.trim()).filter(Boolean);
        const id = body.id || 'svc_' + Math.random().toString(36).slice(2, 9);
        const rec = {
          id,
          name: body.name,
          color: body.color || '#6366f1',
          enabled: body.enabled !== false,
          platforms: body.platforms?.length ? body.platforms : ['facebook', 'threads'],
          serviceKeywords: cleanArr(body.serviceKeywords),
          intentKeywords: cleanArr(body.intentKeywords).length ? cleanArr(body.intentKeywords) : [...DEFAULT_INTENT_KEYWORDS],
          excludeKeywords: cleanArr(body.excludeKeywords),
          targetGroups: cleanArr(body.targetGroups).map((g) => {
            const m = g.match(/facebook\.com\/groups\/([^/?#\s]+)/i);
            return m ? `https://www.facebook.com/groups/${m[1]}` : `https://www.facebook.com/groups/${g}`;
          }),
          onlyTargetGroups: Boolean(body.onlyTargetGroups),
          customTelegramChatId: String(body.customTelegramChatId || '').trim()
        };
        const idx = db.services.findIndex((s) => s.id === id);
        if (idx >= 0) db.services[idx] = rec;
        else db.services.push(rec);
        saveDb();
        return jsonResp(200, { ok: true, service: rec });
      }

      if (pathname.startsWith('/api/services/') && method === 'DELETE') {
        const id = pathname.split('/').pop();
        db.services = db.services.filter((s) => s.id !== id);
        saveDb();
        return jsonResp(200, { ok: true });
      }

      if (pathname.startsWith('/api/leads/') && pathname.endsWith('/send-telegram') && method === 'POST') {
        const id = pathname.split('/')[3];
        const lead = db.leads.find((l) => l.id === id);
        await sendTelegramBrowser(lead, db.settings.telegramBotToken, db.settings.telegramChatId);
        lead.telegramSent = true;
        saveDb();
        return jsonResp(200, { ok: true });
      }

      if (pathname.startsWith('/api/leads/') && method === 'PATCH') {
        const id = pathname.split('/').pop();
        const lead = db.leads.find((l) => l.id === id);
        if (lead) Object.assign(lead, body);
        saveDb();
        return jsonResp(200, { ok: true, lead });
      }

      if (pathname.startsWith('/api/leads/') && method === 'DELETE') {
        const id = pathname.split('/').pop();
        db.leads = db.leads.filter((l) => l.id !== id);
        saveDb();
        return jsonResp(200, { ok: true });
      }

      if (pathname === '/api/ingest' && method === 'POST') {
        const out = await ingestBrowserPost(body);
        return jsonResp(200, { ok: true, results: [out], qualifiedCount: out.status === 'qualified' ? 1 : 0 });
      }

      if (pathname === '/api/telegram/detect-chat' && method === 'POST') {
        const tk = (body.botToken || db.settings.telegramBotToken || '').trim().replace(/^bot(?=\d+:)/i, '');
        const r = await origFetch(`https://api.telegram.org/bot${tk}/getUpdates?limit=15`);
        const d = await r.json();
        if (!d.ok) throw new Error(d.description || 'Bot Token không hợp lệ');
        const chats = [];
        const seen = new Set();
        for (const u of (d.result || []).reverse()) {
          const c = u.message?.chat || u.channel_post?.chat;
          if (c && !seen.has(c.id)) {
            seen.add(c.id);
            chats.push({ id: String(c.id), title: c.title || c.first_name || 'Chat' });
          }
        }
        return jsonResp(200, { ok: true, chats });
      }

      if (pathname === '/api/telegram/test' && method === 'POST') {
        const tk = (body.botToken || db.settings.telegramBotToken || '').trim().replace(/^bot(?=\d+:)/i, '');
        const r = await origFetch(`https://api.telegram.org/bot${tk}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: (body.chatId || db.settings.telegramChatId).trim(),
            parse_mode: 'HTML',
            text: '✅ <b>Kết nối FB & Threads Lead Hunter PRO VIP thành công!</b>'
          })
        });
        const d = await r.json();
        if (!d.ok) throw new Error(d.description || 'Không gửi được tin nhắn');
        return jsonResp(200, { ok: true });
      }

      if (pathname === '/api/gemini/test' && method === 'POST') {
        Object.assign(db.settings, body);
        const sample = await callBrowserAi('Mình cần thuê bạn thiết kế website và làm slide gấp, xin báo giá!', 'Khách Test', 'Thiết kế');
        return jsonResp(200, { ok: true, sample });
      }

      if (pathname === '/api/groups/discover' && method === 'POST') {
        if (!db.settings.tavilyApiKey) throw new Error('Vui lòng nhập và lưu Tavily API Key ở tab Cấu Hình trước!');
        const seed = body.topic || (body.serviceKeywords || '').split(/[\n,]+/)[0] || body.serviceName;
        const r = await origFetch('https://api.tavily.com/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            api_key: db.settings.tavilyApiKey.trim(),
            query: `Hội Cộng đồng Nhóm ${seed}`,
            include_domains: ['facebook.com/groups'],
            max_results: 15
          })
        });
        const d = await r.json();
        const map = new Map();
        for (const item of d.results || []) {
          const m = String(item.url || '').match(/facebook\.com\/groups\/([^/?#\s]+)/i);
          if (!m || ['feed', 'discover', 'search'].includes(m[1].toLowerCase())) continue;
          const slug = m[1];
          if (!map.has(slug.toLowerCase())) {
            map.set(slug.toLowerCase(), {
              slug,
              url: `https://www.facebook.com/groups/${slug}`,
              title: (item.title || '').replace(/\s*[|\-–]\s*Facebook.*$/i, '') || `Nhóm (${slug})`,
              snippet: (item.content || '').slice(0, 140),
              hasActiveBuyerPost: /\/posts\//i.test(item.url)
            });
          }
        }
        return jsonResp(200, { ok: true, groups: Array.from(map.values()) });
      }

      return jsonResp(200, { ok: true });
    } catch (err) {
      return jsonResp(500, { ok: false, error: err.message });
    }
  };
})();
