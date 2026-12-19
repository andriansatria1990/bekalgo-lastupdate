/**
 * Bekal Go - Authentication & Role-Based Session Manager
 * Separate login pages & trial accounts for:
 *   1. Pelanggan (Orang Tua Siswa)
 *   2. Mitra Tenant (UMKM Sarapan)
 *   3. Platform Admin (Operator Bekal Go)
 */

const AUTH_SESSION_KEY = 'BEKAL_GO_AUTH_SESSION_V1';

const TRIAL_ACCOUNTS = {
  customer: [
    {
      id: 'user_sari',
      role: 'customer',
      email: 'sari.rahayu@bekalgo.id',
      password: 'password123',
      name: 'Ibu Sari Rahayu',
      subtitle: 'Orang Tua dari Kenzo (Kelas 3B • SD Al-Falah)',
      badge: 'Pelanggan Aktif'
    },
    {
      id: 'user_ahmad',
      role: 'customer',
      email: 'ahmad.fauzi@bekalgo.id',
      password: 'password123',
      name: 'Bpk. Ahmad Fauzi',
      subtitle: 'Orang Tua dari Nadia (Kelas 5A • SD Al-Falah)',
      badge: 'Bulk School'
    }
  ],
  merchant: [
    {
      id: 'merchant_t01',
      role: 'merchant',
      merchantId: 'T01',
      email: 'dapur.bunanik@mitra.bekalgo.id',
      password: 'mitra123',
      name: 'Dapur Bu Nanik',
      subtitle: 'Ibu Hj. Nanik S. • Booth Taman Pinang A-1',
      badge: 'Koridor 1'
    },
    {
      id: 'merchant_t02',
      role: 'merchant',
      merchantId: 'T02',
      email: 'masdwi.rotibakar@mitra.bekalgo.id',
      password: 'mitra123',
      name: 'Mas Dwi Roti Bakar & Susu Murni',
      subtitle: 'Dwi Prasetyo • Shelter Jl. Pahlawan No. 42',
      badge: 'Koridor 1'
    },
    {
      id: 'merchant_t03',
      role: 'merchant',
      merchantId: 'T03',
      email: 'bubur.barokah@mitra.bekalgo.id',
      password: 'mitra123',
      name: 'Bubur Ayam Cianjur Barokah',
      subtitle: 'Pak Mamat Barokah • Booth Kahuripan B-3',
      badge: 'Koridor 2'
    },
    {
      id: 'merchant_t04',
      role: 'merchant',
      merchantId: 'T04',
      email: 'bento.cilik@mitra.bekalgo.id',
      password: 'mitra123',
      name: 'Bento Sehat Cilik (Kids Nutrition)',
      subtitle: 'dr. Anita • Booth Buduran Square No. 5',
      badge: 'Koridor 3'
    }
  ],
  admin: [
    {
      id: 'admin_super',
      role: 'admin',
      email: 'admin.sidoarjo@platform.bekalgo.id',
      password: 'admin123',
      name: 'Rendra Pratama',
      subtitle: 'Super Admin Platform • Wilayah Sidoarjo',
      badge: 'Master Control'
    },
    {
      id: 'admin_ops',
      role: 'admin',
      email: 'ops.koridor@platform.bekalgo.id',
      password: 'admin123',
      name: 'Dian Kusuma',
      subtitle: 'Koordinator Koridor & Logistik Bulk Drop-Off',
      badge: 'Operasional'
    }
  ]
};

const ROLE_META = {
  customer: {
    label: 'Pelanggan (Orang Tua)',
    loginPage: 'login-pelanggan.html',
    icon: '👨‍👩‍👧'
  },
  merchant: {
    label: 'Mitra Tenant (UMKM)',
    loginPage: 'login-mitra.html',
    icon: '🍳'
  },
  admin: {
    label: 'Platform Admin',
    loginPage: 'login-admin.html',
    icon: '🛡️'
  }
};

class BekalGoAuth {
  getCustomerAccountsMerged() {
    const baseCustomers = TRIAL_ACCOUNTS.customer || [];
    const dynamicCustomers = (window.bekalStore && window.bekalStore.getState().onboardedCustomerAccounts) || [];
    return [...baseCustomers, ...dynamicCustomers];
  }

  getMerchantAccountsMerged() {
    const baseMerchants = TRIAL_ACCOUNTS.merchant || [];
    const dynamicMerchants = (window.bekalStore && window.bekalStore.getState().onboardedMerchantAccounts) || [];
    return [...baseMerchants, ...dynamicMerchants];
  }

  getTrialAccounts(role) {
    if (role === 'customer') return this.getCustomerAccountsMerged();
    if (role === 'merchant') return this.getMerchantAccountsMerged();
    if (role) return TRIAL_ACCOUNTS[role] || [];
    return {
      customer: this.getCustomerAccountsMerged(),
      merchant: this.getMerchantAccountsMerged(),
      admin: TRIAL_ACCOUNTS.admin
    };
  }

  getRoleMeta(role) {
    return ROLE_META[role] || null;
  }

  getSession() {
    try {
      const raw = localStorage.getItem(AUTH_SESSION_KEY);
      if (!raw) return null;
      const session = JSON.parse(raw);
      if (!session || !session.role || !session.email) return null;
      return session;
    } catch (e) {
      return null;
    }
  }

  findAccountByEmail(email) {
    const normalized = (email || '').trim().toLowerCase();
    const merged = this.getTrialAccounts();
    for (const roleKey of Object.keys(merged)) {
      const match = merged[roleKey].find(acc => acc.email.toLowerCase() === normalized);
      if (match) return match;
    }
    return null;
  }

  login(expectedRole, email, password) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPassword = (password || '').trim();

    if (!cleanEmail || !cleanPassword) {
      return {
        ok: false,
        error: 'Email dan kata sandi wajib diisi.'
      };
    }

    const account = this.findAccountByEmail(cleanEmail);
    if (!account) {
      if (expectedRole === 'customer' && window.bekalStore && window.bekalStore.getCustomerApplicationByEmail) {
        const custApp = window.bekalStore.getCustomerApplicationByEmail(cleanEmail);
        if (custApp && custApp.status === 'PENDING_VERIFICATION') {
          return {
            ok: false,
            error: `Pendaftaran akun "${custApp.name}" (${custApp.id}) masih MENUNGGU VERIFIKASI Platform Admin. Silakan pantau status pendaftaran atau tunggu persetujuan sebelum login.`,
            statusLink: 'register-pelanggan.html#cek-status',
            statusLinkLabel: 'Cek Status Verifikasi →'
          };
        }
        if (custApp && custApp.status === 'REJECTED') {
          return {
            ok: false,
            error: `Pengajuan akun "${custApp.name}" (${custApp.id}) DITOLAK oleh Platform Admin. Alasan: ${custApp.reviewNote || 'Data belum lengkap.'} Silakan perbaiki data dan ajukan ulang.`,
            statusLink: 'register-pelanggan.html',
            statusLinkLabel: 'Ajukan Ulang Registrasi →'
          };
        }
      }
      if (expectedRole === 'merchant' && window.bekalStore && window.bekalStore.getTenantApplicationByEmail) {
        const app = window.bekalStore.getTenantApplicationByEmail(cleanEmail);
        if (app && app.status === 'PENDING_VERIFICATION') {
          return {
            ok: false,
            error: `Pendaftaran gerai "${app.name}" (${app.id}) masih MENUNGGU VERIFIKASI Platform Admin. Silakan pantau status pendaftaran atau tunggu persetujuan sebelum login.`,
            statusLink: 'register-mitra.html#cek-status',
            statusLinkLabel: 'Cek Status Verifikasi →'
          };
        }
        if (app && app.status === 'REJECTED') {
          return {
            ok: false,
            error: `Pengajuan gerai "${app.name}" (${app.id}) DITOLAK oleh Platform Admin. Alasan: ${app.reviewNote || 'Data belum lengkap.'} Silakan perbaiki data dan ajukan ulang.`,
            statusLink: 'register-mitra.html',
            statusLinkLabel: 'Ajukan Ulang Registrasi →'
          };
        }
      }
      return {
        ok: false,
        error: expectedRole === 'merchant'
          ? 'Email belum terdaftar sebagai mitra aktif. Gunakan email percobaan di bawah atau daftar mandiri sebagai mitra baru.'
          : expectedRole === 'customer'
            ? 'Email belum terdaftar sebagai pelanggan aktif. Gunakan email percobaan di bawah atau daftar mandiri sebagai pelanggan baru.'
            : 'Email tidak terdaftar. Gunakan salah satu email percobaan yang tersedia di bawah form.'
      };
    }

    if (account.role !== expectedRole) {
      const targetMeta = ROLE_META[account.role];
      return {
        ok: false,
        error: `Email ${account.email} terdaftar sebagai ${targetMeta.label}, bukan ${ROLE_META[expectedRole].label}. Silakan masuk lewat halaman login ${targetMeta.label}.`,
        wrongRolePage: targetMeta.loginPage,
        wrongRoleLabel: targetMeta.label
      };
    }

    if (account.password !== cleanPassword) {
      return {
        ok: false,
        error: 'Kata sandi salah. Periksa kembali kata sandi akun percobaan Anda.'
      };
    }

    const session = {
      userId: account.id,
      role: account.role,
      merchantId: account.merchantId || null,
      email: account.email,
      name: account.name,
      subtitle: account.subtitle,
      loggedInAt: new Date().toISOString()
    };

    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));

    if (window.bekalStore) {
      window.bekalStore.syncAuthenticatedUser(session);
    }

    return { ok: true, session };
  }

  logout(redirectUrl = 'index.html') {
    localStorage.removeItem(AUTH_SESSION_KEY);
    window.location.href = redirectUrl;
  }

  initLoginPage(expectedRole) {
    const form = document.getElementById('login-form');
    const emailInput = document.getElementById('login-email');
    const passwordInput = document.getElementById('login-password');
    const errorBox = document.getElementById('login-error');
    const toggleBtn = document.getElementById('toggle-password-btn');
    const activeSessionBanner = document.getElementById('active-session-banner');

    // Show notice if user already has an active session for this role
    const currentSession = this.getSession();
    if (currentSession && activeSessionBanner) {
      const meta = ROLE_META[currentSession.role];
      activeSessionBanner.style.display = 'flex';
      activeSessionBanner.innerHTML = `
        <div>
          <strong>Sesi Aktif:</strong> ${meta.icon} ${currentSession.name} (<code>${currentSession.email}</code>)
        </div>
        <div style="display:flex; gap:8px;">
          <a href="index.html" class="btn-banner-go">Buka Dashboard &rarr;</a>
        </div>
      `;
    }

    // Password visibility toggle
    if (toggleBtn && passwordInput) {
      toggleBtn.addEventListener('click', () => {
        const isPassword = passwordInput.type === 'password';
        passwordInput.type = isPassword ? 'text' : 'password';
        toggleBtn.textContent = isPassword ? '🙈 Sembunyikan' : '👁️ Lihat';
      });
    }

    // Form submit
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (errorBox) {
          errorBox.style.display = 'none';
          errorBox.innerHTML = '';
        }

        const res = this.login(expectedRole, emailInput.value, passwordInput.value);
        if (!res.ok) {
          if (errorBox) {
            errorBox.style.display = 'block';
            errorBox.innerHTML = `
              <div>⚠️ ${res.error}</div>
              ${res.wrongRolePage ? `<div style="margin-top:8px;"><a href="${res.wrongRolePage}" class="error-redirect-link">Pindah ke Login ${res.wrongRoleLabel} &rarr;</a></div>` : ''}
              ${res.statusLink ? `<div style="margin-top:8px;"><a href="${res.statusLink}" class="error-redirect-link">${res.statusLinkLabel}</a></div>` : ''}
            `;
          }
          return;
        }

        // Brief visual feedback then redirect to main dashboard
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = '✓ Berhasil Masuk! Mengalihkan...';
        }
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 350);
      });
    }

    // Render trial accounts helper cards
    this.renderTrialCards(expectedRole, emailInput, passwordInput, form);
  }

  renderTrialCards(expectedRole, emailInput, passwordInput, form) {
    const container = document.getElementById('trial-accounts-list');
    if (!container) return;

    const accounts = this.getTrialAccounts(expectedRole);
    container.innerHTML = accounts.map(acc => `
      <div class="trial-account-card">
        <div class="trial-account-info">
          <div class="trial-name-row">
            <strong>${acc.name}</strong>
            <span class="trial-badge">${acc.badge}</span>
          </div>
          <div class="trial-sub">${acc.subtitle}</div>
          <div class="trial-creds">
            <span>📧 <code>${acc.email}</code></span>
            <span>🔑 <code>${acc.password}</code></span>
          </div>
        </div>
        <div class="trial-actions">
          <button type="button" class="btn-trial-fill" data-email="${acc.email}" data-pass="${acc.password}">
            Isi Form
          </button>
          <button type="button" class="btn-trial-instant" data-email="${acc.email}" data-pass="${acc.password}">
            Masuk Instan &rarr;
          </button>
        </div>
      </div>
    `).join('');

    container.querySelectorAll('.btn-trial-fill').forEach(btn => {
      btn.addEventListener('click', () => {
        if (emailInput) emailInput.value = btn.getAttribute('data-email');
        if (passwordInput) passwordInput.value = btn.getAttribute('data-pass');
        const errorBox = document.getElementById('login-error');
        if (errorBox) errorBox.style.display = 'none';
        if (emailInput) emailInput.focus();
      });
    });

    container.querySelectorAll('.btn-trial-instant').forEach(btn => {
      btn.addEventListener('click', () => {
        if (emailInput) emailInput.value = btn.getAttribute('data-email');
        if (passwordInput) passwordInput.value = btn.getAttribute('data-pass');
        if (form) {
          form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        }
      });
    });
  }

  escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  initTenantRegisterPage() {
    const state = window.bekalStore ? window.bekalStore.getState() : { routes: [], tenantApplications: [] };
    const routeSelect = document.getElementById('reg-route');
    if (routeSelect && Array.isArray(state.routes)) {
      routeSelect.innerHTML = state.routes.map(r => `<option value="${this.escapeHtml(r.id)}">${this.escapeHtml(r.name)}</option>`).join('');
    }

    const passInput = document.getElementById('reg-password');
    const toggleBtn = document.getElementById('reg-toggle-password');
    if (toggleBtn && passInput) {
      toggleBtn.addEventListener('click', () => {
        const isPass = passInput.type === 'password';
        passInput.type = isPass ? 'text' : 'password';
        toggleBtn.textContent = isPass ? '🙈 Sembunyikan' : '👁️ Lihat';
      });
    }

    const sampleBtn = document.getElementById('btn-reg-fill-sample');
    if (sampleBtn) {
      sampleBtn.addEventListener('click', () => this.fillTenantRegisterSample());
    }

    const form = document.getElementById('tenant-register-form');
    const errBox = document.getElementById('reg-error');
    const successBox = document.getElementById('reg-success-panel');
    const formWrap = document.getElementById('reg-form-wrap');

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (errBox) {
          errBox.style.display = 'none';
          errBox.textContent = '';
        }

        const getVal = id => {
          const el = document.getElementById(id);
          return el ? el.value : '';
        };
        const getChecked = id => {
          const el = document.getElementById(id);
          return !!(el && el.checked);
        };

        const password = getVal('reg-password').trim();
        const passwordConfirm = getVal('reg-password-confirm').trim();
        if (password !== passwordConfirm) {
          if (errBox) {
            errBox.style.display = 'block';
            errBox.textContent = '⚠️ Konfirmasi kata sandi tidak cocok.';
          }
          return;
        }

        const payload = {
          name: getVal('reg-name'),
          owner: getVal('reg-owner'),
          phone: getVal('reg-phone'),
          prepCapacityDaily: getVal('reg-capacity'),
          routeId: getVal('reg-route'),
          dropPointName: getVal('reg-droppoint'),
          specialty: getVal('reg-specialty'),
          email: getVal('reg-email'),
          password,
          bankInfo: getVal('reg-bank'),
          hygieneDeclared: getChecked('reg-hygiene'),
          qrScannerReady: getChecked('reg-qr-ready'),
          menuName: getVal('reg-menu-name'),
          menuCategory: getVal('reg-menu-category'),
          menuPrice: getVal('reg-menu-price'),
          menuQuota: getVal('reg-menu-quota'),
          menuCalories: getVal('reg-menu-calories'),
          menuProtein: getVal('reg-menu-protein'),
          menuDesc: getVal('reg-menu-desc')
        };

        const res = window.bekalStore.submitTenantRegistration(payload);
        if (!res.ok) {
          if (errBox) {
            errBox.style.display = 'block';
            errBox.textContent = '⚠️ ' + res.error;
          }
          return;
        }

        const app = res.application;
        if (formWrap) formWrap.style.display = 'none';
        if (successBox) {
          successBox.style.display = 'block';
          successBox.innerHTML = `
            <div class="reg-success-icon">📨</div>
            <h3>Pengajuan Registrasi Berhasil Dikirim!</h3>
            <p>
              Terima kasih, <strong>${this.escapeHtml(app.owner)}</strong>. Data gerai
              <strong>${this.escapeHtml(app.name)}</strong> telah masuk ke antrean verifikasi
              <strong>Platform Admin Bekal Go</strong>.
            </p>
            <div class="reg-receipt">
              <div><span>Nomor Pengajuan</span><strong><code>${this.escapeHtml(app.id)}</code></strong></div>
              <div><span>Status Saat Ini</span><span class="reg-status-pill pending">⏳ Menunggu Verifikasi Admin</span></div>
              <div><span>Email Login</span><code>${this.escapeHtml(app.email)}</code></div>
              <div><span>Waktu Pengajuan</span><span>${this.escapeHtml(app.submittedAtLabel)}</span></div>
              <div><span>Menu Pertama</span><span>${this.escapeHtml(app.menuName)} (Rp${app.menuPrice.toLocaleString('id-ID')})</span></div>
            </div>
            <div class="reg-success-note">
              ℹ️ Akun Anda belum dapat digunakan untuk login dan menu belum tampil di katalog pelanggan hingga Platform Admin menyetujui pengajuan ini.
            </div>
            <div class="reg-success-actions">
              <button type="button" class="btn-auth-outline" id="btn-reg-new-another">Daftar Gerai Lain</button>
              <a href="login-mitra.html" class="btn-auth-outline">Ke Login Mitra</a>
              <a href="login-admin.html" class="btn-auth-submit" style="text-align:center; text-decoration:none; width:auto;">Uji Verifikasi di Admin &rarr;</a>
            </div>
          `;
          const anotherBtn = document.getElementById('btn-reg-new-another');
          if (anotherBtn) {
            anotherBtn.addEventListener('click', () => {
              form.reset();
              successBox.style.display = 'none';
              if (formWrap) formWrap.style.display = 'block';
            });
          }
          successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        const statusInput = document.getElementById('status-check-email');
        if (statusInput) statusInput.value = app.email;
        this.renderRegistrationStatusList(app.email);
      });
    }

    const statusForm = document.getElementById('status-check-form');
    if (statusForm) {
      statusForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailVal = (document.getElementById('status-check-email')?.value || '').trim();
        this.renderRegistrationStatusList(emailVal);
      });
    }

    this.renderRegistrationStatusList('');
  }

  fillTenantRegisterSample() {
    const samples = [
      {
        name: 'Soto Ayam Lamongan Cak Budi',
        owner: 'Budi Santoso',
        phone: '0813-4455-6677',
        capacity: '40',
        route: 'ROUTE_B',
        droppoint: 'Booth Drop & Go Kahuripan C-1',
        specialty: 'Soto Ayam Kuah Bening & Telur Rebus',
        email: 'soto.cakbudi@mitra.bekalgo.id',
        bank: 'Mandiri 141-00-8877665 a/n Budi Santoso',
        menuName: 'Soto Ayam Kuah Hangat + Telur & Nasi',
        menuCategory: 'Bubur Sehat',
        menuPrice: '16000',
        menuQuota: '30',
        menuCalories: '370 kkal',
        menuProtein: '18g',
        menuDesc: 'Kuah soto kaldu ayam kampung segar, suwiran dada ayam, bihun, telur rebus, tanpa MSG berlebih.'
      },
      {
        name: 'Dapur Gado-Gado Mbak Rina',
        owner: 'Rina Kusumawati',
        phone: '0856-7788-9900',
        capacity: '35',
        route: 'ROUTE_C',
        droppoint: 'Booth Drop & Go Buduran Blok D-4',
        specialty: 'Gado-Gado Sehat & Lontong Sayur',
        email: 'gadogado.mbakrina@mitra.bekalgo.id',
        bank: 'BRI 001-223-445566 a/n Rina Kusumawati',
        menuName: 'Paket Lontong Sayur Telur & Tempe Bacem',
        menuCategory: 'Nasi Tradisional',
        menuPrice: '15000',
        menuQuota: '25',
        menuCalories: '385 kkal',
        menuProtein: '15g',
        menuDesc: 'Sayuran rebus segar, lontong lembut, telur rebus, tempe bacem manis, dan bumbu kacang tidak pedas.'
      },
      {
        name: 'Onigiri & Susu Ceria Mama Dita',
        owner: 'Dita Permatasari',
        phone: '0811-3344-5566',
        capacity: '50',
        route: 'ROUTE_A',
        droppoint: 'Shelter Drop & Go Taman Pinang D-2',
        specialty: 'Onigiri Karakter & Susu Kedelai',
        email: 'onigiri.mamadita@mitra.bekalgo.id',
        bank: 'BCA 018-990-1122 a/n Dita Permatasari',
        menuName: 'Paket 2 Onigiri Ayam Teriyaki + Susu UHT',
        menuCategory: 'Bento Sehat',
        menuPrice: '19000',
        menuQuota: '35',
        menuCalories: '410 kkal',
        menuProtein: '17g',
        menuDesc: 'Nasi pulen dibentuk segitiga dengan isian ayam teriyaki manis gurih & balutan nori renyah.'
      }
    ];

    // Pick first sample email that isn't already registered/pending; fallback to timestamped email
    let chosen = samples.find(s => {
      const active = this.findAccountByEmail(s.email);
      const app = window.bekalStore && window.bekalStore.getTenantApplicationByEmail(s.email);
      return !active && !(app && app.status !== 'REJECTED');
    });

    if (!chosen) {
      const rand = Math.floor(100 + Math.random() * 899);
      chosen = {
        ...samples[0],
        name: `Dapur Sarapan Berkah ${rand}`,
        email: `mitra.baru${rand}@mitra.bekalgo.id`
      };
    }

    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val;
    };

    setVal('reg-name', chosen.name);
    setVal('reg-owner', chosen.owner);
    setVal('reg-phone', chosen.phone);
    setVal('reg-capacity', chosen.capacity);
    setVal('reg-route', chosen.route);
    setVal('reg-droppoint', chosen.droppoint);
    setVal('reg-specialty', chosen.specialty);
    setVal('reg-email', chosen.email);
    setVal('reg-password', 'mitra123');
    setVal('reg-password-confirm', 'mitra123');
    setVal('reg-bank', chosen.bank);
    setVal('reg-menu-name', chosen.menuName);
    setVal('reg-menu-category', chosen.menuCategory);
    setVal('reg-menu-price', chosen.menuPrice);
    setVal('reg-menu-quota', chosen.menuQuota);
    setVal('reg-menu-calories', chosen.menuCalories);
    setVal('reg-menu-protein', chosen.menuProtein);
    setVal('reg-menu-desc', chosen.menuDesc);

    const h = document.getElementById('reg-hygiene');
    const q = document.getElementById('reg-qr-ready');
    if (h) h.checked = true;
    if (q) q.checked = true;

    const errBox = document.getElementById('reg-error');
    if (errBox) errBox.style.display = 'none';
  }

  renderRegistrationStatusList(filterEmail = '') {
    const container = document.getElementById('status-check-results');
    if (!container || !window.bekalStore) return;

    const apps = window.bekalStore.getState().tenantApplications || [];
    const query = (filterEmail || '').trim().toLowerCase();
    const filtered = query
      ? apps.filter(a => (a.email || '').toLowerCase().includes(query) || (a.id || '').toLowerCase().includes(query) || (a.name || '').toLowerCase().includes(query))
      : apps;

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="reg-status-empty">
          ${query
            ? `Tidak ditemukan pengajuan untuk <code>${this.escapeHtml(query)}</code>.`
            : 'Belum ada riwayat pengajuan registrasi tenant.'}
        </div>
      `;
      return;
    }

    const statusMeta = {
      PENDING_VERIFICATION: { label: '⏳ Menunggu Verifikasi', cls: 'pending' },
      APPROVED: { label: '✅ Disetujui & Aktif', cls: 'approved' },
      REJECTED: { label: '❌ Ditolak', cls: 'rejected' }
    };

    container.innerHTML = filtered.map(app => {
      const meta = statusMeta[app.status] || statusMeta.PENDING_VERIFICATION;
      return `
        <div class="reg-status-item ${meta.cls}">
          <div class="reg-status-top">
            <div>
              <strong>${this.escapeHtml(app.name)}</strong>
              <span class="reg-app-id">${this.escapeHtml(app.id)}</span>
            </div>
            <span class="reg-status-pill ${meta.cls}">${meta.label}</span>
          </div>
          <div class="reg-status-meta">
            <span>📧 <code>${this.escapeHtml(app.email)}</code></span>
            <span>🕒 Diajukan: ${this.escapeHtml(app.submittedAtLabel || '-')}</span>
            ${app.approvedTenantId ? `<span>🏷️ ID Mitra: <strong>${this.escapeHtml(app.approvedTenantId)}</strong></span>` : ''}
          </div>
          ${app.reviewNote ? `
            <div class="reg-status-note">
              <strong>Catatan Admin (${this.escapeHtml(app.reviewedBy || 'Platform Admin')} • ${this.escapeHtml(app.reviewedAtLabel || '-')}):</strong>
              ${this.escapeHtml(app.reviewNote)}
            </div>
          ` : ''}
          ${app.status === 'APPROVED' ? `
            <div style="margin-top:8px;">
              <a href="login-mitra.html" class="error-redirect-link" style="color:#047857;">Masuk ke Portal Mitra Tenant &rarr;</a>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  initCustomerRegisterPage() {
    const state = window.bekalStore ? window.bekalStore.getState() : { schools: [], customerApplications: [] };
    const schoolSelect = document.getElementById('cust-school');
    if (schoolSelect && Array.isArray(state.schools)) {
      schoolSelect.innerHTML = state.schools.map(sc => {
        const modeNote = sc.bulkDropSupported ? 'Drop & Go + Bulk Sekolah' : 'Drop & Go Drive-Thru';
        return `<option value="${this.escapeHtml(sc.id)}">${this.escapeHtml(sc.name)} (${modeNote})</option>`;
      }).join('');
    }

    const passInput = document.getElementById('cust-password');
    const toggleBtn = document.getElementById('cust-toggle-password');
    if (toggleBtn && passInput) {
      toggleBtn.addEventListener('click', () => {
        const isPass = passInput.type === 'password';
        passInput.type = isPass ? 'text' : 'password';
        toggleBtn.textContent = isPass ? '🙈 Sembunyikan' : '👁️ Lihat';
      });
    }

    const sampleBtn = document.getElementById('btn-cust-fill-sample');
    if (sampleBtn) {
      sampleBtn.addEventListener('click', () => this.fillCustomerRegisterSample());
    }

    const form = document.getElementById('customer-register-form');
    const errBox = document.getElementById('cust-reg-error');
    const successBox = document.getElementById('cust-reg-success-panel');
    const formWrap = document.getElementById('cust-reg-form-wrap');

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (errBox) {
          errBox.style.display = 'none';
          errBox.textContent = '';
        }

        const getVal = id => {
          const el = document.getElementById(id);
          return el ? el.value : '';
        };
        const getChecked = id => {
          const el = document.getElementById(id);
          return !!(el && el.checked);
        };

        const password = getVal('cust-password').trim();
        const passwordConfirm = getVal('cust-password-confirm').trim();
        if (password !== passwordConfirm) {
          if (errBox) {
            errBox.style.display = 'block';
            errBox.textContent = '⚠️ Konfirmasi kata sandi tidak cocok.';
          }
          return;
        }

        const payload = {
          name: getVal('cust-name'),
          phone: getVal('cust-phone'),
          childName: getVal('cust-child'),
          defaultSchoolId: getVal('cust-school'),
          preferredDeliveryMode: getVal('cust-delivery-mode'),
          allergyNote: getVal('cust-allergy'),
          email: getVal('cust-email'),
          password,
          termsAgreed: getChecked('cust-terms')
        };

        const res = window.bekalStore.submitCustomerRegistration(payload);
        if (!res.ok) {
          if (errBox) {
            errBox.style.display = 'block';
            errBox.textContent = '⚠️ ' + res.error;
          }
          return;
        }

        const app = res.application;
        const schoolObj = (window.bekalStore.getState().schools || []).find(s => s.id === app.defaultSchoolId);
        if (formWrap) formWrap.style.display = 'none';
        if (successBox) {
          successBox.style.display = 'block';
          successBox.innerHTML = `
            <div class="reg-success-icon">📨</div>
            <h3>Pengajuan Akun Pelanggan Berhasil Dikirim!</h3>
            <p>
              Terima kasih, <strong>${this.escapeHtml(app.name)}</strong>. Pendaftaran akun orang tua untuk
              <strong>${this.escapeHtml(app.childName)}</strong> telah masuk ke antrean verifikasi
              <strong>Platform Admin Bekal Go</strong>.
            </p>
            <div class="reg-receipt">
              <div><span>Nomor Pengajuan</span><strong><code>${this.escapeHtml(app.id)}</code></strong></div>
              <div><span>Status Saat Ini</span><span class="reg-status-pill pending">⏳ Menunggu Verifikasi Admin</span></div>
              <div><span>Email Login</span><code>${this.escapeHtml(app.email)}</code></div>
              <div><span>Sekolah Tujuan</span><span>${this.escapeHtml(schoolObj ? schoolObj.name : app.defaultSchoolId)}</span></div>
              <div><span>Waktu Pengajuan</span><span>${this.escapeHtml(app.submittedAtLabel)}</span></div>
            </div>
            <div class="reg-success-note">
              ℹ️ Akun Anda belum dapat digunakan untuk login dan memesan bekal H-1 hingga Platform Admin menyetujui pengajuan ini.
            </div>
            <div class="reg-success-actions">
              <button type="button" class="btn-auth-outline" id="btn-cust-reg-another">Daftar Akun Lain</button>
              <a href="login-pelanggan.html" class="btn-auth-outline">Ke Login Pelanggan</a>
              <a href="login-admin.html" class="btn-auth-submit" style="text-align:center; text-decoration:none; width:auto;">Uji Verifikasi di Admin &rarr;</a>
            </div>
          `;
          const anotherBtn = document.getElementById('btn-cust-reg-another');
          if (anotherBtn) {
            anotherBtn.addEventListener('click', () => {
              form.reset();
              successBox.style.display = 'none';
              if (formWrap) formWrap.style.display = 'block';
            });
          }
          successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        const statusInput = document.getElementById('cust-status-check-email');
        if (statusInput) statusInput.value = app.email;
        this.renderCustomerRegistrationStatusList(app.email);
      });
    }

    const statusForm = document.getElementById('cust-status-check-form');
    if (statusForm) {
      statusForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailVal = (document.getElementById('cust-status-check-email')?.value || '').trim();
        this.renderCustomerRegistrationStatusList(emailVal);
      });
    }

    this.renderCustomerRegistrationStatusList('');
  }

  fillCustomerRegisterSample() {
    const samples = [
      {
        name: 'Bpk. Hendra Wijaya',
        phone: '0812-7788-9900',
        childName: 'Alya (Kelas 4C)',
        schoolId: 'SCH02',
        deliveryMode: 'BULK_SCHOOL',
        allergy: 'Tidak alergi, suka menu berkuah hangat',
        email: 'hendra.wijaya@bekalgo.id'
      },
      {
        name: 'Ibu Dewi Lestari',
        phone: '0857-6655-4433',
        childName: 'Farel (Kelas 1B)',
        schoolId: 'SCH03',
        deliveryMode: 'DROP_AND_GO',
        allergy: 'Alergi udang/seafood',
        email: 'dewi.lestari@bekalgo.id'
      },
      {
        name: 'Ibu Citra Kirana',
        phone: '0811-4455-8899',
        childName: 'Nayla (Kelas 6A)',
        schoolId: 'SCH04',
        deliveryMode: 'DROP_AND_GO',
        allergy: 'Kurangi sambal / tidak pedas',
        email: 'citra.kirana@bekalgo.id'
      }
    ];

    let chosen = samples.find(s => {
      const active = this.findAccountByEmail(s.email);
      const app = window.bekalStore && window.bekalStore.getCustomerApplicationByEmail(s.email);
      return !active && !(app && app.status !== 'REJECTED');
    });

    if (!chosen) {
      const rand = Math.floor(100 + Math.random() * 899);
      chosen = {
        ...samples[0],
        name: `Ibu Orang Tua ${rand}`,
        email: `pelanggan.baru${rand}@bekalgo.id`
      };
    }

    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val;
    };

    setVal('cust-name', chosen.name);
    setVal('cust-phone', chosen.phone);
    setVal('cust-child', chosen.childName);
    setVal('cust-school', chosen.schoolId);
    setVal('cust-delivery-mode', chosen.deliveryMode);
    setVal('cust-allergy', chosen.allergy);
    setVal('cust-email', chosen.email);
    setVal('cust-password', 'password123');
    setVal('cust-password-confirm', 'password123');

    const t = document.getElementById('cust-terms');
    if (t) t.checked = true;

    const errBox = document.getElementById('cust-reg-error');
    if (errBox) errBox.style.display = 'none';
  }

  renderCustomerRegistrationStatusList(filterEmail = '') {
    const container = document.getElementById('cust-status-check-results');
    if (!container || !window.bekalStore) return;

    const state = window.bekalStore.getState();
    const apps = state.customerApplications || [];
    const schools = state.schools || [];
    const query = (filterEmail || '').trim().toLowerCase();
    const filtered = query
      ? apps.filter(a => (a.email || '').toLowerCase().includes(query) || (a.id || '').toLowerCase().includes(query) || (a.name || '').toLowerCase().includes(query) || (a.childName || '').toLowerCase().includes(query))
      : apps;

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="reg-status-empty">
          ${query
            ? `Tidak ditemukan pengajuan untuk <code>${this.escapeHtml(query)}</code>.`
            : 'Belum ada riwayat pengajuan registrasi pelanggan.'}
        </div>
      `;
      return;
    }

    const statusMeta = {
      PENDING_VERIFICATION: { label: '⏳ Menunggu Verifikasi', cls: 'pending' },
      APPROVED: { label: '✅ Disetujui & Aktif', cls: 'approved' },
      REJECTED: { label: '❌ Ditolak', cls: 'rejected' }
    };

    container.innerHTML = filtered.map(app => {
      const meta = statusMeta[app.status] || statusMeta.PENDING_VERIFICATION;
      const sc = schools.find(s => s.id === app.defaultSchoolId);
      return `
        <div class="reg-status-item ${meta.cls}">
          <div class="reg-status-top">
            <div>
              <strong>${this.escapeHtml(app.name)}</strong>
              <span class="reg-app-id">${this.escapeHtml(app.id)}</span>
            </div>
            <span class="reg-status-pill ${meta.cls}">${meta.label}</span>
          </div>
          <div class="reg-status-meta">
            <span>🎒 ${this.escapeHtml(app.childName)} &bull; ${this.escapeHtml(sc ? sc.name : app.defaultSchoolId)}</span>
            <span>📧 <code>${this.escapeHtml(app.email)}</code></span>
            <span>🕒 Diajukan: ${this.escapeHtml(app.submittedAtLabel || '-')}</span>
          </div>
          ${app.reviewNote ? `
            <div class="reg-status-note">
              <strong>Catatan Admin (${this.escapeHtml(app.reviewedBy || 'Platform Admin')} • ${this.escapeHtml(app.reviewedAtLabel || '-')}):</strong>
              ${this.escapeHtml(app.reviewNote)}
            </div>
          ` : ''}
          ${app.status === 'APPROVED' ? `
            <div style="margin-top:8px;">
              <a href="login-pelanggan.html" class="error-redirect-link" style="color:#047857;">Masuk ke Portal Pelanggan &rarr;</a>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }
}

window.bekalAuth = new BekalGoAuth();
