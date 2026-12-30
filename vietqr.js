// Vietcombank VietQR Direct Payment Modal — FB & Threads Lead Hunter PRO VIP
(function () {
  const BANK_ID = 'VCB';
  const BANK_NAME = 'Vietcombank (VCB)';
  const ACC_NO = '1028768626';
  const ACC_NAME = 'NGUYEN TAN THIEN';
  const ZALO_PHONE = '0348808250';

  const PACKS = {
    vip: {
      id: 'vip',
      fullTitle: '👑 Bản Quyền PRO VIP Vĩnh Viễn (FB + Threads + AI + Extension)',
      amount: 299000,
      amountText: '299.000đ',
      memoPrefix: 'LEADHUNTER VIP'
    },
    year: {
      id: 'year',
      fullTitle: '📅 Gói PRO VIP 1 Năm (365 Ngày Full Tính Năng)',
      amount: 199000,
      amountText: '199.000đ',
      memoPrefix: 'LEADHUNTER 1NAM'
    },
    month: {
      id: 'month',
      fullTitle: '⚡ Gói Thuê PRO VIP 1 Tháng (30 Ngày Trải Nghiệm)',
      amount: 99000,
      amountText: '99.000đ',
      memoPrefix: 'LEADHUNTER 1THANG'
    }
  };

  function getCurrentMachineId() {
    const inp = document.getElementById('licMachineIdInput');
    return (inp && inp.value && inp.value !== 'LH-...') ? inp.value : (window.appMachineId || 'LH-DEVICE');
  }

  function injectStyles() {
    if (document.getElementById('vqr-styles')) return;
    const style = document.createElement('style');
    style.id = 'vqr-styles';
    style.textContent = `
      .vqr-backdrop {
        position: fixed; inset: 0; z-index: 10050;
        background: rgba(4, 7, 14, 0.85); backdrop-filter: blur(8px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      .vqr-backdrop.vqr-hidden { display: none !important; }
      .vqr-dialog {
        width: 100%; max-width: 720px; max-height: 92vh; overflow-y: auto;
        background: #0f172a; border: 1px solid rgba(16, 185, 129, 0.45);
        border-radius: 20px; padding: 24px; color: #f8fafc;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
      }
      .vqr-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
      .vqr-head h3 { margin: 0; font-size: 1.18rem; color: #fff; }
      .vqr-sub { margin: 4px 0 0; font-size: 0.83rem; color: #94a3b8; }
      .vqr-close {
        background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16);
        color: #e2e8f0; width: 34px; height: 34px; border-radius: 10px; cursor: pointer; font-weight: 700;
      }
      .vqr-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
      .vqr-tab {
        flex: 1; min-width: 140px; padding: 9px 10px; border-radius: 10px;
        background: rgba(30, 41, 59, 0.8); border: 1px solid rgba(148, 163, 184, 0.25);
        color: #cbd5e1; font-weight: 700; font-size: 0.8rem; cursor: pointer; text-align: center;
      }
      .vqr-tab.active { background: rgba(16, 185, 129, 0.22); border-color: #10b981; color: #6ee7b7; }
      .vqr-grid { display: grid; grid-template-columns: 260px 1fr; gap: 20px; align-items: start; }
      .vqr-qr-box { background: #fff; border-radius: 16px; padding: 12px; text-align: center; }
      .vqr-qr-box img { width: 100%; height: auto; display: block; border-radius: 8px; }
      .vqr-qr-note { margin-top: 8px; font-size: 0.75rem; color: #0f172a; font-weight: 700; }
      .vqr-info-card {
        background: rgba(15, 23, 42, 0.92); border: 1px solid rgba(148, 163, 184, 0.22);
        border-radius: 14px; padding: 14px;
      }
      .vqr-pack-title { font-size: 0.94rem; font-weight: 800; color: #fde68a; margin-bottom: 10px; }
      .vqr-row {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 7px 0; border-bottom: 1px solid rgba(148, 163, 184, 0.14); font-size: 0.85rem;
      }
      .vqr-row:last-child { border-bottom: none; }
      .vqr-lbl { color: #94a3b8; }
      .vqr-val { color: #f8fafc; font-weight: 700; font-family: Consolas, monospace; }
      .vqr-val-amt { color: #34d399; font-weight: 900; font-size: 1.08rem; }
      .vqr-copy {
        background: rgba(16, 185, 129, 0.16); border: 1px solid rgba(16, 185, 129, 0.4);
        color: #6ee7b7; border-radius: 7px; padding: 3px 9px; font-size: 0.74rem; font-weight: 700; cursor: pointer; margin-left: 6px;
      }
      .vqr-guide {
        margin-top: 12px; padding: 11px 13px; border-radius: 12px;
        background: rgba(14, 165, 233, 0.14); border: 1px solid rgba(56, 189, 248, 0.35);
        font-size: 0.81rem; color: #e0f2fe; line-height: 1.5;
      }
      .vqr-zalo-btn {
        display: flex; align-items: center; justify-content: center; gap: 8px;
        width: 100%; margin-top: 12px; padding: 12px 16px; border-radius: 12px;
        background: linear-gradient(135deg, #0068ff, #0284c7); color: #fff !important;
        text-decoration: none !important; font-weight: 800; font-size: 0.9rem;
      }
      @media (max-width: 640px) { .vqr-grid { grid-template-columns: 1fr; } .vqr-qr-box { max-width: 250px; margin: 0 auto; } }
    `;
    document.head.appendChild(style);
  }

  let backdrop = null;
  let currentPackId = 'vip';

  function renderPack(packId) {
    const pack = PACKS[packId] || PACKS.vip;
    currentPackId = pack.id;
    const devId = getCurrentMachineId();
    const memo = `${pack.memoPrefix} ${devId.replace(/[^A-Z0-9]/gi, '')}`;
    const qrUrl =
      `https://img.vietqr.io/image/${BANK_ID}-${ACC_NO}-compact2.png` +
      `?amount=${pack.amount}&addInfo=${encodeURIComponent(memo)}&accountName=${encodeURIComponent(ACC_NAME)}`;

    backdrop.querySelectorAll('.vqr-tab').forEach((b) => b.classList.toggle('active', b.dataset.pack === pack.id));
    backdrop.querySelector('#vqrImage').src = qrUrl;
    backdrop.querySelector('#vqrPackTitle').textContent = pack.fullTitle;
    backdrop.querySelector('#vqrAmount').textContent = pack.amountText;
    backdrop.querySelector('#vqrMemo').textContent = memo;
    backdrop.querySelector('#vqrCopyMemo').dataset.copy = memo;
    backdrop.querySelector('#vqrDeviceId').textContent = devId;
    backdrop.querySelector('#vqrCopyDevice').dataset.copy = devId;
  }

  function ensureModal() {
    if (backdrop) return;
    injectStyles();
    backdrop = document.createElement('div');
    backdrop.id = 'vietqrModal';
    backdrop.className = 'vqr-backdrop vqr-hidden';
    backdrop.innerHTML = `
      <div class="vqr-dialog">
        <div class="vqr-head">
          <div>
            <h3>🇻🇳 Mở Khóa PRO VIP Nhanh Qua VietQR (Vietcombank)</h3>
            <p class="vqr-sub">Quét bằng App Ngân hàng / MoMo — Tự điền sẵn số tiền & Mã Máy của bạn</p>
          </div>
          <button type="button" class="vqr-close" id="vqrCloseBtn">✕</button>
        </div>
        <div class="vqr-tabs">
          <button type="button" class="vqr-tab active" data-pack="vip">👑 Vĩnh Viễn VIP<br/>299.000đ</button>
          <button type="button" class="vqr-tab" data-pack="year">📅 Gói 1 Năm<br/>199.000đ</button>
          <button type="button" class="vqr-tab" data-pack="month">⚡ Thuê 1 Tháng<br/>99.000đ</button>
        </div>
        <div class="vqr-grid">
          <div class="vqr-qr-box">
            <img id="vqrImage" src="" alt="Mã VietQR Vietcombank" />
            <div class="vqr-qr-note">Vietcombank • ${ACC_NO}<br/>${ACC_NAME}</div>
          </div>
          <div>
            <div class="vqr-info-card">
              <div class="vqr-pack-title" id="vqrPackTitle"></div>
              <div class="vqr-row"><span class="vqr-lbl">Ngân hàng</span><span class="vqr-val">${BANK_NAME}</span></div>
              <div class="vqr-row"><span class="vqr-lbl">Số tài khoản</span><span><span class="vqr-val">${ACC_NO}</span><button type="button" class="vqr-copy" data-copy="${ACC_NO}">Copy</button></span></div>
              <div class="vqr-row"><span class="vqr-lbl">Chủ tài khoản</span><span class="vqr-val">${ACC_NAME}</span></div>
              <div class="vqr-row"><span class="vqr-lbl">Số tiền</span><span class="vqr-val-amt" id="vqrAmount"></span></div>
              <div class="vqr-row"><span class="vqr-lbl">Nội dung CK</span><span><span class="vqr-val" id="vqrMemo"></span><button type="button" class="vqr-copy" id="vqrCopyMemo" data-copy="">Copy</button></span></div>
              <div class="vqr-row"><span class="vqr-lbl">Mã Máy (Machine ID)</span><span><span class="vqr-val" id="vqrDeviceId"></span><button type="button" class="vqr-copy" id="vqrCopyDevice" data-copy="">Copy</button></span></div>
            </div>
            <div class="vqr-guide">
              ⚡ Sau khi quét QR thanh toán, gửi <b>Ảnh chuyển khoản + Mã Máy</b> qua Zalo <b>${ZALO_PHONE}</b> để nhận <b>Key PRO VIP</b> mở khóa toàn bộ tính năng trong 30 giây!
            </div>
            <a class="vqr-zalo-btn" href="https://zalo.me/${ZALO_PHONE}" target="_blank" rel="noopener">
              💬 Nhắn Zalo (${ZALO_PHONE}) Nhận Key PRO VIP Ngay
            </a>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    backdrop.querySelector('#vqrCloseBtn').addEventListener('click', () => backdrop.classList.add('vqr-hidden'));
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.add('vqr-hidden');
    });
    backdrop.querySelectorAll('.vqr-tab').forEach((b) =>
      b.addEventListener('click', () => renderPack(b.dataset.pack))
    );
    backdrop.querySelectorAll('.vqr-copy').forEach((b) =>
      b.addEventListener('click', () => {
        navigator.clipboard.writeText(b.dataset.copy || '');
        const old = b.textContent;
        b.textContent = '✓ Đã copy';
        setTimeout(() => (b.textContent = old), 1400);
      })
    );
  }

  window.openLeadHunterVietQR = function (packId) {
    ensureModal();
    renderPack(packId || currentPackId || 'vip');
    backdrop.classList.remove('vqr-hidden');
  };
})();
