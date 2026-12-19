/**
 * Bekal Go - Admin Portal Controller (Platform Administrator)
 * Focus: Master Control, Cut-Off Override, Bulk School Logistics, Routes & Revenue Analytics
 */

class AdminController {
  constructor() {
    this.verificationEntity = 'tenant'; // 'tenant' | 'customer'
    this.verificationFilter = 'PENDING_VERIFICATION';
  }

  escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  init() {
    this.render();
  }

  render() {
    const state = window.bekalStore.getState();
    const container = document.getElementById('admin-view');
    if (!container) return;

    // Calculate Platform Revenue and Financials
    const totalTransactionsCount = state.orders.length;
    const totalServiceFeeRevenue = state.orders.reduce((sum, o) => sum + (o.serviceFee || 1000), 0);

    const totalFoodGMV = state.orders.reduce((sum, o) => sum + (o.foodSubtotal || 0), 0);
    const totalMerchantCommission = Math.round(totalFoodGMV * (state.systemSettings.merchantCommissionPercent / 100));
    const totalPlatformEarnings = totalServiceFeeRevenue + totalMerchantCommission;

    const totalPortionsOrdered = state.orders.reduce((sum, o) => {
      return sum + o.items.reduce((itemSum, item) => itemSum + item.qty, 0);
    }, 0);

    // Bulk School Deliveries (Blueprint Section 7)
    const bulkSchoolOrders = state.orders.filter(o => o.deliveryMode === 'BULK_SCHOOL');
    const pendingTenantCount = (state.tenantApplications || []).filter(a => a.status === 'PENDING_VERIFICATION').length;
    const pendingCustomerCount = (state.customerApplications || []).filter(a => a.status === 'PENDING_VERIFICATION').length;
    const totalPendingApps = pendingTenantCount + pendingCustomerCount;

    const cutoffStatus = window.bekalStore.getCutoffStatus(state);
    const timeMode = cutoffStatus.timeMode;
    const isPostCutoff = cutoffStatus.isPostCutoff;

    container.innerHTML = `
      <div class="admin-layout">
        
        <!-- Control Center Banner & Simulation Switch -->
        <div class="admin-control-bar">
          <div class="admin-title-group">
            <h2>
              <span>🛡️ Platform Master Control Bekal Go</span>
              <span class="tag tag-info" style="background: rgba(255,255,255,0.2); color: white;">Wilayah Sidoarjo</span>
            </h2>
            <p>Pusat kendali cut-off otomatis H-1, verifikasi pendaftaran mandiri tenant &amp; pelanggan baru, koordinasi rute drop-off sekolah, dan analitik agregator.</p>
          </div>

          <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" style="background:${totalPendingApps > 0 ? '#D97706' : '#10B981'}; border-color:${totalPendingApps > 0 ? '#B45309' : '#059669'};" onclick="window.adminCtrl.scrollToVerification()">
              ✅ Verifikasi Pendaftaran ${totalPendingApps > 0 ? `(${totalPendingApps} Pending)` : '(0 Pending)'}
            </button>

            <div class="sim-override-card">
              <div>
                <div style="font-size: 0.72rem; text-transform: uppercase; color: #C7D2FE; font-weight: 700;">
                  Jam Real-Time WIB (<span id="admin-realtime-clock">${cutoffStatus.clock.formattedTime}</span>):
                </div>
                <div id="admin-cutoff-status" style="font-weight: 800; font-size: 0.96rem;">
                  ${isPostCutoff ? '🔴 Lewat Cut-Off 21:00 (Ditutup)' : '🟢 Pre-Order H-1 Terbuka'}
                </div>
              </div>

              <div class="sim-switch-group">
                <button class="btn-toggle-cutoff ${timeMode === 'REALTIME' ? 'active-pre' : ''}" 
                        onclick="window.adminCtrl.setTimeMode('REALTIME')">
                  ⏱️ Real-Time
                </button>
                <button class="btn-toggle-cutoff ${timeMode === 'SIMULATED_PRE' ? 'active-pre' : ''}" 
                        onclick="window.adminCtrl.setTimeMode('SIMULATED_PRE')">
                  Uji Buka
                </button>
                <button class="btn-toggle-cutoff ${timeMode === 'SIMULATED_POST' ? 'active-post' : ''}" 
                        onclick="window.adminCtrl.setTimeMode('SIMULATED_POST')">
                  Uji Tutup
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Revenue & Operations Metrics Grid -->
        <div class="admin-metrics-grid">
          <div class="metric-card">
            <div class="metric-header">
              <span class="metric-title">Total Pendapatan Platform</span>
              <div class="metric-icon" style="background: #ECFDF5; color: #059669;">💰</div>
            </div>
            <div class="metric-value" style="color: #059669;">
              Rp${totalPlatformEarnings.toLocaleString('id-ID')}
            </div>
            <div class="metric-sub">
              Rp${totalServiceFeeRevenue.toLocaleString('id-ID')} (Service Fee) + Rp${totalMerchantCommission.toLocaleString('id-ID')} (Komisi ${state.systemSettings.merchantCommissionPercent}%)
            </div>
          </div>

          <div class="metric-card">
            <div class="metric-header">
              <span class="metric-title">Total GMV Transaksi</span>
              <div class="metric-icon" style="background: #FFFBEB; color: #D97706;">📈</div>
            </div>
            <div class="metric-value">
              Rp${(totalFoodGMV + totalServiceFeeRevenue).toLocaleString('id-ID')}
            </div>
            <div class="metric-sub">${totalTransactionsCount} Transaksi Pre-Order H-1 Terproses</div>
          </div>

          <div class="metric-card">
            <div class="metric-header">
              <span class="metric-title">Volume Porsi Esok Hari</span>
              <div class="metric-icon" style="background: #EFF6FF; color: #2563EB;">🍱</div>
            </div>
            <div class="metric-value">
              ${totalPortionsOrdered} <span style="font-size: 1rem; font-weight: 500; color: var(--text-muted);">box</span>
            </div>
            <div class="metric-sub">Berasal dari ${state.tenants.length} mitra gerai UMKM sarapan</div>
          </div>

          <div class="metric-card">
            <div class="metric-header">
              <span class="metric-title">Mitigasi Biaya MDR QRIS</span>
              <div class="metric-icon" style="background: #FDF2F8; color: #DB2777;">🛡️</div>
            </div>
            <div class="metric-value" style="color: #059669;">
              100% Aman
            </div>
            <div class="metric-sub">Sistem Dompet Internal BekalWallet sukses tekan biaya gateway</div>
          </div>
        </div>

        <!-- Tenant Registration Verification (Admin Only Verifies Self-Registered Tenants) -->
        ${this.renderVerificationSection(state)}

        <!-- Tenant CRM & Loyalty Automation -->
        ${window.bekalCrm ? window.bekalCrm.renderAdminCrmSection(state) : ''}

        <!-- Visual Sales Summary Dashboard & XLS Export -->
        ${window.bekalReports ? window.bekalReports.renderAdminSalesSection(state) : ''}

        <!-- Split Layout: Bulk School Deliveries & Route Management -->
        <div class="admin-split-layout">
          
          <!-- Left Column: Bulk School Drop-off Dispatcher (Blueprint Section 7) -->
          <div class="card">
            <div class="section-header" style="display: flex; justify-content: space-between; align-items: center;">
              <div>
                <h3 class="section-title">🏫 B2B Bulk School Drop-off Coordinator</h3>
                <p class="section-subtitle">
                  Pesanan gabungan 1 sekolah yang dikirim langsung ke pos satpam sekolah pkl 06.15 WIB.
                </p>
              </div>
              <span class="tag tag-warning">${bulkSchoolOrders.length} Pesanan Kolektif</span>
            </div>

            <table class="bulk-school-table">
              <thead>
                <tr>
                  <th>Sekolah Tujuan</th>
                  <th>Siswa & Kelas</th>
                  <th>Menu & Mitra UMKM</th>
                  <th>Waktu Pengiriman</th>
                  <th>Status Lobi Satpam</th>
                </tr>
              </thead>
              <tbody>
                ${bulkSchoolOrders.map(order => `
                  <tr>
                    <td>
                      <div style="font-weight: 700; color: var(--text-main);">${order.schoolName}</div>
                      <div style="font-size: 0.75rem; color: var(--text-muted);">${order.pickupLocationName}</div>
                    </td>
                    <td>
                      <div style="font-weight: 600;">${order.childName}</div>
                      <div style="font-size: 0.75rem; color: var(--text-muted);">${order.customerName}</div>
                    </td>
                    <td>
                      ${order.items.map(i => `
                        <div style="font-size: 0.82rem;">
                          <strong>${i.qty}x</strong> ${i.name}
                        </div>
                      `).join('')}
                    </td>
                    <td>
                      <span class="tag tag-info">06.15 WIB</span>
                    </td>
                    <td>
                      <span class="tag ${order.status === 'COMPLETED' ? 'tag-success' : 'tag-warning'}">
                        ${order.status === 'COMPLETED' ? '✓ Diterima Satpam' : '🚚 Siap Dispatch Subuh'}
                      </span>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>

            <div style="margin-top: 16px; display: flex; justify-content: flex-end; gap: 8px;">
              <button class="btn btn-outline btn-sm" onclick="window.adminCtrl.exportSchoolManifest()">
                📑 Unduh Manifest Kurir Sekolah
              </button>
            </div>
          </div>

          <!-- Right Column: Koridor Kemacetan & Titik Drop & Go Sidoarjo -->
          <div class="card">
            <div class="section-header">
              <h3 class="section-title">📍 Koridor Drop & Go Sidoarjo</h3>
              <p class="section-subtitle">Pemetaan rute perjalanan pagi untuk menghindari titik kemacetan.</p>
            </div>

            <div class="routes-list">
              ${state.routes.map(route => {
                const tenantsOnRoute = state.tenants.filter(t => t.routeId === route.id);
                return `
                  <div class="route-card-item">
                    <div class="route-header">
                      <span class="route-badge" style="background: ${route.color}15; color: ${route.color};">
                        ${route.code}
                      </span>
                      <span class="tag tag-success" style="font-size: 0.72rem;">Lalu Lintas Lancar</span>
                    </div>

                    <div class="route-name">${route.name}</div>
                    <div style="font-size: 0.8rem; color: var(--text-muted);">${route.trafficDesc}</div>

                    <div class="route-stops">
                      <strong>Titik Drop & Go:</strong> ${route.dropPoints.join(' ➔ ')}
                    </div>

                    <div style="font-size: 0.78rem; color: #475569; display: flex; align-items: center; justify-content: space-between; border-top: 1px solid var(--border-light); padding-top: 8px;">
                      <span>${tenantsOnRoute.length} Mitra UMKM aktif</span>
                      <span style="font-weight: 700; color: var(--primary);">Drop Point Siap</span>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

        </div>

        <!-- System Audit Log Feed -->
        <div class="card">
          <div class="section-header" style="display: flex; justify-content: space-between; align-items: center;">
            <div>
              <h3 class="section-title">📋 Platform Activity & Telemetry Stream</h3>
              <p class="section-subtitle">Aktivitas real-time pemesanan pelanggan, scanning runner merchant, dan mutasi saldo.</p>
            </div>
            <button class="btn btn-sm btn-outline" onclick="window.bekalStore.resetToDefault()">
              🔄 Reset Data Default
            </button>
          </div>

          <div class="audit-log-feed">
            ${state.systemLogs.map(log => `
              <div class="audit-item">
                <span class="audit-role-tag ${log.role.toLowerCase()}">${log.role}</span>
                <span class="audit-text">${log.message}</span>
                <span class="audit-time">${log.time}</span>
              </div>
            `).join('')}
          </div>
        </div>

      </div>
    `;
  }

  renderVerificationSection(state) {
    const entity = this.verificationEntity === 'customer' ? 'customer' : 'tenant';
    const tenantApps = state.tenantApplications || [];
    const customerApps = state.customerApplications || [];
    const pendingTenantCount = tenantApps.filter(a => a.status === 'PENDING_VERIFICATION').length;
    const pendingCustomerCount = customerApps.filter(a => a.status === 'PENDING_VERIFICATION').length;

    const apps = entity === 'customer' ? customerApps : tenantApps;
    const pendingApps = apps.filter(a => a.status === 'PENDING_VERIFICATION');
    const approvedApps = apps.filter(a => a.status === 'APPROVED');
    const rejectedApps = apps.filter(a => a.status === 'REJECTED');

    const activeFilter = this.verificationFilter || 'PENDING_VERIFICATION';
    const filteredApps = activeFilter === 'ALL'
      ? apps
      : apps.filter(a => a.status === activeFilter);

    const getRouteName = (routeId) => {
      const r = (state.routes || []).find(item => item.id === routeId);
      return r ? `${r.code} — ${r.name}` : routeId;
    };

    const getSchoolName = (schoolId) => {
      const sc = (state.schools || []).find(item => item.id === schoolId);
      return sc ? sc.name : schoolId;
    };

    const statusMetaMap = {
      PENDING_VERIFICATION: { label: '⏳ Menunggu Verifikasi', tagCls: 'tag-warning', cardCls: 'is-pending' },
      APPROVED: { label: '✅ Disetujui & Aktif', tagCls: 'tag-success', cardCls: 'is-approved' },
      REJECTED: { label: '❌ Ditolak', tagCls: 'tag-danger', cardCls: 'is-rejected' }
    };

    const registerLink = entity === 'customer' ? 'register-pelanggan.html' : 'register-mitra.html';
    const registerLabel = entity === 'customer' ? '↗ Lihat Form Registrasi Pelanggan' : '↗ Lihat Form Registrasi Mitra';

    return `
      <section id="admin-verification-section" class="card verification-card" aria-label="Pusat Verifikasi Pendaftaran Mandiri">
        <div class="onboarding-header">
          <div>
            <div class="crm-eyebrow admin">✅ PUSAT VERIFIKASI PENDAFTARAN MANDIRI</div>
            <h3 class="section-title">Antrean Verifikasi Tenant &amp; Pelanggan Baru</h3>
            <p class="section-subtitle">
              Calon <strong>Mitra Tenant</strong> dan <strong>Pelanggan (Orang Tua)</strong> mendaftar secara mandiri. Tugas Platform Admin <strong>hanya memverifikasi</strong> data lalu menyetujui atau menolak pengajuan.
            </p>
          </div>
          <a href="${registerLink}" class="btn btn-outline btn-sm" style="text-decoration:none; white-space:nowrap;">
            ${registerLabel}
          </a>
        </div>

        <!-- Entity Switcher Tabs -->
        <div class="verify-entity-tabs" role="tablist" aria-label="Pilih kategori verifikasi">
          <button type="button" class="verify-entity-btn ${entity === 'tenant' ? 'active' : ''}" onclick="window.adminCtrl.setVerificationEntity('tenant')">
            🍳 Mitra Tenant UMKM
            <span class="verify-entity-badge ${pendingTenantCount > 0 ? 'has-pending' : ''}">${pendingTenantCount}</span>
          </button>
          <button type="button" class="verify-entity-btn ${entity === 'customer' ? 'active customer' : ''}" onclick="window.adminCtrl.setVerificationEntity('customer')">
            👨‍👩‍👧 Pelanggan (Orang Tua)
            <span class="verify-entity-badge ${pendingCustomerCount > 0 ? 'has-pending' : ''}">${pendingCustomerCount}</span>
          </button>
        </div>

        <!-- Summary Strip -->
        <div class="verify-summary-grid">
          <div class="verify-stat-pill pending">
            <span class="verify-stat-label">⏳ Menunggu Verifikasi</span>
            <strong class="verify-stat-num">${pendingApps.length}</strong>
          </div>
          <div class="verify-stat-pill approved">
            <span class="verify-stat-label">✅ Disetujui &amp; Aktif</span>
            <strong class="verify-stat-num">${approvedApps.length}</strong>
          </div>
          <div class="verify-stat-pill rejected">
            <span class="verify-stat-label">❌ Ditolak / Revisi</span>
            <strong class="verify-stat-num">${rejectedApps.length}</strong>
          </div>
        </div>

        <!-- Filter Tabs -->
        <div class="verify-tabs" role="tablist" aria-label="Filter status verifikasi">
          <button type="button" class="verify-tab-btn ${activeFilter === 'PENDING_VERIFICATION' ? 'active' : ''}" onclick="window.adminCtrl.setVerificationFilter('PENDING_VERIFICATION')">
            Menunggu (${pendingApps.length})
          </button>
          <button type="button" class="verify-tab-btn ${activeFilter === 'APPROVED' ? 'active' : ''}" onclick="window.adminCtrl.setVerificationFilter('APPROVED')">
            Disetujui (${approvedApps.length})
          </button>
          <button type="button" class="verify-tab-btn ${activeFilter === 'REJECTED' ? 'active' : ''}" onclick="window.adminCtrl.setVerificationFilter('REJECTED')">
            Ditolak (${rejectedApps.length})
          </button>
          <button type="button" class="verify-tab-btn ${activeFilter === 'ALL' ? 'active' : ''}" onclick="window.adminCtrl.setVerificationFilter('ALL')">
            Semua (${apps.length})
          </button>
        </div>

        <div id="verification-error" class="auth-error-box" role="alert"></div>

        <!-- Applications List -->
        ${filteredApps.length === 0 ? `
          <div class="verify-empty-state">
            <div style="font-size:1.6rem; margin-bottom:6px;">📭</div>
            <strong>Tidak ada pengajuan ${entity === 'customer' ? 'pelanggan' : 'mitra tenant'} pada tab ini.</strong>
            <p style="font-size:0.82rem; color:var(--text-muted); margin-top:4px;">
              Calon ${entity === 'customer' ? 'orang tua siswa' : 'mitra UMKM'} dapat mendaftar mandiri lewat halaman
              <a href="${registerLink}" style="font-weight:700; color:#4F46E5;">${entity === 'customer' ? 'Registrasi Mandiri Pelanggan' : 'Registrasi Mandiri Mitra'}</a>.
            </p>
          </div>
        ` : `
          <div class="verify-apps-list">
            ${entity === 'customer'
              ? this._renderCustomerVerifyCards(filteredApps, statusMetaMap, getSchoolName)
              : this._renderTenantVerifyCards(filteredApps, statusMetaMap, getRouteName)}
          </div>
        `}
      </section>
    `;
  }

  _renderTenantVerifyCards(filteredApps, statusMetaMap, getRouteName) {
    return filteredApps.map(app => {
      const meta = statusMetaMap[app.status] || statusMetaMap.PENDING_VERIFICATION;
      const isPending = app.status === 'PENDING_VERIFICATION';
      return `
        <article class="verify-app-card ${meta.cardCls}" id="verify-card-${this.escapeHtml(app.id)}">
          <div class="verify-app-header">
            <div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <h4 class="verify-app-title">${this.escapeHtml(app.name)}</h4>
                <span class="verify-app-code">${this.escapeHtml(app.id)}</span>
                <span class="tag ${meta.tagCls}">${meta.label}</span>
                ${app.approvedTenantId ? `<span class="tag tag-info">ID Aktif: ${this.escapeHtml(app.approvedTenantId)}</span>` : ''}
              </div>
              <div class="verify-app-sub">
                Pemilik: <strong>${this.escapeHtml(app.owner)}</strong> &bull;
                Diajukan: ${this.escapeHtml(app.submittedAtLabel || '-')}
              </div>
            </div>
            ${app.status === 'APPROVED' ? `
              <button type="button" class="btn btn-sm btn-outline" onclick="window.bekalAuth.logout('login-mitra.html')">
                Uji Login Mitra &rarr;
              </button>
            ` : ''}
          </div>

          <div class="verify-detail-grid">
            <div class="verify-detail-col">
              <div class="verify-col-title">🏪 Profil Usaha &amp; Koridor</div>
              <dl class="verify-dl">
                <dt>No. WhatsApp</dt><dd>${this.escapeHtml(app.phone)}</dd>
                <dt>Kapasitas/Hari</dt><dd>${app.prepCapacityDaily || 40} porsi</dd>
                <dt>Koridor</dt><dd>${this.escapeHtml(getRouteName(app.routeId))}</dd>
                <dt>Titik Drop &amp; Go</dt><dd>${this.escapeHtml(app.dropPointName)}</dd>
                <dt>Spesialisasi</dt><dd>${this.escapeHtml(app.specialty)}</dd>
              </dl>
            </div>

            <div class="verify-detail-col">
              <div class="verify-col-title">🔐 Akun Login &amp; Settlement</div>
              <dl class="verify-dl">
                <dt>Email Login</dt><dd><code>${this.escapeHtml(app.email)}</code></dd>
                <dt>Rekening Bank</dt><dd>${this.escapeHtml(app.bankInfo)}</dd>
                <dt>Deklarasi Dapur</dt>
                <dd>${app.hygieneDeclared ? '✅ Higienis & Food-Grade (Disetujui Tenant)' : '⚠️ Belum disetujui'}</dd>
                <dt>Deklarasi Scanner</dt>
                <dd>${app.qrScannerReady ? '✅ Siap Scan QR & Cut-off 21.00' : '⚠️ Belum disetujui'}</dd>
              </dl>
            </div>

            <div class="verify-detail-col">
              <div class="verify-col-title">🍱 Menu Pertama H-1</div>
              <dl class="verify-dl">
                <dt>Nama Menu</dt><dd><strong>${this.escapeHtml(app.menuName)}</strong></dd>
                <dt>Kategori</dt><dd>${this.escapeHtml(app.menuCategory)}</dd>
                <dt>Harga / Kuota</dt><dd>Rp${(app.menuPrice || 0).toLocaleString('id-ID')} &bull; ${app.menuQuota || 0} porsi/hari</dd>
                <dt>Nutrisi</dt><dd>${this.escapeHtml(app.menuCalories || '-')} &bull; Protein ${this.escapeHtml(app.menuProtein || '-')}</dd>
                <dt>Deskripsi</dt><dd>${this.escapeHtml(app.menuDesc || '-')}</dd>
              </dl>
            </div>
          </div>

          ${isPending ? `
            <div class="verify-action-panel">
              <div class="verify-checklist-box">
                <div style="font-size:0.78rem; font-weight:800; color:var(--text-main); margin-bottom:6px;">
                  Checklist Verifikasi Platform Admin (wajib dicentang sebelum menyetujui):
                </div>
                <label>
                  <input type="checkbox" class="verify-check-${this.escapeHtml(app.id)}">
                  Identitas pemilik, nomor WhatsApp, dan email login valid
                </label>
                <label>
                  <input type="checkbox" class="verify-check-${this.escapeHtml(app.id)}">
                  Titik serah terima Drop &amp; Go sesuai koridor rute Sidoarjo
                </label>
                <label>
                  <input type="checkbox" class="verify-check-${this.escapeHtml(app.id)}">
                  Rekening pencairan &amp; katalog menu awal layak tayang
                </label>
              </div>

              <div class="verify-note-box">
                <label for="verify-note-${this.escapeHtml(app.id)}">
                  Catatan Verifikasi (opsional saat setuju, <strong>wajib</strong> saat menolak):
                </label>
                <textarea id="verify-note-${this.escapeHtml(app.id)}" class="onboard-input" rows="2" placeholder="cth: Data lengkap & lokasi booth sesuai / Mohon perbaiki nomor rekening BCA..."></textarea>
                <div class="verify-btn-row">
                  <button type="button" class="btn btn-sm verify-btn-reject" onclick="window.adminCtrl.rejectTenant('${this.escapeHtml(app.id)}')">
                    ❌ Tolak Pengajuan
                  </button>
                  <button type="button" class="btn btn-sm btn-primary" onclick="window.adminCtrl.approveTenant('${this.escapeHtml(app.id)}')">
                    ✅ Setujui &amp; Aktifkan Tenant
                  </button>
                </div>
              </div>
            </div>
          ` : `
            <div class="verify-review-footer ${meta.cardCls}">
              <div>
                <strong>Ditinjau oleh:</strong> ${this.escapeHtml(app.reviewedBy || 'Platform Admin')}
                &bull; ${this.escapeHtml(app.reviewedAtLabel || '-')}
              </div>
              <div style="margin-top:3px;">
                <strong>Catatan:</strong> ${this.escapeHtml(app.reviewNote || '-')}
              </div>
            </div>
          `}
        </article>
      `;
    }).join('');
  }

  _renderCustomerVerifyCards(filteredApps, statusMetaMap, getSchoolName) {
    return filteredApps.map(app => {
      const meta = statusMetaMap[app.status] || statusMetaMap.PENDING_VERIFICATION;
      const isPending = app.status === 'PENDING_VERIFICATION';
      const deliveryLabel = app.preferredDeliveryMode === 'BULK_SCHOOL'
        ? '🏫 Bulk School Drop-Off'
        : '🚗 Drop & Go Drive-Thru';
      return `
        <article class="verify-app-card ${meta.cardCls}" id="verify-card-${this.escapeHtml(app.id)}">
          <div class="verify-app-header">
            <div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <h4 class="verify-app-title">${this.escapeHtml(app.name)}</h4>
                <span class="verify-app-code">${this.escapeHtml(app.id)}</span>
                <span class="tag ${meta.tagCls}">${meta.label}</span>
              </div>
              <div class="verify-app-sub">
                Orang Tua dari <strong>${this.escapeHtml(app.childName)}</strong> &bull;
                Diajukan: ${this.escapeHtml(app.submittedAtLabel || '-')}
              </div>
            </div>
            ${app.status === 'APPROVED' ? `
              <button type="button" class="btn btn-sm btn-outline" onclick="window.bekalAuth.logout('login-pelanggan.html')">
                Uji Login Pelanggan &rarr;
              </button>
            ` : ''}
          </div>

          <div class="verify-detail-grid">
            <div class="verify-detail-col">
              <div class="verify-col-title">👤 Data Orang Tua</div>
              <dl class="verify-dl">
                <dt>Nama Lengkap</dt><dd><strong>${this.escapeHtml(app.name)}</strong></dd>
                <dt>No. WhatsApp</dt><dd>${this.escapeHtml(app.phone)}</dd>
                <dt>Email Login</dt><dd><code>${this.escapeHtml(app.email)}</code></dd>
              </dl>
            </div>

            <div class="verify-detail-col">
              <div class="verify-col-title">🎒 Siswa &amp; Sekolah</div>
              <dl class="verify-dl">
                <dt>Nama / Kelas</dt><dd><strong>${this.escapeHtml(app.childName)}</strong></dd>
                <dt>Sekolah Tujuan</dt><dd>${this.escapeHtml(getSchoolName(app.defaultSchoolId))}</dd>
                <dt>Preferensi</dt><dd>${deliveryLabel}</dd>
              </dl>
            </div>

            <div class="verify-detail-col">
              <div class="verify-col-title">📝 Catatan &amp; Persetujuan</div>
              <dl class="verify-dl">
                <dt>Alergi / Catatan</dt><dd>${this.escapeHtml(app.allergyNote || 'Tidak ada catatan khusus')}</dd>
                <dt>Syarat Layanan</dt><dd>${app.termsAgreed ? '✅ Disetujui Calon Pelanggan' : '⚠️ Belum disetujui'}</dd>
                <dt>Saldo Awal</dt><dd>Rp0 (BekalWallet siap Top Up)</dd>
              </dl>
            </div>
          </div>

          ${isPending ? `
            <div class="verify-action-panel">
              <div class="verify-checklist-box">
                <div style="font-size:0.78rem; font-weight:800; color:var(--text-main); margin-bottom:6px;">
                  Checklist Verifikasi Platform Admin (wajib dicentang sebelum menyetujui):
                </div>
                <label>
                  <input type="checkbox" class="verify-check-${this.escapeHtml(app.id)}">
                  Nama orang tua, nomor WhatsApp, dan email login valid
                </label>
                <label>
                  <input type="checkbox" class="verify-check-${this.escapeHtml(app.id)}">
                  Data siswa &amp; sekolah tujuan termasuk dalam layanan Bekal Go Sidoarjo
                </label>
                <label>
                  <input type="checkbox" class="verify-check-${this.escapeHtml(app.id)}">
                  Akun bebas duplikasi dan siap diaktifkan untuk Pre-Order H-1
                </label>
              </div>

              <div class="verify-note-box">
                <label for="verify-note-${this.escapeHtml(app.id)}">
                  Catatan Verifikasi (opsional saat setuju, <strong>wajib</strong> saat menolak):
                </label>
                <textarea id="verify-note-${this.escapeHtml(app.id)}" class="onboard-input" rows="2" placeholder="cth: Data siswa sesuai / Mohon lengkapi nama kelas anak..."></textarea>
                <div class="verify-btn-row">
                  <button type="button" class="btn btn-sm verify-btn-reject" onclick="window.adminCtrl.rejectCustomer('${this.escapeHtml(app.id)}')">
                    ❌ Tolak Pengajuan
                  </button>
                  <button type="button" class="btn btn-sm btn-primary" onclick="window.adminCtrl.approveCustomer('${this.escapeHtml(app.id)}')">
                    ✅ Setujui &amp; Aktifkan Pelanggan
                  </button>
                </div>
              </div>
            </div>
          ` : `
            <div class="verify-review-footer ${meta.cardCls}">
              <div>
                <strong>Ditinjau oleh:</strong> ${this.escapeHtml(app.reviewedBy || 'Platform Admin')}
                &bull; ${this.escapeHtml(app.reviewedAtLabel || '-')}
              </div>
              <div style="margin-top:3px;">
                <strong>Catatan:</strong> ${this.escapeHtml(app.reviewNote || '-')}
              </div>
            </div>
          `}
        </article>
      `;
    }).join('');
  }

  setVerificationEntity(entity) {
    this.verificationEntity = entity === 'customer' ? 'customer' : 'tenant';
    this.verificationFilter = 'PENDING_VERIFICATION';
    this.render();
  }

  setVerificationFilter(filter) {
    this.verificationFilter = filter;
    this.render();
  }

  scrollToVerification() {
    const el = document.getElementById('admin-verification-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  approveTenant(applicationId) {
    const errBox = document.getElementById('verification-error');
    if (errBox) errBox.style.display = 'none';

    const checkboxes = document.querySelectorAll(`.verify-check-${CSS.escape(applicationId)}`);
    const allChecked = checkboxes.length === 0 || Array.from(checkboxes).every(cb => cb.checked);
    if (!allChecked) {
      if (errBox) {
        errBox.style.display = 'block';
        errBox.textContent = '⚠️ Mohon centang seluruh checklist verifikasi Platform Admin sebelum menyetujui pengajuan.';
        errBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      return;
    }

    const noteEl = document.getElementById(`verify-note-${applicationId}`);
    const note = noteEl ? noteEl.value : '';
    const state = window.bekalStore.getState();
    const verifierName = (state.currentUser && state.currentUser.name) || 'Platform Admin';

    const res = window.bekalStore.verifyTenantApplication(applicationId, { note, verifierName });
    if (!res.ok) {
      if (errBox) {
        errBox.style.display = 'block';
        errBox.textContent = '⚠️ ' + res.error;
      }
      return;
    }

    if (window.soundFx) window.soundFx.playSuccess();
    if (window.bekalCrm) {
      window.bekalCrm.showPushPopup(
        `✅ Tenant ${res.tenant.name} (${res.tenant.id}) Terverifikasi!`,
        `Akun ${res.account.email} kini aktif untuk login dan Voucher Cashback Rp5.000 otomatis diaktifkan.`,
        'voucher'
      );
    }
    if (window.app) {
      window.app.showToast(`Verifikasi disetujui! ${res.tenant.name} (${res.tenant.id}) resmi aktif.`, 'success');
    }

    this.render();
    if (window.customerCtrl) window.customerCtrl.render();
    if (window.merchantCtrl) window.merchantCtrl.render();
  }

  rejectTenant(applicationId) {
    const errBox = document.getElementById('verification-error');
    if (errBox) errBox.style.display = 'none';

    const noteEl = document.getElementById(`verify-note-${applicationId}`);
    const note = noteEl ? noteEl.value : '';
    const state = window.bekalStore.getState();
    const verifierName = (state.currentUser && state.currentUser.name) || 'Platform Admin';

    const res = window.bekalStore.rejectTenantApplication(applicationId, { note, verifierName });
    if (!res.ok) {
      if (errBox) {
        errBox.style.display = 'block';
        errBox.textContent = '⚠️ ' + res.error;
        errBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      if (noteEl) noteEl.focus();
      return;
    }

    if (window.app) {
      window.app.showToast(`Pengajuan ${res.application.name} ditolak dengan catatan alasan.`, 'warning');
    }
    this.render();
  }

  approveCustomer(applicationId) {
    const errBox = document.getElementById('verification-error');
    if (errBox) errBox.style.display = 'none';

    const checkboxes = document.querySelectorAll(`.verify-check-${CSS.escape(applicationId)}`);
    const allChecked = checkboxes.length === 0 || Array.from(checkboxes).every(cb => cb.checked);
    if (!allChecked) {
      if (errBox) {
        errBox.style.display = 'block';
        errBox.textContent = '⚠️ Mohon centang seluruh checklist verifikasi Platform Admin sebelum menyetujui akun pelanggan.';
        errBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      return;
    }

    const noteEl = document.getElementById(`verify-note-${applicationId}`);
    const note = noteEl ? noteEl.value : '';
    const state = window.bekalStore.getState();
    const verifierName = (state.currentUser && state.currentUser.name) || 'Platform Admin';

    const res = window.bekalStore.verifyCustomerApplication(applicationId, { note, verifierName });
    if (!res.ok) {
      if (errBox) {
        errBox.style.display = 'block';
        errBox.textContent = '⚠️ ' + res.error;
      }
      return;
    }

    if (window.soundFx) window.soundFx.playSuccess();
    if (window.app) {
      window.app.showToast(`Verifikasi pelanggan disetujui! ${res.customer.name} (${res.account.email}) siap login.`, 'success');
    }
    this.render();
  }

  rejectCustomer(applicationId) {
    const errBox = document.getElementById('verification-error');
    if (errBox) errBox.style.display = 'none';

    const noteEl = document.getElementById(`verify-note-${applicationId}`);
    const note = noteEl ? noteEl.value : '';
    const state = window.bekalStore.getState();
    const verifierName = (state.currentUser && state.currentUser.name) || 'Platform Admin';

    const res = window.bekalStore.rejectCustomerApplication(applicationId, { note, verifierName });
    if (!res.ok) {
      if (errBox) {
        errBox.style.display = 'block';
        errBox.textContent = '⚠️ ' + res.error;
        errBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      if (noteEl) noteEl.focus();
      return;
    }

    if (window.app) {
      window.app.showToast(`Pengajuan pelanggan ${res.application.name} ditolak dengan catatan alasan.`, 'warning');
    }
    this.render();
  }

  setTimeMode(mode) {
    window.bekalStore.setTimeMode(mode);
    const status = window.bekalStore.getCutoffStatus();
    if (window.app) {
      window.app.lastObservedPostCutoff = status.isPostCutoff;
      window.app.updateSimRibbon();
    }
    this.render();
    if (window.customerCtrl) {
      window.customerCtrl.setupCountdown();
      window.customerCtrl.render();
    }
    const msgMap = {
      REALTIME: `Mode Real-Time aktif (${status.clock.formattedTime} — ${status.isPostCutoff ? 'Setelah Cut-Off 21:00' : 'Pre-Order Terbuka'}).`,
      SIMULATED_PRE: 'Simulasi Uji Buka aktif — Pelanggan dapat memesan makanan.',
      SIMULATED_POST: 'Simulasi Uji Tutup aktif — Pemesanan esok pagi ditutup.'
    };
    window.app.showToast(msgMap[mode] || msgMap.REALTIME, status.isPostCutoff ? 'warning' : 'success');
  }

  toggleSimulation(isPostCutoff) {
    this.setTimeMode(isPostCutoff ? 'SIMULATED_POST' : 'SIMULATED_PRE');
  }

  exportSchoolManifest() {
    window.soundFx.playSuccess();
    window.app.showToast('Manifest kurir sekolah berhasil diekspor (Format Siap Kirim Satpam).', 'success');
  }
}

window.adminCtrl = new AdminController();
