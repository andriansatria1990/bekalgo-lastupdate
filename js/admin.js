/**
 * Bekal Go - Admin Portal Controller (Platform Administrator)
 * Focus: Master Control, Cut-Off Override, Bulk School Logistics, Routes & Revenue Analytics
 */

class AdminController {
  constructor() {}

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

    const isPostCutoff = state.systemSettings.isSimulatedPostCutoff;

    container.innerHTML = `
      <div class="admin-layout">
        
        <!-- Control Center Banner & Simulation Switch -->
        <div class="admin-control-bar">
          <div class="admin-title-group">
            <h2>
              <span>🛡️ Platform Master Control Bekal Go</span>
              <span class="tag tag-info" style="background: rgba(255,255,255,0.2); color: white;">Wilayah Sidoarjo</span>
            </h2>
            <p>Pusat kendali cut-off otomatis H-1, koordinasi rute drop-off sekolah, dan analitik finansial agregator.</p>
          </div>

          <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" style="background:#10B981; border-color:#059669;" onclick="window.adminCtrl.scrollToOnboarding()">
              ➕ Onboard Tenant Baru
            </button>

            <div class="sim-override-card">
              <div>
                <div style="font-size: 0.75rem; text-transform: uppercase; color: #C7D2FE; font-weight: 700;">
                  Simulasi Waktu Sistem H-1:
                </div>
                <div style="font-weight: 800; font-size: 1rem;">
                  ${isPostCutoff ? '🔴 21:05 WIB (Lewat Cut-off)' : '🟢 19:45 WIB (Pre-Order Buka)'}
                </div>
              </div>

              <div class="sim-switch-group">
                <button class="btn-toggle-cutoff ${!isPostCutoff ? 'active-pre' : ''}" 
                        onclick="window.adminCtrl.toggleSimulation(false)">
                  Pre-Cutoff (Buka)
                </button>
                <button class="btn-toggle-cutoff ${isPostCutoff ? 'active-post' : ''}" 
                        onclick="window.adminCtrl.toggleSimulation(true)">
                  Post-Cutoff (Tutup)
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

        <!-- Tenant Onboarding (Pendaftaran & Aktivasi Mitra Baru) -->
        ${this.renderOnboardingSection(state)}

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

  renderOnboardingSection(state) {
    const onboarded = state.onboardedMerchantAccounts || [];
    return `
      <section id="admin-onboarding-section" class="card onboarding-card" aria-label="Onboarding Mitra Tenant Baru">
        <div class="onboarding-header">
          <div>
            <div class="crm-eyebrow admin">🆕 ONBOARDING MITRA TENANT UMKM</div>
            <h3 class="section-title">Pendaftaran &amp; Aktivasi Tenant Baru Bekal Go</h3>
            <p class="section-subtitle">
              Daftarkan gerai UMKM sarapan baru beserta akun login, menu pertama, dan aktivasi otomatis Voucher Cashback Rp5.000 transaksi pertama.
            </p>
          </div>
          <button type="button" class="btn btn-outline btn-sm" onclick="window.adminCtrl.fillOnboardingSample()">
            ⚡ Isi Contoh Tenant Baru
          </button>
        </div>

        <div id="onboarding-error" class="auth-error-box" style="margin-bottom:14px;" role="alert"></div>

        <form id="tenant-onboarding-form" class="onboarding-form" onsubmit="window.adminCtrl.submitTenantOnboarding(event)">
          <div class="onboarding-steps-grid">
            <!-- Step 1: Profil Usaha & Koridor -->
            <div class="onboard-step-box">
              <div class="onboard-step-title"><span>1</span> Profil Usaha &amp; Koridor</div>
              <div class="onboard-fields">
                <div class="onboard-field">
                  <label for="onboard-name">Nama Gerai UMKM *</label>
                  <input type="text" id="onboard-name" class="onboard-input" placeholder="cth: Warung Nasi Pecel Bu Tin" required>
                </div>
                <div class="onboard-field">
                  <label for="onboard-owner">Nama Pemilik / PIC *</label>
                  <input type="text" id="onboard-owner" class="onboard-input" placeholder="cth: Ibu Tin Kartini" required>
                </div>
                <div class="onboard-field-row">
                  <div class="onboard-field">
                    <label for="onboard-phone">No. WhatsApp</label>
                    <input type="text" id="onboard-phone" class="onboard-input" placeholder="0812-5544-3322">
                  </div>
                  <div class="onboard-field">
                    <label for="onboard-capacity">Kapasitas/Hari</label>
                    <input type="number" id="onboard-capacity" class="onboard-input" value="40" min="10" max="200">
                  </div>
                </div>
                <div class="onboard-field">
                  <label for="onboard-route">Koridor Rute Drop &amp; Go *</label>
                  <select id="onboard-route" class="onboard-input">
                    ${state.routes.map(r => `<option value="${r.id}">${r.name}</option>`).join('')}
                  </select>
                </div>
                <div class="onboard-field">
                  <label for="onboard-droppoint">Titik Serah Terima Drop &amp; Go</label>
                  <input type="text" id="onboard-droppoint" class="onboard-input" placeholder="cth: Booth Taman Pinang B-2">
                </div>
                <div class="onboard-field">
                  <label for="onboard-specialty">Spesialisasi Sarapan</label>
                  <input type="text" id="onboard-specialty" class="onboard-input" placeholder="cth: Nasi Pecel Madiun &amp; Tempe">
                </div>
              </div>
            </div>

            <!-- Step 2: Akun Login & Settlement -->
            <div class="onboard-step-box">
              <div class="onboard-step-title"><span>2</span> Akun Login &amp; Rekening Bank</div>
              <div class="onboard-fields">
                <div class="onboard-field">
                  <label for="onboard-email">Email Login Mitra *</label>
                  <input type="email" id="onboard-email" class="onboard-input" placeholder="cth: pecel.butin@mitra.bekalgo.id" required>
                </div>
                <div class="onboard-field">
                  <label for="onboard-password">Kata Sandi Awal *</label>
                  <input type="text" id="onboard-password" class="onboard-input" value="mitra123" required>
                </div>
                <div class="onboard-field">
                  <label for="onboard-bank">Rekening Pencairan Settlement</label>
                  <input type="text" id="onboard-bank" class="onboard-input" placeholder="cth: BCA 018-555-7788 a/n Tin Kartini">
                </div>
                <div class="onboard-checklist">
                  <div style="font-size:0.78rem; font-weight:800; color:var(--text-main); margin-bottom:6px;">Checklist Kesiapan Mitra:</div>
                  <label><input type="checkbox" checked required> Verifikasi Higienitas Dapur &amp; Kemasan Food-Grade</label>
                  <label><input type="checkbox" checked required> Uji Kesiapan Scanner QR Drop &amp; Go</label>
                  <label><input type="checkbox" checked disabled> Auto-Aktif Voucher Cashback Rp5.000 (0 Transaksi)</label>
                </div>
              </div>
            </div>

            <!-- Step 3: Menu Pertama -->
            <div class="onboard-step-box">
              <div class="onboard-step-title"><span>3</span> Katalog Menu Pertama</div>
              <div class="onboard-fields">
                <div class="onboard-field">
                  <label for="onboard-menu-name">Nama Menu Pre-Order H-1 *</label>
                  <input type="text" id="onboard-menu-name" class="onboard-input" placeholder="cth: Nasi Pecel Ayam Suwir + Telur" required>
                </div>
                <div class="onboard-field">
                  <label for="onboard-menu-category">Kategori Menu</label>
                  <select id="onboard-menu-category" class="onboard-input">
                    <option value="Nasi Tradisional">Nasi Tradisional</option>
                    <option value="Roti & Susu">Roti &amp; Susu</option>
                    <option value="Bubur Sehat">Bubur Sehat</option>
                    <option value="Bento Sehat">Bento Sehat</option>
                    <option value="Pelengkap">Pelengkap</option>
                  </select>
                </div>
                <div class="onboard-field-row">
                  <div class="onboard-field">
                    <label for="onboard-menu-price">Harga (Rp) *</label>
                    <input type="number" id="onboard-menu-price" class="onboard-input" value="15000" min="5000" step="500" required>
                  </div>
                  <div class="onboard-field">
                    <label for="onboard-menu-quota">Kuota H-1</label>
                    <input type="number" id="onboard-menu-quota" class="onboard-input" value="30" min="5" max="150">
                  </div>
                </div>
                <div class="onboard-field-row">
                  <div class="onboard-field">
                    <label for="onboard-menu-calories">Kalori</label>
                    <input type="text" id="onboard-menu-calories" class="onboard-input" value="400 kkal">
                  </div>
                  <div class="onboard-field">
                    <label for="onboard-menu-protein">Protein</label>
                    <input type="text" id="onboard-menu-protein" class="onboard-input" value="16g">
                  </div>
                </div>
                <button type="submit" class="btn btn-primary" style="width:100%; margin-top:6px;">
                  ✅ Aktifkan &amp; Onboard Tenant Baru
                </button>
              </div>
            </div>
          </div>
        </form>

        <!-- Newly Onboarded Tenants Summary -->
        <div class="onboarded-list-box">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <strong style="font-size:0.9rem;">📋 Mitra Baru Ter-onboard (${onboarded.length})</strong>
            <span style="font-size:0.78rem; color:var(--text-muted);">Akun di bawah langsung aktif di portal <code>login-mitra.html</code> &amp; katalog Pelanggan.</span>
          </div>
          ${onboarded.length === 0 ? `
            <div style="font-size:0.82rem; color:var(--text-muted);">
              Belum ada tenant baru yang ditambahkan pada sesi ini. Gunakan tombol <strong>Isi Contoh Tenant Baru</strong> atau isi form di atas.
            </div>
          ` : `
            <div class="onboarded-cards">
              ${onboarded.map(acc => `
                <div class="onboarded-mini-card">
                  <div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                      <strong>${acc.name}</strong>
                      <span class="tag tag-success">${acc.merchantId}</span>
                      <span class="tag tag-warning">🎁 Voucher Rp5.000 Aktif</span>
                    </div>
                    <div style="font-size:0.77rem; color:var(--text-muted); margin-top:2px;">${acc.subtitle}</div>
                    <div style="font-size:0.77rem; margin-top:4px;">
                      📧 <code>${acc.email}</code> &bull; 🔑 <code>${acc.password}</code>
                    </div>
                  </div>
                  <button type="button" class="btn btn-sm btn-outline" onclick="window.bekalAuth.logout('login-mitra.html')">
                    Uji Login Mitra &rarr;
                  </button>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </section>
    `;
  }

  scrollToOnboarding() {
    const el = document.getElementById('admin-onboarding-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const firstInput = document.getElementById('onboard-name');
      if (firstInput) setTimeout(() => firstInput.focus(), 300);
    }
  }

  fillOnboardingSample() {
    const state = window.bekalStore.getState();
    const count = (state.onboardedMerchantAccounts || []).length;
    const suffix = count === 0 ? '' : String(count + 1);

    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val;
    };

    setVal('onboard-name', count === 0 ? 'Warung Nasi Pecel Bu Tin' : `Dapur Sarapan Berkah ${suffix}`);
    setVal('onboard-owner', count === 0 ? 'Ibu Tin Kartini' : `Ibu Ratna ${suffix}`);
    setVal('onboard-phone', '0812-5544-3322');
    setVal('onboard-capacity', '45');
    setVal('onboard-route', 'ROUTE_A');
    setVal('onboard-droppoint', 'Booth Drop & Go Taman Pinang B-2');
    setVal('onboard-specialty', 'Nasi Pecel Madiun & Ayam Suwir Sehat');
    setVal('onboard-email', count === 0 ? 'pecel.butin@mitra.bekalgo.id' : `mitra.baru${suffix}@mitra.bekalgo.id`);
    setVal('onboard-password', 'mitra123');
    setVal('onboard-bank', 'BCA 018-555-7788 a/n Tin Kartini');
    setVal('onboard-menu-name', count === 0 ? 'Nasi Pecel Komplit Ayam Suwir + Telur' : `Paket Nasi Kuning Sehat ${suffix}`);
    setVal('onboard-menu-category', 'Nasi Tradisional');
    setVal('onboard-menu-price', '15000');
    setVal('onboard-menu-quota', '30');
    setVal('onboard-menu-calories', '400 kkal');
    setVal('onboard-menu-protein', '16g');

    const errBox = document.getElementById('onboarding-error');
    if (errBox) errBox.style.display = 'none';
  }

  submitTenantOnboarding(event) {
    if (event) event.preventDefault();
    const getVal = id => {
      const el = document.getElementById(id);
      return el ? el.value : '';
    };

    const payload = {
      name: getVal('onboard-name'),
      owner: getVal('onboard-owner'),
      phone: getVal('onboard-phone'),
      prepCapacityDaily: getVal('onboard-capacity'),
      routeId: getVal('onboard-route'),
      dropPointName: getVal('onboard-droppoint'),
      specialty: getVal('onboard-specialty'),
      email: getVal('onboard-email'),
      password: getVal('onboard-password'),
      bankInfo: getVal('onboard-bank'),
      menuName: getVal('onboard-menu-name'),
      menuCategory: getVal('onboard-menu-category'),
      menuPrice: getVal('onboard-menu-price'),
      menuQuota: getVal('onboard-menu-quota'),
      menuCalories: getVal('onboard-menu-calories'),
      menuProtein: getVal('onboard-menu-protein')
    };

    const res = window.bekalStore.onboardNewTenant(payload);
    const errBox = document.getElementById('onboarding-error');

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
        `🆕 Tenant ${res.tenant.name} (${res.tenant.id}) Aktif!`,
        `Akun login ${res.account.email} & Voucher Cashback Rp5.000 transaksi pertama otomatis diaktifkan.`,
        'voucher'
      );
    }
    if (window.app) {
      window.app.showToast(`Onboarding berhasil! ${res.tenant.name} siap berjualan.`, 'success');
    }

    this.render();
    if (window.customerCtrl) window.customerCtrl.render();
    if (window.merchantCtrl) window.merchantCtrl.render();
  }

  toggleSimulation(isPostCutoff) {
    window.bekalStore.toggleSimulationCutoff(isPostCutoff);
    this.render();
    if (window.customerCtrl) window.customerCtrl.setupCountdown();
    window.app.updateSimRibbon();
    window.app.showToast(
      isPostCutoff 
        ? 'Cut-off diaktifkan! Pemesanan esok pagi sekarang DITUTUP (Post 21:00).' 
        : 'Pre-order dibuka kembali! Pelanggan dapat memesan makanan (Pre 21:00).', 
      isPostCutoff ? 'warning' : 'success'
    );
  }

  exportSchoolManifest() {
    window.soundFx.playSuccess();
    window.app.showToast('Manifest kurir sekolah berhasil diekspor (Format Siap Kirim Satpam).', 'success');
  }
}

window.adminCtrl = new AdminController();
