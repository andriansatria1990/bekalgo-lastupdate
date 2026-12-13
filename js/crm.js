/**
 * Bekal Go - Tenant CRM & Loyalty Automation Engine
 * Rules:
 *   1. Tenant GMV > Rp30.000.000 -> Push Notification: capai total GMV Rp50.000.000/bulan untuk potongan komisi platform jadi 2%.
 *   2. Tenant GMV >= Rp50.000.000/bulan -> Komisi platform aktif otomatis turun dari 3% menjadi 2%.
 *   3. Tenant yang belum bertransaksi sama sekali (0 transaksi) -> Voucher Cashback Rp5.000 pada transaksi pertama.
 */

class BekalCrmEngine {
  constructor() {
    this.THRESHOLD_PUSH_30M = 30000000;
    this.THRESHOLD_TIER_50M = 50000000;
    this.FIRST_TX_CASHBACK = 5000;
    this.shownWelcomePushFor = {};
  }

  formatRupiah(num) {
    return 'Rp' + Math.round(num || 0).toLocaleString('id-ID');
  }

  escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  evaluateTenantStatus(tenant, state) {
    const monthlyGmv = tenant.monthlyGmv || 0;
    const monthlyTxCount = tenant.monthlyTxCount || 0;
    const commissionPercent = window.bekalStore.getTenantCommissionPercent(tenant, state);

    const isZeroTx = monthlyTxCount === 0;
    const isTier50M = monthlyGmv >= this.THRESHOLD_TIER_50M;
    const isOver30M = monthlyGmv > this.THRESHOLD_PUSH_30M && !isTier50M;

    const remainingTo50M = Math.max(0, this.THRESHOLD_TIER_50M - monthlyGmv);
    const remainingTo30M = Math.max(0, (this.THRESHOLD_PUSH_30M + 1) - monthlyGmv);
    const progressPercent = Math.min(100, Math.round((monthlyGmv / this.THRESHOLD_TIER_50M) * 100));

    let tierLabel = 'Mitra Reguler (Komisi 3%)';
    let tierBadgeClass = 'crm-badge-regular';
    let rewardSummary = `Tambah ${this.formatRupiah(remainingTo30M)} untuk buka tantangan komisi 2%`;

    if (isZeroTx) {
      tierLabel = 'Belum Bertransaksi (Voucher Rp5.000)';
      tierBadgeClass = 'crm-badge-new';
      rewardSummary = 'Voucher Cashback Rp5.000 (BEKALFIRST5K) siap cair di transaksi pertama!';
    } else if (isTier50M) {
      tierLabel = 'VIP 50 Juta+ (Komisi Aktif 2%)';
      tierBadgeClass = 'crm-badge-vip';
      rewardSummary = 'Potongan komisi platform menjadi 2% sudah aktif untuk bulan ini!';
    } else if (isOver30M) {
      tierLabel = 'Push Notif Aktif (>30 Juta)';
      tierBadgeClass = 'crm-badge-challenge';
      rewardSummary = `Kurang ${this.formatRupiah(remainingTo50M)} menuju Rp50 Juta agar komisi turun jadi 2%!`;
    }

    const notifications = (state.crmNotifications || []).filter(n => n.tenantId === tenant.id);
    const unreadCount = notifications.filter(n => !n.read).length;

    return {
      monthlyGmv,
      monthlyTxCount,
      commissionPercent,
      isZeroTx,
      isOver30M,
      isTier50M,
      remainingTo30M,
      remainingTo50M,
      progressPercent,
      tierLabel,
      tierBadgeClass,
      rewardSummary,
      firstTxVoucherClaimed: !!tenant.firstTxVoucherClaimed,
      notifications,
      unreadCount
    };
  }

  // Show live push notification banner on Merchant login if eligible
  maybeTriggerLoginPush(state, tenant) {
    if (!tenant || this.shownWelcomePushFor[tenant.id]) return;
    const status = this.evaluateTenantStatus(tenant, state);
    this.shownWelcomePushFor[tenant.id] = true;

    if (status.isOver30M) {
      this.showPushPopup(
        '📣 Push Notif CRM: Target Komisi 2%!',
        `GMV ${tenant.name} sudah ${this.formatRupiah(status.monthlyGmv)} (> Rp30 Juta). Capai total GMV Rp50.000.000 bulan ini agar komisi platform turun dari 3% menjadi 2%!`,
        'challenge'
      );
    } else if (status.isZeroTx) {
      this.showPushPopup(
        '🎁 Voucher Cashback Rp5.000 Tersedia!',
        `${tenant.name} belum memiliki transaksi bulan ini. Dapatkan Voucher Cashback Rp5.000 (BEKALFIRST5K) otomatis pada transaksi pertama Anda!`,
        'voucher'
      );
    } else if (status.isTier50M) {
      this.showPushPopup(
        '🏆 Komisi Platform 2% Aktif!',
        `Selamat! GMV ${tenant.name} telah menembus ${this.formatRupiah(status.monthlyGmv)}. Komisi platform Anda bulan ini hanya 2%.`,
        'vip'
      );
    }
  }

  showPushPopup(title, body, variant = 'challenge') {
    let stack = document.getElementById('crm-push-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'crm-push-stack';
      stack.className = 'crm-push-stack';
      document.body.appendChild(stack);
    }

    const card = document.createElement('div');
    card.className = `crm-push-popup ${variant}`;
    card.setAttribute('role', 'status');
    card.innerHTML = `
      <div class="crm-push-popup-top">
        <span class="crm-push-app">🔔 PUSH NOTIF CRM &bull; BEKAL GO</span>
        <button type="button" class="crm-push-close" aria-label="Tutup">&times;</button>
      </div>
      <div class="crm-push-title">${this.escapeHtml(title)}</div>
      <div class="crm-push-body">${this.escapeHtml(body)}</div>
    `;

    card.querySelector('.crm-push-close').addEventListener('click', () => card.remove());
    stack.appendChild(card);

    if (window.soundFx) window.soundFx.playBeep();

    setTimeout(() => {
      if (card.parentNode) {
        card.style.opacity = '0';
        card.style.transform = 'translateX(20px)';
        card.style.transition = 'all 0.25s ease';
        setTimeout(() => card.remove(), 250);
      }
    }, 8000);
  }

  // =========================================================
  // RENDER: MERCHANT CRM CARD
  // =========================================================
  renderMerchantCrmCard(state, currentTenant) {
    const crm = this.evaluateTenantStatus(currentTenant, state);

    let promoBoxHtml = '';
    if (crm.isZeroTx) {
      promoBoxHtml = `
        <div class="crm-highlight-box voucher">
          <div>
            <div class="crm-highlight-title">🎁 Voucher Cashback Transaksi Pertama: Rp5.000</div>
            <p>
              Gerai Anda belum bertransaksi bulan ini (0 transaksi). Lakukan transaksi pertama untuk mencairkan otomatis
              <strong>Voucher Cashback Rp5.000</strong> (Kode: <code>BEKALFIRST5K</code>) ke saldo pencairan!
            </p>
          </div>
          <button type="button" class="btn btn-sm btn-secondary" onclick="window.bekalCrm.simulateFirstTransaction('${currentTenant.id}')">
            ⚡ Simulasi Transaksi Pertama (+Rp5.000)
          </button>
        </div>
      `;
    } else if (crm.isOver30M) {
      promoBoxHtml = `
        <div class="crm-highlight-box challenge">
          <div>
            <div class="crm-highlight-title">📣 Push Notif Aktif: Kejar GMV Rp50.000.000 &rarr; Komisi Turun Jadi 2%!</div>
            <p>
              GMV bulan ini telah melewati Rp30.000.000 (saat ini <strong>${this.formatRupiah(crm.monthlyGmv)}</strong>).
              Tambah <strong>${this.formatRupiah(crm.remainingTo50M)}</strong> lagi dalam sebulan ini untuk mendapatkan potongan komisi platform menjadi <strong>2%</strong>!
            </p>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-outline" onclick="window.bekalCrm.previewTenantPush('${currentTenant.id}')">
              🔔 Tampilkan Push Notif
            </button>
            <button type="button" class="btn btn-sm btn-primary" onclick="window.bekalCrm.simulateAddGmv('${currentTenant.id}', 16000000)">
              ⚡ Simulasi Capai Rp50 Juta
            </button>
          </div>
        </div>
      `;
    } else if (crm.isTier50M) {
      promoBoxHtml = `
        <div class="crm-highlight-box vip">
          <div>
            <div class="crm-highlight-title">🏆 Tier VIP Tercapai! Komisi Platform Otomatis 2%</div>
            <p>
              Total GMV bulan ini mencapai <strong>${this.formatRupiah(crm.monthlyGmv)}</strong> (&ge; Rp50.000.000).
              Semua perhitungan omzet bersih dan laporan pencairan Anda bulan ini menggunakan komisi hemat <strong>2%</strong> (hemat 1% dari tarif normal 3%).
            </p>
          </div>
          <span class="tag tag-success" style="font-size:0.85rem; padding:8px 12px;">✓ Komisi 2% Aktif</span>
        </div>
      `;
    } else {
      promoBoxHtml = `
        <div class="crm-highlight-box regular">
          <div>
            <div class="crm-highlight-title">🚀 Menuju Push Notif Tantangan Komisi 2%</div>
            <p>
              GMV bulan ini: <strong>${this.formatRupiah(crm.monthlyGmv)}</strong>.
              Butuh <strong>${this.formatRupiah(crm.remainingTo30M)}</strong> lagi untuk menembus batas Rp30.000.000 &amp; membuka program potongan komisi 2% (di Rp50.000.000).
            </p>
          </div>
          <button type="button" class="btn btn-sm btn-outline" onclick="window.bekalCrm.simulateAddGmv('${currentTenant.id}', 9000000)">
            ⚡ Simulasi Tambah GMV (+Rp9 Juta)
          </button>
        </div>
      `;
    }

    return `
      <section class="crm-card" aria-label="CRM Mitra Tenant">
        <div class="crm-card-header">
          <div>
            <div class="crm-eyebrow">🤝 CRM MITRA TENANT &amp; LOYALTY REWARD</div>
            <h3>Status Insentif &amp; Target Komisi Gerai</h3>
          </div>
          <div class="crm-header-badges">
            <span class="crm-tier-badge ${crm.tierBadgeClass}">${crm.tierLabel}</span>
            <span class="crm-commission-pill ${crm.commissionPercent === 2 ? 'discount' : ''}">
              Komisi Aktif: <strong>${crm.commissionPercent}%</strong>
            </span>
          </div>
        </div>

        <!-- Monthly GMV Progress Toward 30M Push & 50M 2% Commission -->
        <div class="crm-progress-panel">
          <div class="crm-progress-top">
            <div>
              <span style="font-size:0.78rem; color:var(--text-muted); font-weight:600;">AKUMULASI GMV BULAN INI (${crm.monthlyTxCount} transaksi):</span>
              <div class="crm-gmv-figure">${this.formatRupiah(crm.monthlyGmv)} <span class="crm-gmv-target">/ Target Rp50.000.000</span></div>
            </div>
            <div class="crm-pct-label">${crm.progressPercent}%</div>
          </div>

          <div class="crm-progress-track">
            <div class="crm-progress-fill" style="width:${crm.progressPercent}%"></div>
            <div class="crm-milestone-marker" style="left:60%;" title="Batas Push Notif: Rp30.000.000">
              <span>Rp30Jt (Push Notif)</span>
            </div>
            <div class="crm-milestone-marker end" style="left:100%;" title="Target Komisi 2%: Rp50.000.000">
              <span>Rp50Jt (Komisi 2%)</span>
            </div>
          </div>
        </div>

        ${promoBoxHtml}

        <!-- Push Notification Inbox -->
        <div class="crm-inbox">
          <div class="crm-inbox-head">
            <h4>🔔 Riwayat Push Notifikasi &amp; Voucher CRM (${crm.notifications.length})</h4>
            ${crm.unreadCount > 0 ? `<span class="tag tag-warning">${crm.unreadCount} Belum Dibaca</span>` : '<span class="tag tag-success">Semua Terbaca</span>'}
          </div>
          ${crm.notifications.length === 0 ? `
            <div class="crm-inbox-empty">Belum ada notifikasi CRM untuk gerai ini.</div>
          ` : `
            <div class="crm-notif-list">
              ${crm.notifications.map(n => `
                <div class="crm-notif-item ${n.read ? 'read' : 'unread'}">
                  <div class="crm-notif-main">
                    <div class="crm-notif-title">
                      ${!n.read ? '<span class="crm-unread-dot"></span>' : ''}
                      <strong>${this.escapeHtml(n.title)}</strong>
                      <span class="crm-notif-time">${this.escapeHtml(n.time)}</span>
                    </div>
                    <p>${this.escapeHtml(n.message)}</p>
                  </div>
                  ${!n.read ? `
                    <button type="button" class="btn btn-sm btn-outline" onclick="window.bekalCrm.markRead('${n.id}')">
                      Tandai Dibaca
                    </button>
                  ` : ''}
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </section>
    `;
  }

  // =========================================================
  // RENDER: PLATFORM ADMIN CRM SECTION
  // =========================================================
  renderAdminCrmSection(state) {
    const evaluated = state.tenants.map(t => ({
      tenant: t,
      crm: this.evaluateTenantStatus(t, state)
    }));

    const zeroTxCount = evaluated.filter(e => e.crm.isZeroTx).length;
    const challenge30MCount = evaluated.filter(e => e.crm.isOver30M).length;
    const vip50MCount = evaluated.filter(e => e.crm.isTier50M).length;

    return `
      <section class="crm-card admin-crm" aria-label="CRM Tenant Platform Admin">
        <div class="crm-card-header">
          <div>
            <div class="crm-eyebrow admin">📣 TENANT CRM &amp; OTOMASI KOMISI / VOUCHER</div>
            <h3>Manajemen CRM Mitra Tenant (Rule 30 Juta, 50 Juta &amp; 0 Transaksi)</h3>
            <p style="font-size:0.84rem; color:var(--text-muted); margin-top:3px;">
              Otomasi push notif potongan komisi 2% untuk tenant ber-GMV tinggi dan voucher cashback Rp5.000 bagi tenant yang belum bertransaksi.
            </p>
          </div>
          <button type="button" class="btn btn-sm btn-primary" onclick="window.bekalCrm.broadcastEligiblePush()">
            📣 Kirim Push Notif ke Semua Tenant Eligible
          </button>
        </div>

        <!-- CRM Segment Summary Strip -->
        <div class="crm-segments-grid">
          <div class="crm-seg-card seg-voucher">
            <div class="crm-seg-label">🎁 Tenant Belum Bertransaksi (0 Tx)</div>
            <div class="crm-seg-val">${zeroTxCount} <small>Mitra</small></div>
            <div class="crm-seg-desc">Berhak Voucher Cashback Rp5.000 pada transaksi pertama</div>
          </div>

          <div class="crm-seg-card seg-challenge">
            <div class="crm-seg-label">📣 GMV &gt; Rp30.000.000 (&lt; 50 Juta)</div>
            <div class="crm-seg-val">${challenge30MCount} <small>Mitra</small></div>
            <div class="crm-seg-desc">Mendapat Push Notif tantangan komisi 2% di GMV Rp50 Juta</div>
          </div>

          <div class="crm-seg-card seg-vip">
            <div class="crm-seg-label">🏆 GMV &ge; Rp50.000.000 / Bulan</div>
            <div class="crm-seg-val">${vip50MCount} <small>Mitra</small></div>
            <div class="crm-seg-desc">Potongan komisi platform otomatis turun menjadi 2%</div>
          </div>
        </div>

        <!-- Tenant CRM Table -->
        <div class="sales-table-wrap" style="margin-top:16px;">
          <table class="sales-summary-table">
            <thead>
              <tr>
                <th>Mitra Tenant</th>
                <th>GMV Bulan Ini</th>
                <th>Transaksi</th>
                <th>Komisi Aktif</th>
                <th>Status CRM &amp; Insentif</th>
                <th>Aksi &amp; Simulasi CRM</th>
              </tr>
            </thead>
            <tbody>
              ${evaluated.map(({ tenant, crm }) => `
                <tr>
                  <td>
                    <strong>${this.escapeHtml(tenant.name)}</strong>
                    <div style="font-size:0.75rem; color:var(--text-muted);">${this.escapeHtml(tenant.owner)} &bull; ${tenant.routeId}</div>
                  </td>
                  <td>
                    <strong>${this.formatRupiah(crm.monthlyGmv)}</strong>
                    <div class="crm-mini-bar">
                      <div class="crm-mini-fill" style="width:${crm.progressPercent}%"></div>
                    </div>
                  </td>
                  <td>${crm.monthlyTxCount} tx</td>
                  <td>
                    <span class="tag ${crm.commissionPercent === 2 ? 'tag-success' : 'tag-info'}">
                      ${crm.commissionPercent}%
                    </span>
                  </td>
                  <td>
                    <span class="crm-tier-badge ${crm.tierBadgeClass}">${crm.tierLabel}</span>
                    <div style="font-size:0.74rem; color:var(--text-muted); margin-top:4px;">${this.escapeHtml(crm.rewardSummary)}</div>
                  </td>
                  <td>
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                      ${crm.isZeroTx ? `
                        <button type="button" class="btn btn-sm btn-secondary" onclick="window.bekalCrm.sendAdminVoucherPush('${tenant.id}')">
                          🎁 Push Voucher 5rb
                        </button>
                        <button type="button" class="btn btn-sm btn-outline" onclick="window.bekalCrm.simulateFirstTransaction('${tenant.id}')">
                          ⚡ Uji Tx ke-1
                        </button>
                      ` : crm.isOver30M ? `
                        <button type="button" class="btn btn-sm btn-primary" onclick="window.bekalCrm.sendAdminChallengePush('${tenant.id}')">
                          🔔 Push Notif 2%
                        </button>
                        <button type="button" class="btn btn-sm btn-outline" onclick="window.bekalCrm.simulateAddGmv('${tenant.id}', 16000000)">
                          ⚡ +16Jt (Ke 50Jt)
                        </button>
                      ` : crm.isTier50M ? `
                        <button type="button" class="btn btn-sm btn-outline" onclick="window.bekalCrm.previewTenantPush('${tenant.id}')">
                          🔔 Cek Notif VIP
                        </button>
                      ` : `
                        <button type="button" class="btn btn-sm btn-outline" onclick="window.bekalCrm.simulateAddGmv('${tenant.id}', 9000000)">
                          ⚡ +9Jt (&gt;30Jt)
                        </button>
                      `}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  // =========================================================
  // INTERACTIVE CRM ACTIONS
  // =========================================================
  previewTenantPush(tenantId) {
    const state = window.bekalStore.getState();
    const tenant = state.tenants.find(t => t.id === tenantId);
    if (!tenant) return;
    const status = this.evaluateTenantStatus(tenant, state);

    if (status.isOver30M) {
      this.showPushPopup(
        `📣 Push Notif untuk ${tenant.name}`,
        `GMV bulan ini ${this.formatRupiah(status.monthlyGmv)} (> Rp30 Juta). Capai total GMV Rp50.000.000 dalam sebulan agar potongan komisi platform menjadi 2%!`,
        'challenge'
      );
    } else if (status.isTier50M) {
      this.showPushPopup(
        `🏆 Status VIP ${tenant.name}`,
        `GMV ${this.formatRupiah(status.monthlyGmv)} (>= Rp50 Juta). Potongan komisi platform 2% sedang aktif!`,
        'vip'
      );
    } else if (status.isZeroTx) {
      this.showPushPopup(
        `🎁 Voucher Rp5.000 untuk ${tenant.name}`,
        `Belum ada transaksi bulan ini. Dapatkan voucher cashback Rp5.000 (BEKALFIRST5K) pada transaksi pertama!`,
        'voucher'
      );
    }
  }

  sendAdminChallengePush(tenantId) {
    const state = window.bekalStore.getState();
    const tenant = state.tenants.find(t => t.id === tenantId);
    if (!tenant) return;

    const msg = `Selamat! GMV ${tenant.name} sudah ${this.formatRupiah(tenant.monthlyGmv)} (> Rp30 Juta). Capai GMV total Rp50.000.000 dalam sebulan ini untuk mendapatkan potongan komisi platform menjadi 2%!`;
    window.bekalStore.pushTenantCrmNotification(tenantId, {
      type: 'GMV_30M_CHALLENGE',
      title: 'Push Notif: Potongan Komisi 2% di GMV 50 Juta!',
      message: msg
    });
    this.showPushPopup(`📣 Push Notif Terkirim ke ${tenant.name}`, msg, 'challenge');
    this._rerenderDashboards();
  }

  sendAdminVoucherPush(tenantId) {
    const state = window.bekalStore.getState();
    const tenant = state.tenants.find(t => t.id === tenantId);
    if (!tenant) return;

    const msg = `Halo ${tenant.name}! Karena gerai Anda belum bertransaksi bulan ini, Anda mendapatkan Voucher Cashback Rp5.000 (Kode: BEKALFIRST5K) yang otomatis cair pada transaksi pertama.`;
    window.bekalStore.pushTenantCrmNotification(tenantId, {
      type: 'FIRST_TX_CASHBACK',
      title: 'Voucher Cashback Rp5.000 Transaksi Pertama!',
      message: msg
    });
    this.showPushPopup(`🎁 Voucher Rp5.000 Terkirim ke ${tenant.name}`, msg, 'voucher');
    this._rerenderDashboards();
  }

  broadcastEligiblePush() {
    const state = window.bekalStore.getState();
    let sentCount = 0;

    state.tenants.forEach(t => {
      const crm = this.evaluateTenantStatus(t, state);
      if (crm.isOver30M) {
        window.bekalStore.pushTenantCrmNotification(t.id, {
          type: 'GMV_30M_CHALLENGE',
          title: 'Push Notif: Kejar 50 Juta -> Komisi 2%!',
          message: `GMV Anda ${this.formatRupiah(crm.monthlyGmv)} (> Rp30 Juta). Kurang ${this.formatRupiah(crm.remainingTo50M)} lagi untuk potongan komisi 2%!`
        });
        sentCount++;
      } else if (crm.isZeroTx) {
        window.bekalStore.pushTenantCrmNotification(t.id, {
          type: 'FIRST_TX_CASHBACK',
          title: 'Voucher Cashback Rp5.000 Transaksi Pertama!',
          message: `Dapatkan cashback Rp5.000 otomatis saat transaksi pertama Anda bulan ini (Kode: BEKALFIRST5K).`
        });
        sentCount++;
      }
    });

    this.showPushPopup(
      '📣 Broadcast CRM Berhasil!',
      `${sentCount} push notifikasi otomatis terkirim ke mitra dengan GMV > Rp30 Juta dan mitra belum bertransaksi.`,
      'challenge'
    );
    this._rerenderDashboards();
  }

  simulateAddGmv(tenantId, amount) {
    const events = window.bekalStore.simulateTenantCrmProgress(tenantId, amount);
    if (events.length > 0) {
      events.forEach(ev => {
        const variant = ev.type.includes('50M') ? 'vip' : ev.type.includes('CASHBACK') ? 'voucher' : 'challenge';
        this.showPushPopup(ev.title, ev.message, variant);
      });
    } else if (window.app) {
      window.app.showToast(`GMV mitra ditambah ${this.formatRupiah(amount)}!`, 'success');
    }
    this._rerenderDashboards();
  }

  simulateFirstTransaction(tenantId) {
    const events = window.bekalStore.simulateTenantCrmProgress(tenantId, 15000);
    if (events.length > 0) {
      events.forEach(ev => {
        this.showPushPopup(ev.title, ev.message, 'voucher');
      });
    }
    this._rerenderDashboards();
  }

  markRead(notifId) {
    window.bekalStore.markTenantCrmRead(notifId);
    this._rerenderDashboards();
  }

  _rerenderDashboards() {
    if (window.merchantCtrl) window.merchantCtrl.render();
    if (window.adminCtrl) window.adminCtrl.render();
  }
}

window.bekalCrm = new BekalCrmEngine();
