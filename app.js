let appState = {
  settings: {},
  services: [],
  leads: [],
  stats: {},
  logs: [],
  defaults: { intentKeywords: [], excludeKeywords: [] },
  lastExtensionPing: null,
  isScanning: false
};

let settingsHydrated = false;

function showToast(msg, type = 'success') {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json();
  if (res.status === 402 || data.licenseRequired) {
    showLicenseGate(data.machineId, data.error);
    throw new Error(data.error || 'License activation required');
  }
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Lỗi HTTP ${res.status}`);
  }
  return data;
}

function showLicenseGate(machineId, errorMsg = '') {
  const overlay = document.getElementById('licenseGateOverlay');
  if (machineId) {
    document.getElementById('licMachineIdInput').value = machineId;
  }
  const errBox = document.getElementById('licErrorMsg');
  if (errorMsg) {
    errBox.textContent = errorMsg;
    errBox.classList.remove('hidden');
  } else {
    errBox.classList.add('hidden');
  }
  overlay.classList.remove('hidden');
}

function hideLicenseGate() {
  document.getElementById('licenseGateOverlay').classList.add('hidden');
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit'
  });
}

// Tabs switching
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

async function fetchState(hydrateForm = false) {
  try {
    const data = await api('/api/state');
    appState = data;
    renderHeaderStatus();
    renderStats();
    renderServiceFilterDropdown();
    renderLeads();
    renderLogs();
    renderServices();
    if (hydrateForm || !settingsHydrated) {
      hydrateSettingsForm();
      settingsHydrated = true;
    }
  } catch (err) {
    console.error('Lỗi tải trạng thái:', err);
  }
}

function requireProVipOrOpenModal(reasonVi, reasonEn) {
  if (appState.isProVip) return true;
  const msg = window.currentLang === 'en' ? reasonEn : reasonVi;
  showLicenseGate(appState.machineId, msg);
  return false;
}

function renderHeaderStatus() {
  const { settings, lastExtensionPing, license, machineId, isProVip } = appState;
  window.appMachineId = machineId;

  const freeBanner = document.getElementById('freeModeBanner');
  if (freeBanner) {
    freeBanner.classList.toggle('hidden', Boolean(isProVip));
  }

  const pillLic = document.getElementById('pillLicense');
  if (pillLic) {
    const isEn = window.currentLang === 'en';
    if (isProVip && license) {
      const tierName = isEn ? license.tierLabel?.en : license.tierLabel?.vi;
      const expLabel = license.isLifetime
        ? isEn
          ? 'Lifetime'
          : 'Vĩnh viễn'
        : license.expiresAt;
      pillLic.className = 'pill pill-on';
      pillLic.textContent = `👑 PRO VIP (${expLabel})`;
      pillLic.onclick = async () => {
        const msg = isEn
          ? `PRO VIP ACTIVE!\nPlan: ${tierName}\nExpires: ${expLabel}\nMachine ID: ${machineId}\n\nDo you want to lock/sign out of this Key to test Free Mode?`
          : `👑 ĐÃ MỞ KHÓA BẢN PRO VIP!\nGói: ${tierName}\nHạn dùng: ${expLabel}\nMã máy: ${machineId}\n\nBạn có muốn thoát Key này để xem thử chế độ khóa Free không?`;
        if (license.requireLicense !== false && confirm(msg)) {
          await fetch('/api/license/deactivate', { method: 'POST' });
          await fetchState(true);
          showToast('🔒 Đã chuyển về chế độ Free (Khóa PRO VIP)');
        }
      };
    } else {
      pillLic.className = 'pill pill-locked';
      pillLic.textContent = isEn ? '🔑 Unlock PRO VIP' : '🔑 Nhập Key Mở Khóa PRO VIP';
      pillLic.onclick = () => showLicenseGate(machineId);
    }
  }

  const pillTele = document.getElementById('pillTelegram');
  const teleOk = Boolean(settings.telegramBotToken && settings.telegramChatId);
  pillTele.className = `pill ${teleOk ? 'pill-on' : 'pill-off'}`;
  pillTele.textContent = teleOk ? '📨 Telegram: Đã kết nối' : '📨 Telegram: Chưa cài';

  const pillAi = document.getElementById('pillAi');
  const aiOk = Boolean(
    settings.useAiFilter && (settings.geminiApiKey || settings.groqApiKey)
  );
  pillAi.className = `pill ${aiOk ? 'pill-on' : 'pill-off'}`;
  pillAi.textContent = aiOk
    ? `🧠 AI (${settings.aiProvider === 'groq' ? 'Groq' : 'Google'}): Đang bật`
    : '⚡ Lọc: Chế độ Từ khóa';

  const pillScan = document.getElementById('pillAutoScan');
  pillScan.className = `pill ${settings.autoScanEnabled ? 'pill-on' : 'pill-off'}`;
  pillScan.textContent = settings.autoScanEnabled
    ? `⏰ Quét ngầm: ${settings.scanIntervalMinutes}p/lần`
    : '⏰ Quét ngầm: Thủ công';

  const pillExt = document.getElementById('pillExtension');
  const extRecent =
    lastExtensionPing && Date.now() - new Date(lastExtensionPing).getTime() < 15 * 60 * 1000;
  pillExt.className = `pill ${extRecent ? 'pill-on' : 'pill-off'}`;
  pillExt.textContent = extRecent ? '🧩 Extension: Đang hoạt động' : '🧩 Extension: Chờ mở FB';

  const btnScan = document.getElementById('btnScanNow');
  if (appState.isScanning) {
    btnScan.textContent = '⏹️ Đang quét... (Bấm để dừng)';
    btnScan.classList.add('btn-danger-ghost');
  } else {
    btnScan.textContent = '⚡ Quét Tất Cả';
    btnScan.classList.remove('btn-danger-ghost');
  }
}

function renderStats() {
  const { stats, leads, services } = appState;
  document.getElementById('statScanned').textContent = stats.totalScanned || 0;
  document.getElementById('statQualified').textContent = stats.totalQualifiedLeads || 0;
  document.getElementById('statRejected').textContent = stats.totalRejectedSeller || 0;
  document.getElementById('statTelegram').textContent = stats.totalTelegramSent || 0;
  document.getElementById('statLastScan').textContent = stats.lastScanAt
    ? `Quét gần nhất: ${formatTime(stats.lastScanAt)}`
    : 'Chưa có phiên quét nào';

  document.getElementById('leadCountBadge').textContent = leads.length;
  document.getElementById('serviceCountBadge').textContent = services.length;
}

function renderServiceFilterDropdown() {
  const select = document.getElementById('filterService');
  const current = select.value;
  const opts = ['<option value="all">Tất cả dịch vụ</option>'];
  for (const s of appState.services) {
    opts.push(`<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`);
  }
  select.innerHTML = opts.join('');
  if ([...select.options].some((o) => o.value === current)) {
    select.value = current;
  }
}

function renderLeads() {
  const container = document.getElementById('leadsList');
  const q = document.getElementById('filterSearch').value.trim().toLowerCase();
  const svc = document.getElementById('filterService').value;
  const plat = document.getElementById('filterPlatform').value;
  const status = document.getElementById('filterStatus').value;
  const source = document.getElementById('filterSource').value;

  const filtered = appState.leads.filter((l) => {
    const leadPlat =
      l.platform || (/threads\.(net|com)/i.test(l.url || '') ? 'threads' : 'facebook');
    if (svc !== 'all' && l.serviceId !== svc) return false;
    if (plat !== 'all' && leadPlat !== plat) return false;
    if (status !== 'all' && l.status !== status) return false;
    if (source !== 'all' && l.source !== source) return false;
    if (q) {
      const hay = `${l.content} ${l.intentSummary} ${l.contacts} ${l.author} ${l.serviceName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Chưa có khách hàng nào trong danh sách lọc</h3>
        <p class="mt-8">Bấm nút <b>"🧪 Chạy Thử Demo"</b> ở góc phải trên cùng để xem thử luồng lọc khách AI & bắn về Telegram, hoặc cài đặt API để quét thật!</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered
    .map((lead) => {
      const isThreads =
        lead.platform === 'threads' || /threads\.(net|com)/i.test(lead.url || '');
      const sourceText =
        lead.source === 'extension'
          ? '🧩 Extension'
          : lead.source === 'manual_test'
          ? '🧪 Test thủ công'
          : '🌐 Quét ngầm';

      return `
        <article class="lead-card status-${escapeHtml(lead.status)}">
          <div class="lead-header">
            <div class="lead-badges">
              <span class="platform-badge ${isThreads ? 'platform-threads' : 'platform-facebook'}">
                ${isThreads ? '🧵 Threads' : '📘 Facebook'}
              </span>
              <span class="svc-badge" style="background:${escapeHtml(lead.serviceColor || '#6366f1')}">
                ${escapeHtml(lead.serviceName)}
              </span>
              <span class="ai-badge">
                ${lead.usedAi ? '🧠 AI Gemini' : '⚡ Từ khóa'}: ${Number(lead.confidence || 0)}%
              </span>
              ${lead.telegramSent ? '<span class="tele-sent-badge">✓ Đã bắn Tele</span>' : ''}
            </div>
            <span class="lead-time">${formatTime(lead.createdAt)} • ${sourceText}</span>
          </div>

          <div class="lead-summary">💡 ${escapeHtml(lead.intentSummary || 'Khách đang tìm dịch vụ')}</div>

          ${
            lead.contacts
              ? `<div class="lead-contact-box">📞 Liên hệ / Ngân sách: <span>${escapeHtml(
                  lead.contacts
                )}</span></div>`
              : ''
          }

          <div class="lead-content">${escapeHtml(lead.content)}</div>

          <div class="lead-footer">
            <div class="lead-meta">
              ${lead.author ? `👤 <b>Khách đăng: ${escapeHtml(lead.author)}</b> • ` : ''}
              ${
                lead.matchedKeywords?.length
                  ? `🔑 Khớp: <i>${escapeHtml(lead.matchedKeywords.join(', '))}</i>`
                  : ''
              }
            </div>
            <div class="lead-actions">
              ${
                lead.url
                  ? `<a href="${escapeHtml(
                      lead.url
                    )}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">${
                      isThreads ? '👉 Mở bài Threads' : '👉 Mở bài Facebook'
                    }</a>`
                  : ''
              }
              ${
                isThreads && lead.author && lead.author.startsWith('@')
                  ? `<a href="https://www.instagram.com/${encodeURIComponent(
                      lead.author.replace(/^@/, '')
                    )}/" target="_blank" rel="noopener" class="btn btn-secondary btn-sm" title="Tài khoản Threads dùng chung tên với Instagram nên bạn có thể nhắn tin riêng 1-1 cho khách tại đây!">💬 Inbox IG khách (${escapeHtml(
                      lead.author
                    )})</a>`
                  : ''
              }
              ${(() => {
                const ph = String(lead.contacts || '').match(/\b0\d{9}\b/);
                return ph
                  ? `<a href="https://zalo.me/${ph[0]}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">📱 Zalo khách (${ph[0]})</a>`
                  : '';
              })()}
              <button class="btn btn-outline btn-sm" onclick="resendTelegram('${escapeHtml(lead.id)}')">
                📨 Bắn Tele
              </button>
              <button class="btn btn-secondary btn-sm" onclick="toggleContacted('${escapeHtml(
                lead.id
              )}', '${escapeHtml(lead.status)}')">
                ${lead.status === 'contacted' ? '↩️ Chưa xử lý' : '✅ Đã tư vấn'}
              </button>
              <button class="btn btn-danger-ghost btn-sm" onclick="removeLead('${escapeHtml(lead.id)}')">
                ✕
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

['filterSearch', 'filterService', 'filterPlatform', 'filterStatus', 'filterSource'].forEach((id) => {
  document.getElementById(id).addEventListener('input', renderLeads);
});

window.toggleContacted = async (id, currentStatus) => {
  const next = currentStatus === 'contacted' ? 'new' : 'contacted';
  try {
    await api(`/api/leads/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next })
    });
    await fetchState();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.removeLead = async (id) => {
  try {
    await api(`/api/leads/${id}`, { method: 'DELETE' });
    await fetchState();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.resendTelegram = async (id) => {
  try {
    await api(`/api/leads/${id}/send-telegram`, { method: 'POST' });
    showToast('📨 Đã bắn thông tin khách về Telegram!');
    await fetchState();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

document.getElementById('btnClearLeads').addEventListener('click', async () => {
  if (!confirm('Bạn có chắc muốn xóa toàn bộ danh sách khách hàng hiện tại?')) return;
  await api('/api/leads/clear', { method: 'POST' });
  showToast('Đã xóa danh sách khách hàng');
  fetchState();
});

function renderLogs() {
  const box = document.getElementById('logsList');
  if (!appState.logs.length) {
    box.innerHTML = `<div class="muted-sm">Chưa có nhật ký hoạt động.</div>`;
    return;
  }
  box.innerHTML = appState.logs
    .slice(0, 40)
    .map(
      (l) => `
      <div class="log-item ${escapeHtml(l.level)}">
        <span class="log-time">${formatTime(l.time)}</span>
        <span>${escapeHtml(l.message)}</span>
      </div>
    `
    )
    .join('');
}

// Render Multi-Services
function renderServices() {
  const grid = document.getElementById('servicesGrid');
  grid.innerHTML = appState.services
    .map(
      (svc) => `
      <div class="service-card">
        <div class="service-card-top">
          <div class="service-title">
            <span class="color-dot" style="background:${escapeHtml(svc.color)}"></span>
            <span>${escapeHtml(svc.name)}</span>
          </div>
          <div style="display:flex; gap:6px; align-items:center;">
            ${
              (svc.platforms || ['facebook', 'threads']).includes('facebook')
                ? '<span class="platform-badge platform-facebook">📘 FB</span>'
                : ''
            }
            ${
              (svc.platforms || ['facebook', 'threads']).includes('threads')
                ? '<span class="platform-badge platform-threads">🧵 Threads</span>'
                : ''
            }
            <span class="pill ${svc.enabled ? 'pill-on' : 'pill-off'}">
              ${svc.enabled ? 'Đang bật' : 'Tạm tắt'}
            </span>
          </div>
        </div>

        ${
          (svc.platforms || ['facebook', 'threads']).includes('threads') && svc.serviceKeywords?.[0]
            ? `<div>
                <a href="https://www.threads.com/search?q=${encodeURIComponent(
                  svc.serviceKeywords[0]
                )}&filter=recent" target="_blank" rel="noopener" class="group-pill" style="background:rgba(244,244,245,0.1); border-color:#52525b; color:#f4f4f5;">
                  🧵 Mở tìm kiếm Bài Mới Nhất trên Threads ("${escapeHtml(svc.serviceKeywords[0])}") ↗
                </a>
              </div>`
            : ''
        }

        <div>
          <div class="muted-sm">🔑 Từ khóa dịch vụ (${svc.serviceKeywords.length}):</div>
          <div class="kw-tags">
            ${svc.serviceKeywords.map((k) => `<span class="kw-tag">${escapeHtml(k)}</span>`).join('')}
          </div>
        </div>

        <div>
          <div class="muted-sm">
            🎯 Nhóm Facebook mục tiêu (${(svc.targetGroups || []).length}):
            ${
              (svc.targetGroups || []).length
                ? `<b>${svc.onlyTargetGroups ? 'Chỉ quét riêng các nhóm này' : 'Ưu tiên nhóm + Mở rộng'}</b>`
                : '<i>Đang quét mọi nhóm công khai</i>'
            }
          </div>
          ${
            (svc.targetGroups || []).length
              ? `<div class="kw-tags">
                  ${svc.targetGroups
                    .map((g) => {
                      const slug = g.split('/groups/')[1] || g;
                      const newestUrl = `${g}?sorting_setting=CHRONOLOGICAL`;
                      return `<a href="${escapeHtml(
                        newestUrl
                      )}" target="_blank" rel="noopener" class="group-pill" title="Bấm để mở thẳng chế độ Bài Mới Nhất của nhóm này">🔥 ${escapeHtml(
                        slug
                      )} ↗</a>`;
                    })
                    .join('')}
                </div>`
              : ''
          }
        </div>

        <div class="muted-sm">
          🛒 Từ khóa nhu cầu: <b>${svc.intentKeywords.length} cụm từ</b> • 🛡️ Loại trừ Seller: <b>${
        svc.excludeKeywords.length
      } cụm từ</b>
          ${svc.customTelegramChatId ? `<br/>📨 Bắn riêng về Chat ID: <code>${escapeHtml(svc.customTelegramChatId)}</code>` : ''}
        </div>

        ${
          svc.previewDorks?.length
            ? `<div class="dork-preview" title="Truy vấn Google Dork tự động sinh ra">${escapeHtml(
                svc.previewDorks[0]
              )}</div>`
            : ''
        }

        <div class="lead-actions">
          <button class="btn btn-primary btn-sm" onclick="editService('${escapeHtml(svc.id)}', true)">🎯 Cài Nhóm FB</button>
          <button class="btn btn-secondary btn-sm" onclick="editService('${escapeHtml(svc.id)}', false)">✏️ Sửa từ khóa</button>
          <button class="btn btn-outline btn-sm" onclick="toggleService('${escapeHtml(svc.id)}')">
            ${svc.enabled ? '⏸️ Tạm tắt' : '▶️ Bật quét'}
          </button>
          <button class="btn btn-danger-ghost btn-sm" onclick="deleteService('${escapeHtml(svc.id)}')">🗑️ Xóa</button>
        </div>
      </div>
    `
    )
    .join('');
}

// Service Modal Logic
const modal = document.getElementById('serviceModal');

function openServiceModal(svc = null, focusGroups = false) {
  document.getElementById('modalTitle').textContent = svc
    ? `Chỉnh Sửa: ${svc.name}`
    : 'Thêm Nhóm Dịch Vụ Mới';
  document.getElementById('svcId').value = svc?.id || '';
  document.getElementById('svcName').value = svc?.name || '';
  document.getElementById('svcColor').value = svc?.color || '#6366f1';
  document.getElementById('svcEnabled').value = String(svc ? svc.enabled : true);
  const plats = svc?.platforms || ['facebook', 'threads'];
  document.getElementById('svcPlatFacebook').checked = plats.includes('facebook');
  document.getElementById('svcPlatThreads').checked = plats.includes('threads');
  document.getElementById('svcKeywords').value = (svc?.serviceKeywords || []).join('\n');
  document.getElementById('svcIntentKeywords').value = (
    svc?.intentKeywords || appState.defaults.intentKeywords
  ).join(', ');
  document.getElementById('svcExcludeKeywords').value = (
    svc?.excludeKeywords || appState.defaults.excludeKeywords
  ).join(', ');
  document.getElementById('svcTargetGroups').value = (svc?.targetGroups || []).join('\n');
  document.getElementById('svcOnlyTargetGroups').checked = Boolean(svc?.onlyTargetGroups);
  document.getElementById('groupDiscoverTopic').value = '';
  document.getElementById('discoveredGroupsBox').classList.add('hidden');
  document.getElementById('discoveredGroupsBox').innerHTML = '';
  document.getElementById('svcCustomChatId').value = svc?.customTelegramChatId || '';
  modal.classList.remove('hidden');
  if (focusGroups) {
    setTimeout(() => {
      const el = document.getElementById('groupDiscoverTopic');
      el.focus();
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  }
}

document.getElementById('btnNewService').addEventListener('click', () => openServiceModal(null));
document.getElementById('btnCloseModal').addEventListener('click', () => modal.classList.add('hidden'));
document.getElementById('btnCancelModal').addEventListener('click', () => modal.classList.add('hidden'));

document.getElementById('btnFillDefaultIntent').addEventListener('click', () => {
  document.getElementById('svcIntentKeywords').value = appState.defaults.intentKeywords.join(', ');
});
document.getElementById('btnFillDefaultExclude').addEventListener('click', () => {
  document.getElementById('svcExcludeKeywords').value = appState.defaults.excludeKeywords.join(', ');
});

// Automated Facebook Group Discovery inside Modal
let lastDiscoveredGroups = [];

function getCurrentTextareaGroups() {
  return document
    .getElementById('svcTargetGroups')
    .value.split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function addGroupToTextarea(url) {
  const current = getCurrentTextareaGroups();
  const lowerSet = new Set(current.map((u) => u.toLowerCase()));
  if (!lowerSet.has(url.toLowerCase())) {
    current.push(url);
    document.getElementById('svcTargetGroups').value = current.join('\n');
  }
  renderDiscoveredGroups();
}

window.pickDiscoveredGroup = (idx) => {
  const g = lastDiscoveredGroups[idx];
  if (g) addGroupToTextarea(g.url);
};

window.addAllDiscoveredGroups = () => {
  const current = getCurrentTextareaGroups();
  const lowerSet = new Set(current.map((u) => u.toLowerCase()));
  for (const g of lastDiscoveredGroups) {
    if (!lowerSet.has(g.url.toLowerCase())) {
      current.push(g.url);
      lowerSet.add(g.url.toLowerCase());
    }
  }
  document.getElementById('svcTargetGroups').value = current.join('\n');
  renderDiscoveredGroups();
  showToast(`✅ Đã thêm toàn bộ ${lastDiscoveredGroups.length} nhóm vào danh sách!`);
};

function renderDiscoveredGroups() {
  const box = document.getElementById('discoveredGroupsBox');
  if (!lastDiscoveredGroups.length) {
    box.classList.remove('hidden');
    box.innerHTML = `<div class="muted-sm">Không tìm thấy nhóm nào khớp từ khóa này. Bạn hãy thử gõ chủ đề rộng hơn (VD: "hỗ trợ facebook", "khởi nghiệp", "freelancer")!</div>`;
    return;
  }

  const currentLower = new Set(getCurrentTextareaGroups().map((u) => u.toLowerCase()));

  box.classList.remove('hidden');
  box.innerHTML = `
    <div class="disc-header">
      <span>🎯 Tìm thấy <b>${lastDiscoveredGroups.length} Hội nhóm Facebook</b> phù hợp:</span>
      <button type="button" class="btn btn-secondary btn-sm" onclick="addAllDiscoveredGroups()">➕ Thêm tất cả</button>
    </div>
    ${lastDiscoveredGroups
      .map((g, idx) => {
        const added = currentLower.has(g.url.toLowerCase());
        return `
          <div class="disc-item">
            <div class="disc-info">
              <div class="disc-title">
                ${escapeHtml(g.title)}
                ${g.hasActiveBuyerPost ? '<span class="disc-badge-hot">🔥 Có bài hỏi dịch vụ</span>' : ''}
              </div>
              <div class="disc-sub">
                ${g.memberHint ? `👥 ${escapeHtml(g.memberHint)} • ` : ''}
                <a href="${escapeHtml(g.url)}?sorting_setting=CHRONOLOGICAL" target="_blank" rel="noopener">↗ Mở xem thử nhóm (${escapeHtml(g.slug)})</a>
              </div>
              ${g.snippet ? `<div class="disc-sub">${escapeHtml(g.snippet)}</div>` : ''}
            </div>
            <button
              type="button"
              class="btn ${added ? 'btn-outline' : 'btn-primary'} btn-sm"
              onclick="pickDiscoveredGroup(${idx})"
              ${added ? 'disabled' : ''}
            >
              ${added ? '✓ Đã thêm' : '➕ Chọn'}
            </button>
          </div>
        `;
      })
      .join('')}
  `;
}

document.getElementById('btnDiscoverGroups').addEventListener('click', async () => {
  const btn = document.getElementById('btnDiscoverGroups');
  const topic = document.getElementById('groupDiscoverTopic').value.trim();
  const serviceName = document.getElementById('svcName').value.trim();
  const serviceKeywords = document.getElementById('svcKeywords').value.trim();

  btn.disabled = true;
  btn.textContent = '⏳ Đang lùng nhóm FB...';
  try {
    const res = await api('/api/groups/discover', {
      method: 'POST',
      body: JSON.stringify({ topic, serviceName, serviceKeywords })
    });
    lastDiscoveredGroups = res.groups || [];
    renderDiscoveredGroups();
    showToast(`🔍 Đã tìm thấy ${lastDiscoveredGroups.length} Hội nhóm Facebook!`);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '🔍 Tự Tìm Nhóm FB';
  }
});

window.editService = (id, focusGroups = false) => {
  const svc = appState.services.find((s) => s.id === id);
  if (svc) openServiceModal(svc, focusGroups);
};

window.toggleService = async (id) => {
  const svc = appState.services.find((s) => s.id === id);
  if (!svc) return;
  await api('/api/services', {
    method: 'POST',
    body: JSON.stringify({ ...svc, enabled: !svc.enabled })
  });
  fetchState();
};

window.deleteService = async (id) => {
  if (!confirm('Xóa nhóm dịch vụ này?')) return;
  await api(`/api/services/${id}`, { method: 'DELETE' });
  showToast('Đã xóa nhóm dịch vụ');
  fetchState();
};

document.getElementById('btnSaveService').addEventListener('click', async () => {
  const name = document.getElementById('svcName').value.trim();
  const serviceKeywords = document.getElementById('svcKeywords').value.trim();
  if (!name || !serviceKeywords) {
    return showToast('Vui lòng nhập Tên dịch vụ và ít nhất 1 Từ khóa dịch vụ!', 'error');
  }
  const platforms = [];
  if (document.getElementById('svcPlatFacebook').checked) platforms.push('facebook');
  if (document.getElementById('svcPlatThreads').checked) platforms.push('threads');
  if (!platforms.length) {
    return showToast('Vui lòng tích chọn ít nhất 1 nền tảng (Facebook hoặc Threads)!', 'error');
  }
  try {
    await api('/api/services', {
      method: 'POST',
      body: JSON.stringify({
        id: document.getElementById('svcId').value || undefined,
        name,
        color: document.getElementById('svcColor').value,
        enabled: document.getElementById('svcEnabled').value === 'true',
        platforms,
        serviceKeywords,
        intentKeywords: document.getElementById('svcIntentKeywords').value,
        excludeKeywords: document.getElementById('svcExcludeKeywords').value,
        targetGroups: document.getElementById('svcTargetGroups').value,
        onlyTargetGroups: document.getElementById('svcOnlyTargetGroups').checked,
        customTelegramChatId: document.getElementById('svcCustomChatId').value.trim()
      })
    });
    modal.classList.add('hidden');
    showToast('✅ Đã lưu nhóm dịch vụ!');
    fetchState();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

// Settings Form
function updateAiProviderUi() {
  const provider = document.getElementById('cfgAiProvider').value;
  document.getElementById('geminiKeyWrap').classList.toggle('hidden', provider === 'groq');
  document.getElementById('groqKeyWrap').classList.toggle('hidden', provider !== 'groq');
}
document.getElementById('cfgAiProvider').addEventListener('change', updateAiProviderUi);

function updateSearchProviderUi() {
  const provider = document.getElementById('cfgSearchProvider').value;
  document.getElementById('tavilyKeyWrap').classList.toggle('hidden', provider !== 'tavily');
  document.getElementById('serperKeyWrap').classList.toggle('hidden', provider !== 'serper');
  document.getElementById('serpApiKeyWrap').classList.toggle('hidden', provider !== 'serpapi');
  document.getElementById('googleCseWrap').classList.toggle('hidden', provider !== 'google_cse');
}
document.getElementById('cfgSearchProvider').addEventListener('change', updateSearchProviderUi);

function hydrateSettingsForm() {
  const s = appState.settings;
  document.getElementById('cfgTelegramToken').value = s.telegramBotToken || '';
  document.getElementById('cfgTelegramChatId').value = s.telegramChatId || '';
  document.getElementById('cfgUseAi').checked = Boolean(s.useAiFilter);
  document.getElementById('cfgAiProvider').value = s.aiProvider || 'gemini';
  document.getElementById('cfgGeminiKey').value = s.geminiApiKey || '';
  document.getElementById('cfgGroqKey').value = s.groqApiKey || '';
  document.getElementById('cfgGeminiModel').value =
    s.geminiModel && ['auto', 'gemma-3-27b-it', 'gemini-2.5-flash-lite'].includes(s.geminiModel)
      ? s.geminiModel
      : 'auto';
  updateAiProviderUi();
  document.getElementById('cfgMinConfidence').value = s.minConfidence ?? 65;
  document.getElementById('cfgRequireIntent').checked = Boolean(s.requireIntentKeyword);
  document.getElementById('cfgSearchProvider').value = s.searchProvider || 'tavily';
  document.getElementById('cfgTavilyKey').value = s.tavilyApiKey || '';
  document.getElementById('cfgSerperKey').value = s.serperApiKey || '';
  document.getElementById('cfgSerpApiKey').value = s.serpApiKey || '';
  document.getElementById('cfgGoogleKey').value = s.googleCseApiKey || '';
  document.getElementById('cfgGoogleCx').value = s.googleCseCx || '';
  document.getElementById('cfgTimeRange').value = s.searchTimeRange || 'qdr:d';
  document.getElementById('cfgAutoScan').checked = Boolean(s.autoScanEnabled);
  document.getElementById('cfgScanInterval').value = s.scanIntervalMinutes ?? 30;
  document.getElementById('cfgMaxResults').value = s.maxResultsPerService ?? 10;
  updateSearchProviderUi();
}

document.getElementById('btnSaveSettings').addEventListener('click', async () => {
  try {
    await api('/api/settings', {
      method: 'POST',
      body: JSON.stringify({
        telegramBotToken: document.getElementById('cfgTelegramToken').value.trim(),
        telegramChatId: document.getElementById('cfgTelegramChatId').value.trim(),
        useAiFilter: document.getElementById('cfgUseAi').checked,
        aiProvider: document.getElementById('cfgAiProvider').value,
        geminiApiKey: document.getElementById('cfgGeminiKey').value.trim(),
        groqApiKey: document.getElementById('cfgGroqKey').value.trim(),
        geminiModel: document.getElementById('cfgGeminiModel').value,
        minConfidence: Number(document.getElementById('cfgMinConfidence').value || 65),
        requireIntentKeyword: document.getElementById('cfgRequireIntent').checked,
        searchProvider: document.getElementById('cfgSearchProvider').value,
        tavilyApiKey: document.getElementById('cfgTavilyKey').value.trim(),
        serperApiKey: document.getElementById('cfgSerperKey').value.trim(),
        serpApiKey: document.getElementById('cfgSerpApiKey').value.trim(),
        googleCseApiKey: document.getElementById('cfgGoogleKey').value.trim(),
        googleCseCx: document.getElementById('cfgGoogleCx').value.trim(),
        searchTimeRange: document.getElementById('cfgTimeRange').value,
        autoScanEnabled: document.getElementById('cfgAutoScan').checked,
        scanIntervalMinutes: Number(document.getElementById('cfgScanInterval').value || 30),
        maxResultsPerService: Number(document.getElementById('cfgMaxResults').value || 10)
      })
    });
    showToast('💾 Đã lưu toàn bộ cấu hình!');
    fetchState(true);
  } catch (err) {
    showToast(err.message, 'error');
  }
});

// Auto-detect Telegram Chat ID
document.getElementById('btnDetectChatId').addEventListener('click', async () => {
  const botToken = document.getElementById('cfgTelegramToken').value.trim();
  const box = document.getElementById('detectedChatsBox');
  if (!botToken) {
    return showToast('Vui lòng dán Bot Token vào ô phía trên trước!', 'error');
  }
  try {
    const data = await api('/api/telegram/detect-chat', {
      method: 'POST',
      body: JSON.stringify({ botToken })
    });
    if (!data.chats.length) {
      box.classList.remove('hidden');
      box.innerHTML =
        'Chưa thấy cuộc trò chuyện nào. Hãy mở Telegram, bấm <b>Start</b> hoặc nhắn 1 tin bất kỳ vào Bot của bạn rồi bấm lại nút này nhé!';
      return;
    }
    document.getElementById('cfgTelegramChatId').value = data.chats[0].id;
    box.classList.remove('hidden');
    box.innerHTML =
      `<div>Chọn cuộc trò chuyện nhận thông báo:</div>` +
      data.chats
        .map(
          (c) =>
            `<button type="button" class="chat-pick-btn" onclick="document.getElementById('cfgTelegramChatId').value='${escapeHtml(
              c.id
            )}'">${escapeHtml(c.title)} (${escapeHtml(c.id)})</button>`
        )
        .join('');
    showToast(`🔍 Đã tìm thấy Chat ID: ${data.chats[0].id}`);
  } catch (err) {
    showToast(err.message, 'error');
  }
});

document.getElementById('btnTestTelegram').addEventListener('click', async () => {
  const botToken = document.getElementById('cfgTelegramToken').value.trim();
  const chatId = document.getElementById('cfgTelegramChatId').value.trim();
  if (!botToken || !chatId) {
    return showToast('Vui lòng nhập đủ Bot Token và Chat ID!', 'error');
  }
  try {
    await api('/api/telegram/test', {
      method: 'POST',
      body: JSON.stringify({ botToken, chatId })
    });
    showToast('✅ Đã gửi tin nhắn Test thành công! Hãy kiểm tra Telegram của bạn.');
  } catch (err) {
    showToast(err.message, 'error');
  }
});

document.getElementById('btnTestGemini').addEventListener('click', async () => {
  const aiProvider = document.getElementById('cfgAiProvider').value;
  const geminiApiKey = document.getElementById('cfgGeminiKey').value.trim();
  const groqApiKey = document.getElementById('cfgGroqKey').value.trim();
  const geminiModel = document.getElementById('cfgGeminiModel').value;
  if (aiProvider === 'groq' && !groqApiKey) {
    return showToast('Vui lòng nhập Groq API Key trước!', 'error');
  }
  if (aiProvider !== 'groq' && !geminiApiKey) {
    return showToast('Vui lòng nhập Gemini API Key trước!', 'error');
  }
  try {
    const res = await api('/api/gemini/test', {
      method: 'POST',
      body: JSON.stringify({ aiProvider, geminiApiKey, groqApiKey, geminiModel })
    });
    showToast(`🧠 Kết nối AI (${res.sample.modelUsed}) thành công! (Điểm mẫu: ${res.sample.confidence}%)`);
  } catch (err) {
    showToast(err.message, 'error');
  }
});

// Scan Triggers & Playground
document.getElementById('btnDemoScan').addEventListener('click', async () => {
  const btn = document.getElementById('btnDemoScan');
  btn.disabled = true;
  btn.textContent = '⏳ Đang lọc thử...';
  try {
    const res = await api('/api/scan', {
      method: 'POST',
      body: JSON.stringify({ demo: true })
    });
    showToast(
      `🎯 Quét Demo xong: Tìm thấy ${res.summary.qualified} khách thật, chặn ${res.summary.rejected} bài quảng cáo!`
    );
    await fetchState();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '🧪 Chạy Thử Demo';
  }
});

document.getElementById('btnScanThreads').addEventListener('click', async () => {
  const btn = document.getElementById('btnScanThreads');
  if (appState.isScanning) {
    return showToast('Hệ thống đang quét, hãy đợi xong hoặc bấm nút Dừng bên cạnh!', 'error');
  }
  btn.disabled = true;
  btn.textContent = '⏳ Đang quét Threads...';
  try {
    const res = await api('/api/scan', {
      method: 'POST',
      body: JSON.stringify({ demo: false, platform: 'threads' })
    });
    showToast(
      `🧵 Quét Threads xong: ${res.summary.qualified} khách mới / ${res.summary.scanned} bài kiểm tra!`
    );
    await fetchState();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '🧵 Quét Threads';
  }
});

document.getElementById('btnScanNow').addEventListener('click', async () => {
  const btn = document.getElementById('btnScanNow');
  if (appState.isScanning) {
    await api('/api/scan/stop', { method: 'POST' });
    showToast('⏹️ Đã dừng phiên quét cũ!');
    await fetchState();
    return;
  }
  btn.disabled = true;
  btn.textContent = '⏳ Đang quét FB + Threads...';
  try {
    const res = await api('/api/scan', {
      method: 'POST',
      body: JSON.stringify({ demo: false, platform: 'all' })
    });
    showToast(
      `✅ Quét hoàn tất: ${res.summary.qualified} khách mới / ${res.summary.scanned} bài kiểm tra!`
    );
    await fetchState();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '⚡ Quét Tất Cả';
  }
});

document.getElementById('btnRunTestPost').addEventListener('click', async () => {
  const content = document.getElementById('testPostContent').value.trim();
  const url = document.getElementById('testPostUrl').value.trim();
  const resultBox = document.getElementById('testPostResult');
  if (!content) {
    return showToast('Vui lòng nhập nội dung bài viết Facebook để thử nghiệm!', 'error');
  }

  const btn = document.getElementById('btnRunTestPost');
  btn.disabled = true;
  btn.textContent = '⏳ Đang phân tích...';
  try {
    const data = await api('/api/ingest', {
      method: 'POST',
      body: JSON.stringify({
        content,
        url,
        author: 'Khách Thử Nghiệm',
        source: 'manual_test',
        skipDedup: true
      })
    });
    const out = data.results[0];
    resultBox.classList.remove('hidden');
    if (out.status === 'qualified') {
      resultBox.innerHTML = `✅ <b>ĐẠT CHUẨN KHÁCH THẬT (${out.lead.confidence}%)</b><br/>Nhóm dịch vụ: <b>${escapeHtml(
        out.lead.serviceName
      )}</b><br/>Tóm tắt: ${escapeHtml(out.lead.intentSummary)}<br/>${
        out.telegramSent ? '📨 Đã bắn thông báo về Telegram!' : 'ℹ️ Chưa cấu hình Telegram nên chỉ lưu trên Web.'
      }`;
      showToast('🎯 Phát hiện khách hàng tiềm năng!');
    } else {
      resultBox.innerHTML = `🛡️ <b>ĐÃ CHẶN / LOẠI BỎ</b><br/>Lý do: ${escapeHtml(out.reason)}`;
    }
    await fetchState();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '⚡ Phân Tích & Bắn Thử Về Tele';
  }
});

// License Activation UI Handlers
document.getElementById('btnCloseLicenseModal').addEventListener('click', hideLicenseGate);
document.getElementById('btnBannerEnterKey').addEventListener('click', () => {
  showLicenseGate(appState.machineId);
});
document.getElementById('btnExportCsv').addEventListener('click', (e) => {
  if (
    !requireProVipOrOpenModal(
      '👑 Xuất danh sách khách Excel/CSV chỉ dành cho bản PRO VIP!',
      '👑 Exporting leads to CSV requires PRO VIP!'
    )
  ) {
    e.preventDefault();
    return;
  }
  if (window.FBLH_STANDALONE_MODE) {
    e.preventDefault();
    const headers = ['ThoiGian', 'NenTang', 'DichVu', 'DoTinCay', 'NhuCau', 'LienHe', 'KhachDang', 'Link', 'NoiDung'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
    const rows = (appState.leads || []).map((l) =>
      [l.createdAt, l.platform || 'facebook', l.serviceName, `${l.confidence}%`, l.intentSummary, l.contacts, l.author, l.url, l.content].map(esc).join(',')
    );
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'danh-sach-khach-pro-vip.csv';
    a.click();
  }
});

document.getElementById('btnCopyMachineId').addEventListener('click', () => {
  const val = document.getElementById('licMachineIdInput').value;
  navigator.clipboard.writeText(val);
  showToast(
    window.currentLang === 'en'
      ? `📋 Copied Machine ID: ${val}`
      : `📋 Đã copy Mã Máy: ${val}`
  );
});

document.getElementById('btnActivateLicense').addEventListener('click', async () => {
  const key = document.getElementById('licKeyInput').value.trim();
  const errBox = document.getElementById('licErrorMsg');
  errBox.classList.add('hidden');
  if (!key) {
    errBox.textContent =
      window.currentLang === 'en'
        ? 'Please paste your License Key!'
        : 'Vui lòng dán mã License Key!';
    errBox.classList.remove('hidden');
    return;
  }

  const btn = document.getElementById('btnActivateLicense');
  btn.disabled = true;
  try {
    const res = await fetch('/api/license/activate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseKey: key })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      errBox.textContent = data.error || 'Invalid License Key';
      errBox.classList.remove('hidden');
      return;
    }
    hideLicenseGate();
    showToast(
      window.currentLang === 'en'
        ? '🎉 License activated successfully!'
        : '🎉 Kích hoạt bản quyền thành công!'
    );
    await fetchState(true);
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.remove('hidden');
  } finally {
    btn.disabled = false;
  }
});

async function bootstrapApp() {
  if (typeof window.applyLanguage === 'function') {
    window.applyLanguage(window.currentLang || 'vi');
  }
  try {
    // Load Dashboard state immediately (works in Free Mode too; Pro features trigger modal when clicked!)
    await fetchState(true);
    if (appState.machineId) {
      document.getElementById('licMachineIdInput').value = appState.machineId;
    }
  } catch (err) {
    console.error('Bootstrap error:', err);
  }
}

// Initial load & auto-refresh every 10s
bootstrapApp();
setInterval(async () => {
  await fetchState(false);
}, 10000);
