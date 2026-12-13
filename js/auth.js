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
  getMerchantAccountsMerged() {
    const baseMerchants = TRIAL_ACCOUNTS.merchant || [];
    const dynamicMerchants = (window.bekalStore && window.bekalStore.getState().onboardedMerchantAccounts) || [];
    return [...baseMerchants, ...dynamicMerchants];
  }

  getTrialAccounts(role) {
    if (role === 'merchant') return this.getMerchantAccountsMerged();
    if (role) return TRIAL_ACCOUNTS[role] || [];
    return {
      customer: TRIAL_ACCOUNTS.customer,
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
      return {
        ok: false,
        error: 'Email tidak terdaftar. Gunakan salah satu email percobaan yang tersedia di bawah form.'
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
}

window.bekalAuth = new BekalGoAuth();
