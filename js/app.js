/**
 * Bekal Go - Main Application Orchestrator
 * Coordinates authentication gateway & role-locked views for Customer, Merchant, and Admin
 */

class BekalGoApp {
  constructor() {
    this.currentRole = 'customer'; // 'customer' | 'merchant' | 'admin'
    this.session = null;
    this.clockTimer = null;
    this.lastObservedPostCutoff = null;
  }

  init() {
    this.session = window.bekalAuth ? window.bekalAuth.getSession() : null;

    const gatewayEl = document.getElementById('auth-gateway');
    const appShellEl = document.getElementById('app-shell');

    // If not authenticated, render the Role Login Gateway & start live WIB clock
    if (!this.session) {
      if (gatewayEl) gatewayEl.style.display = 'block';
      if (appShellEl) appShellEl.style.display = 'none';
      this.renderGatewayTrialTable();
      this.startRealtimeClock();
      return;
    }

    // Authenticated: show app shell & sync user state
    if (gatewayEl) gatewayEl.style.display = 'none';
    if (appShellEl) appShellEl.style.display = 'flex';

    window.bekalStore.syncAuthenticatedUser(this.session);
    this.currentRole = this.session.role;

    // Subscribe to store updates
    window.bekalStore.subscribe((newState) => {
      this.handleStateChange(newState);
    });

    // Initialize child controllers
    if (window.customerCtrl) window.customerCtrl.init();
    if (window.merchantCtrl) window.merchantCtrl.init();
    if (window.adminCtrl) window.adminCtrl.init();

    this.activateAuthenticatedView(this.currentRole);
    this.updateSimRibbon();
    this.startRealtimeClock();
    this.updateHeaderProfile();
  }

  renderGatewayTrialTable() {
    const tbody = document.getElementById('gateway-trial-tbody');
    if (!tbody || !window.bekalAuth) return;

    const accounts = window.bekalAuth.getTrialAccounts();
    const rows = [];

    const rolesOrder = [
      { key: 'customer', label: '👨‍👩‍👧 Pelanggan', tagClass: 'tag-success', page: 'login-pelanggan.html' },
      { key: 'merchant', label: '🍳 Mitra Tenant', tagClass: 'tag-warning', page: 'login-mitra.html' },
      { key: 'admin', label: '🛡️ Platform Admin', tagClass: 'tag-info', page: 'login-admin.html' }
    ];

    rolesOrder.forEach(r => {
      (accounts[r.key] || []).forEach(acc => {
        rows.push(`
          <tr>
            <td><span class="tag ${r.tagClass}">${r.label}</span></td>
            <td><strong>${acc.name}</strong><div style="font-size:0.74rem; color:var(--text-muted);">${acc.subtitle}</div></td>
            <td><code>${acc.email}</code></td>
            <td><code>${acc.password}</code></td>
            <td><a href="${r.page}" style="font-weight:700; color:var(--primary-dark); text-decoration:none;">Masuk &rarr;</a></td>
          </tr>
        `);
      });
    });

    const pendingCustApps = ((window.bekalStore && window.bekalStore.getState().customerApplications) || [])
      .filter(a => a.status === 'PENDING_VERIFICATION');
    pendingCustApps.forEach(app => {
      rows.push(`
        <tr style="background:#ECFDF5;">
          <td><span class="tag tag-warning">⏳ Pelanggan Pending</span></td>
          <td><strong>${app.name}</strong><div style="font-size:0.74rem; color:var(--text-muted);">${app.childName} • ${app.id} (Self-Registration)</div></td>
          <td><code>${app.email}</code></td>
          <td><code>${app.password}</code></td>
          <td><a href="login-admin.html" style="font-weight:700; color:#4338CA; text-decoration:none;">Verifikasi di Admin &rarr;</a></td>
        </tr>
      `);
    });

    const pendingApps = ((window.bekalStore && window.bekalStore.getState().tenantApplications) || [])
      .filter(a => a.status === 'PENDING_VERIFICATION');
    pendingApps.forEach(app => {
      rows.push(`
        <tr style="background:#FFFBEB;">
          <td><span class="tag tag-warning">⏳ Mitra Pending</span></td>
          <td><strong>${app.name}</strong><div style="font-size:0.74rem; color:var(--text-muted);">${app.owner} • ${app.id} (Self-Registration)</div></td>
          <td><code>${app.email}</code></td>
          <td><code>${app.password}</code></td>
          <td><a href="login-admin.html" style="font-weight:700; color:#4338CA; text-decoration:none;">Verifikasi di Admin &rarr;</a></td>
        </tr>
      `);
    });

    tbody.innerHTML = rows.join('');
  }

  activateAuthenticatedView(role) {
    this.currentRole = role;

    // Toggle view containers (strictly role-locked to logged-in session)
    const views = {
      customer: document.getElementById('customer-view'),
      merchant: document.getElementById('merchant-view'),
      admin: document.getElementById('admin-view')
    };

    Object.keys(views).forEach(key => {
      if (views[key]) {
        if (key === role) {
          views[key].classList.add('active');
        } else {
          views[key].classList.remove('active');
        }
      }
    });

    this.refreshActiveView();
    this.updateHeaderProfile();
    if (role === 'merchant' && window.bekalCrm) {
      const state = window.bekalStore.getState();
      const currentTenant = state.tenants.find(t => t.id === state.activeMerchantId) || state.tenants[0];
      window.bekalCrm.maybeTriggerLoginPush(state, currentTenant);
    }
    if (window.soundFx) window.soundFx.init();
  }

  refreshActiveView() {
    if (this.currentRole === 'customer' && window.customerCtrl) {
      window.customerCtrl.render();
    } else if (this.currentRole === 'merchant' && window.merchantCtrl) {
      window.merchantCtrl.render();
    } else if (this.currentRole === 'admin' && window.adminCtrl) {
      window.adminCtrl.render();
    }
  }

  switchRole(role, extra = {}) {
    // Preserve compatibility if internal code calls switchRole, but enforce session lock
    if (this.session && role !== this.session.role) {
      const meta = window.bekalAuth.getRoleMeta(role);
      this.showToast(`Akses ditolak. Silakan login lewat portal ${meta ? meta.label : role}.`, 'warning');
      return;
    }
    window.bekalStore.setCurrentRole(role, extra);
    this.activateAuthenticatedView(role);
  }

  logoutToRoleLogin() {
    if (!window.bekalAuth) return;
    const meta = window.bekalAuth.getRoleMeta(this.currentRole);
    window.bekalAuth.logout(meta ? meta.loginPage : 'index.html');
  }

  logoutToGateway() {
    if (!window.bekalAuth) return;
    window.bekalAuth.logout('index.html');
  }

  handleStateChange(state) {
    this.updateHeaderProfile();
    this.updateSimRibbon();
  }

  updateHeaderProfile() {
    const state = window.bekalStore.getState();
    const walletChip = document.getElementById('header-wallet-chip');
    const roleIndicator = document.getElementById('header-role-indicator');
    const portalBadge = document.getElementById('auth-portal-badge');

    if (portalBadge) {
      if (this.currentRole === 'customer') {
        portalBadge.innerHTML = `👨‍👩‍👧 Portal Pelanggan Terverifikasi`;
        portalBadge.style.background = '#ECFDF5';
        portalBadge.style.color = '#047857';
        portalBadge.style.borderColor = '#A7F3D0';
      } else if (this.currentRole === 'merchant') {
        portalBadge.innerHTML = `🍳 Portal Mitra Tenant Terverifikasi`;
        portalBadge.style.background = '#FFFBEB';
        portalBadge.style.color = '#B45309';
        portalBadge.style.borderColor = '#FDE68A';
      } else if (this.currentRole === 'admin') {
        portalBadge.innerHTML = `🛡️ Portal Platform Admin Terverifikasi`;
        portalBadge.style.background = '#EEF2FF';
        portalBadge.style.color = '#3730A3';
        portalBadge.style.borderColor = '#C7D2FE';
      }
    }

    if (walletChip) {
      if (this.currentRole === 'customer') {
        walletChip.style.display = 'flex';
        walletChip.innerHTML = `
          <span>💳 BekalWallet: <strong>Rp${state.currentUser.walletBalance.toLocaleString('id-ID')}</strong></span>
          <span class="topup-plus" title="Top Up Saldo">+</span>
        `;
      } else {
        walletChip.style.display = 'none';
      }
    }

    if (roleIndicator) {
      const emailLabel = this.session ? ` &bull; ${this.session.email}` : '';
      if (this.currentRole === 'customer') {
        roleIndicator.innerHTML = `👨‍👩‍👧 <span>${state.currentUser.name}${emailLabel}</span>`;
        roleIndicator.style.background = '#ECFDF5';
        roleIndicator.style.color = '#047857';
        roleIndicator.style.borderColor = '#A7F3D0';
      } else if (this.currentRole === 'merchant') {
        const currentTenant = state.tenants.find(t => t.id === state.activeMerchantId) || state.tenants[0];
        roleIndicator.innerHTML = `🍳 <span>${currentTenant.name.split('(')[0].trim()}${emailLabel}</span>`;
        roleIndicator.style.background = '#FFFBEB';
        roleIndicator.style.color = '#B45309';
        roleIndicator.style.borderColor = '#FDE68A';
      } else if (this.currentRole === 'admin') {
        roleIndicator.innerHTML = `🛡️ <span>${state.currentUser.name || 'Operator Bekal Go'}${emailLabel}</span>`;
        roleIndicator.style.background = '#EEF2FF';
        roleIndicator.style.color = '#4338CA';
        roleIndicator.style.borderColor = '#C7D2FE';
      }
    }
  }

  updateGatewayClock() {
    const el = document.getElementById('gateway-realtime-clock');
    if (!el || !window.bekalStore) return;
    const status = window.bekalStore.getCutoffStatus();
    const dotClass = status.isPostCutoff ? 'is-closed' : 'is-open';
    const stateLabel = status.isPostCutoff ? 'Cut-Off 21.00 Aktif' : 'Pre-Order H-1 Terbuka';
    el.innerHTML = `<span class="live-clock-dot ${dotClass}"></span> <strong>${status.clock.formattedFull}</strong> &bull; ${stateLabel}`;
  }

  startRealtimeClock() {
    if (this.clockTimer) clearInterval(this.clockTimer);
    const initialStatus = window.bekalStore.getCutoffStatus();
    this.lastObservedPostCutoff = initialStatus.isPostCutoff;
    this.updateGatewayClock();

    this.clockTimer = setInterval(() => {
      const status = window.bekalStore.getCutoffStatus();
      this.updateGatewayClock();
      this.updateSimRibbon();

      const adminClockEl = document.getElementById('admin-realtime-clock');
      const adminStatusEl = document.getElementById('admin-cutoff-status');
      if (adminClockEl) {
        adminClockEl.textContent = status.clock.formattedFull;
      }
      if (adminStatusEl) {
        adminStatusEl.textContent = status.isPostCutoff
          ? '🔴 Lewat Cut-Off 21:00 (Ditutup)'
          : '🟢 Pre-Order H-1 Terbuka';
      }

      // Detect automatic crossing of 21:00:00 or 00:00:00 in real-time
      if (this.lastObservedPostCutoff !== status.isPostCutoff) {
        this.lastObservedPostCutoff = status.isPostCutoff;
        if (window.customerCtrl) {
          window.customerCtrl.setupCountdown();
          window.customerCtrl.render();
        }
        if (window.adminCtrl && this.currentRole === 'admin') {
          window.adminCtrl.render();
        }
        if (status.isRealtime) {
          this.showToast(
            status.isPostCutoff
              ? '⏰ Jam menunjukkan 21:00 WIB! Pre-Order H-1 resmi ditutup otomatis.'
              : '⏰ Hari baru dimulai! Pre-Order H-1 kini dibuka kembali secara real-time.',
            status.isPostCutoff ? 'warning' : 'success'
          );
        }
      }
    }, 1000);
  }

  updateSimRibbon() {
    const status = window.bekalStore.getCutoffStatus();
    const badge = document.getElementById('sim-cutoff-badge');
    const rtBtn = document.getElementById('btn-ribbon-realtime');
    if (!badge) return;

    const modeTag = status.isRealtime
      ? 'REAL-TIME'
      : (status.timeMode === 'SIMULATED_POST' ? 'SIMULASI TUTUP' : 'SIMULASI BUKA');

    if (status.isPostCutoff) {
      badge.className = 'sim-badge active-closed';
      badge.innerHTML = `<span class="pulse-dot"></span> ${status.clock.formattedFull} &bull; ${modeTag} (CUT-OFF 21:00 - PESANAN DITUTUP)`;
    } else {
      badge.className = 'sim-badge active-open';
      badge.innerHTML = `<span class="pulse-dot"></span> ${status.clock.formattedFull} &bull; ${modeTag} (PRE-ORDER H-1 TERBUKA)`;
    }

    if (rtBtn) {
      rtBtn.style.background = status.isRealtime ? 'rgba(16, 185, 129, 0.35)' : '';
      rtBtn.style.borderColor = status.isRealtime ? '#34D399' : '';
    }
  }

  setRealtimeMode() {
    window.bekalStore.setTimeMode('REALTIME');
    const status = window.bekalStore.getCutoffStatus();
    this.lastObservedPostCutoff = status.isPostCutoff;
    if (window.adminCtrl && this.currentRole === 'admin') window.adminCtrl.render();
    if (window.customerCtrl) {
      window.customerCtrl.setupCountdown();
      window.customerCtrl.render();
    }
    this.updateSimRibbon();
    this.showToast(
      `Mode Waktu Real-Time aktif (${status.clock.formattedTime} — ${status.isPostCutoff ? 'Setelah Cut-Off 21:00' : 'Pre-Order Terbuka'}).`,
      status.isPostCutoff ? 'warning' : 'success'
    );
  }

  quickToggleCutoff() {
    const status = window.bekalStore.getCutoffStatus();
    const nextIsPost = !status.isPostCutoff;
    window.bekalStore.setTimeMode(nextIsPost ? 'SIMULATED_POST' : 'SIMULATED_PRE');
    this.lastObservedPostCutoff = nextIsPost;
    if (window.adminCtrl && this.currentRole === 'admin') window.adminCtrl.render();
    if (window.customerCtrl) {
      window.customerCtrl.setupCountdown();
      window.customerCtrl.render();
    }
    this.updateSimRibbon();
    this.showToast(
      nextIsPost
        ? 'Simulasi Post-Cutoff aktif — Pemesanan besok ditutup untuk pengujian!'
        : 'Simulasi Pre-Cutoff aktif — Orang tua dapat memesan untuk pengujian!',
      nextIsPost ? 'warning' : 'success'
    );
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast-error' : type === 'warning' ? 'toast-warning' : ''}`;
    
    let icon = '🔔';
    if (type === 'success') icon = '✓';
    if (type === 'error') icon = '✕';
    if (type === 'warning') icon = '⚠️';

    toast.innerHTML = `
      <span style="font-weight: 800; font-size: 1.1rem;">${icon}</span>
      <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }
}

// Bootstrap once DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.app = new BekalGoApp();
  window.app.init();
});
