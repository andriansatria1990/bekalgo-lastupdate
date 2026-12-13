/**
 * Bekal Go - Visual Sales Summary Dashboard & Excel (.xls) Exporter
 * Shared analytics & SpreadsheetML (.xls) generator for:
 *   - Mitra Tenant (UMKM)
 *   - Platform Admin (Operator Bekal Go)
 */

class BekalReportsEngine {
  constructor() {
    // 6-day historical baseline per tenant for realistic 7-day trend visualization
    // Day 7 ("Esok H-1") is computed live from state.orders
    this.tenantWeeklyBaseline = {
      T01: [240000, 272000, 256000, 304000, 288000, 320000],
      T02: [180000, 195000, 210000, 225000, 195000, 240000],
      T03: [135000, 150000, 165000, 150000, 180000, 165000],
      T04: [220000, 264000, 286000, 308000, 264000, 330000]
    };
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

  escapeXml(str) {
    return String(str == null ? '' : str)
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  // =========================================================
  // DATA AGGREGATION: MERCHANT (MITRA TENANT)
  // =========================================================
  computeMerchantSalesData(state, tenant) {
    const commissionPct = window.bekalStore.getTenantCommissionPercent(tenant, state);
    const commissionRate = commissionPct / 100;
    const tenantMenus = state.menus.filter(m => m.tenantId === tenant.id);
    const relevantOrders = state.orders.filter(o =>
      o.status !== 'CANCELLED' && o.items.some(i => i.tenantId === tenant.id)
    );

    const menuStatsMap = {};
    tenantMenus.forEach(m => {
      menuStatsMap[m.id] = {
        menuId: m.id,
        name: m.name,
        category: m.category,
        price: m.price,
        qty: 0,
        gross: 0,
        commission: 0,
        net: 0
      };
    });

    let totalQty = 0;
    let totalGross = 0;
    let completedOrders = 0;
    let pendingOrders = 0;
    let dropGoOrders = 0;
    let bulkSchoolOrders = 0;
    const orderRows = [];

    relevantOrders.forEach(order => {
      if (order.status === 'COMPLETED') completedOrders++;
      else pendingOrders++;

      if (order.deliveryMode === 'BULK_SCHOOL') bulkSchoolOrders++;
      else dropGoOrders++;

      const myItems = order.items.filter(i => i.tenantId === tenant.id);
      let orderTenantGross = 0;
      let orderTenantQty = 0;

      myItems.forEach(item => {
        const lineTotal = item.price * item.qty;
        orderTenantGross += lineTotal;
        orderTenantQty += item.qty;
        totalQty += item.qty;
        totalGross += lineTotal;

        if (!menuStatsMap[item.menuId]) {
          menuStatsMap[item.menuId] = {
            menuId: item.menuId,
            name: item.name,
            category: 'Menu Mitra',
            price: item.price,
            qty: 0,
            gross: 0,
            commission: 0,
            net: 0
          };
        }
        menuStatsMap[item.menuId].qty += item.qty;
        menuStatsMap[item.menuId].gross += lineTotal;
      });

      const orderCommission = Math.round(orderTenantGross * commissionRate);
      const orderNet = orderTenantGross - orderCommission;

      orderRows.push({
        orderId: order.id,
        dateFor: order.dateFor,
        customerName: order.customerName,
        childName: order.childName,
        schoolName: order.schoolName,
        deliveryMode: order.deliveryMode === 'BULK_SCHOOL' ? 'Bulk School' : 'Drop & Go',
        pickupSlotTime: order.pickupSlotTime,
        itemsSummary: myItems.map(i => `${i.qty}x ${i.name}`).join('; '),
        qty: orderTenantQty,
        gross: orderTenantGross,
        commission: orderCommission,
        net: orderNet,
        status: order.status === 'COMPLETED' ? 'Selesai Dipindai' : 'Menunggu Scan'
      });
    });

    const menuBreakdown = Object.values(menuStatsMap).map(m => {
      m.commission = Math.round(m.gross * commissionRate);
      m.net = m.gross - m.commission;
      m.sharePercent = totalGross > 0 ? Math.round((m.gross / totalGross) * 100) : 0;
      return m;
    }).sort((a, b) => b.gross - a.gross);

    const totalCommission = Math.round(totalGross * commissionRate);
    const totalNet = totalGross - totalCommission;

    // 7-day trend (6 historical days + live H-1)
    const baseline = this.tenantWeeklyBaseline[tenant.id] || [150000, 175000, 160000, 190000, 205000, 220000];
    const dayLabels = ['H-6', 'H-5', 'H-4', 'H-3', 'H-2', 'Kemarin', 'Pre-Order H-1'];
    const trendSeries = [
      ...baseline.map((val, idx) => ({ label: dayLabels[idx], value: val, isLive: false })),
      { label: dayLabels[6], value: totalGross, isLive: true }
    ];

    return {
      tenant,
      commissionPercent: commissionPct,
      orderCount: relevantOrders.length,
      completedOrders,
      pendingOrders,
      dropGoOrders,
      bulkSchoolOrders,
      totalQty,
      totalGross,
      totalCommission,
      totalNet,
      avgOrderValue: relevantOrders.length > 0 ? Math.round(totalGross / relevantOrders.length) : 0,
      menuBreakdown,
      orderRows,
      trendSeries
    };
  }

  // =========================================================
  // DATA AGGREGATION: PLATFORM ADMIN
  // =========================================================
  computeAdminSalesData(state) {
    const commissionRate = (state.systemSettings.merchantCommissionPercent || 3) / 100;
    const activeOrders = state.orders.filter(o => o.status !== 'CANCELLED');

    let totalFoodGMV = 0;
    let totalServiceFee = 0;
    let totalPortions = 0;
    let completedCount = 0;
    let dropGoCount = 0;
    let bulkSchoolCount = 0;

    const tenantStatsMap = {};
    state.tenants.forEach(t => {
      tenantStatsMap[t.id] = {
        tenantId: t.id,
        name: t.name,
        owner: t.owner,
        routeId: t.routeId,
        portions: 0,
        gross: 0,
        commission: 0,
        netMerchant: 0,
        orderIds: new Set()
      };
    });

    const routeStatsMap = {};
    state.routes.forEach(r => {
      routeStatsMap[r.id] = {
        routeId: r.id,
        code: r.code,
        name: r.name,
        color: r.color,
        orders: 0,
        portions: 0,
        gmv: 0
      };
    });

    const transactionRows = [];

    activeOrders.forEach(order => {
      const foodSub = order.foodSubtotal || order.items.reduce((s, i) => s + (i.price * i.qty), 0);
      const svcFee = order.serviceFee != null ? order.serviceFee : (state.systemSettings.serviceFee || 1000);
      const orderQty = order.items.reduce((s, i) => s + i.qty, 0);

      totalFoodGMV += foodSub;
      totalServiceFee += svcFee;
      totalPortions += orderQty;

      if (order.status === 'COMPLETED') completedCount++;
      if (order.deliveryMode === 'BULK_SCHOOL') bulkSchoolCount++;
      else dropGoCount++;

      if (routeStatsMap[order.routeId]) {
        routeStatsMap[order.routeId].orders++;
        routeStatsMap[order.routeId].portions += orderQty;
        routeStatsMap[order.routeId].gmv += foodSub + svcFee;
      }

      order.items.forEach(item => {
        const lineGross = item.price * item.qty;
        if (tenantStatsMap[item.tenantId]) {
          tenantStatsMap[item.tenantId].portions += item.qty;
          tenantStatsMap[item.tenantId].gross += lineGross;
          tenantStatsMap[item.tenantId].orderIds.add(order.id);
        }
      });

      transactionRows.push({
        orderId: order.id,
        dateFor: order.dateFor,
        customerName: order.customerName,
        childName: order.childName,
        schoolName: order.schoolName,
        routeId: order.routeId,
        deliveryMode: order.deliveryMode === 'BULK_SCHOOL' ? 'Bulk School' : 'Drop & Go',
        portions: orderQty,
        foodSubtotal: foodSub,
        serviceFee: svcFee,
        commission: Math.round(foodSub * commissionRate),
        totalGMV: foodSub + svcFee,
        status: order.status
      });
    });

    const tenantBreakdown = Object.values(tenantStatsMap).map(t => {
      const tenantObj = state.tenants.find(item => item.id === t.tenantId);
      const tCommPct = window.bekalStore.getTenantCommissionPercent(tenantObj || t.tenantId, state);
      t.orderCount = t.orderIds.size;
      t.commissionPct = tCommPct;
      t.commission = Math.round(t.gross * (tCommPct / 100));
      t.netMerchant = t.gross - t.commission;
      t.sharePercent = totalFoodGMV > 0 ? Math.round((t.gross / totalFoodGMV) * 100) : 0;
      return t;
    }).sort((a, b) => b.gross - a.gross);

    const routeBreakdown = Object.values(routeStatsMap).sort((a, b) => b.gmv - a.gmv);
    const totalCommission = tenantBreakdown.reduce((sum, t) => sum + t.commission, 0);
    const totalPlatformRevenue = totalServiceFee + totalCommission;
    const totalGMV = totalFoodGMV + totalServiceFee;

    // 7-day platform GMV trend (sum of tenant baselines + service fees vs live orders)
    const dayLabels = ['H-6', 'H-5', 'H-4', 'H-3', 'H-2', 'Kemarin', 'Pre-Order H-1'];
    const baseDaily = [820000, 930000, 965000, 1040000, 980000, 1110000];
    const trendSeries = [
      ...baseDaily.map((val, idx) => ({ label: dayLabels[idx], value: val, isLive: false })),
      { label: dayLabels[6], value: totalGMV, isLive: true }
    ];

    return {
      commissionPercent: state.systemSettings.merchantCommissionPercent || 3,
      orderCount: activeOrders.length,
      completedCount,
      pendingCount: activeOrders.length - completedCount,
      dropGoCount,
      bulkSchoolCount,
      totalPortions,
      totalFoodGMV,
      totalServiceFee,
      totalCommission,
      totalPlatformRevenue,
      totalGMV,
      tenantBreakdown,
      routeBreakdown,
      transactionRows,
      trendSeries
    };
  }

  // =========================================================
  // VISUAL SVG & CHART HELPERS
  // =========================================================
  renderSvgBarTrend(series, accentColor, accentSoft) {
    const maxVal = Math.max(...series.map(s => s.value), 10000);
    const width = 520;
    const height = 190;
    const padTop = 24;
    const padBottom = 34;
    const padX = 18;
    const chartH = height - padTop - padBottom;
    const slotW = (width - padX * 2) / series.length;
    const barW = Math.min(38, slotW * 0.56);

    const gridLines = [0.25, 0.5, 0.75, 1].map(ratio => {
      const y = padTop + chartH * (1 - ratio);
      return `<line x1="${padX}" y1="${y.toFixed(1)}" x2="${width - padX}" y2="${y.toFixed(1)}" stroke="#E2E8F0" stroke-dasharray="3 3" stroke-width="1"/>`;
    }).join('');

    const bars = series.map((item, idx) => {
      const barH = Math.max(4, (item.value / maxVal) * chartH);
      const x = padX + idx * slotW + (slotW - barW) / 2;
      const y = padTop + chartH - barH;
      const fill = item.isLive ? accentColor : accentSoft;
      const shortVal = item.value >= 1000000
        ? (item.value / 1000000).toFixed(1) + 'jt'
        : Math.round(item.value / 1000) + 'rb';

      return `
        <g>
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${barH.toFixed(1)}" rx="6" fill="${fill}"></rect>
          <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="${item.isLive ? '800' : '600'}" fill="${item.isLive ? accentColor : '#475569'}">${shortVal}</text>
          <text x="${(x + barW / 2).toFixed(1)}" y="${height - 12}" text-anchor="middle" font-size="10" font-weight="${item.isLive ? '800' : '500'}" fill="${item.isLive ? '#0F172A' : '#64748B'}">${this.escapeHtml(item.label)}</text>
        </g>
      `;
    }).join('');

    return `
      <svg viewBox="0 0 ${width} ${height}" class="sales-svg-chart" role="img" aria-label="Grafik Tren Penjualan 7 Hari">
        ${gridLines}
        ${bars}
      </svg>
    `;
  }

  renderSvgDonut(segments, centerTop, centerBottom) {
    const total = segments.reduce((s, seg) => s + seg.value, 0);
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;

    const circles = total > 0
      ? segments.map(seg => {
          const pct = seg.value / total;
          const dash = pct * circumference;
          const gap = circumference - dash;
          const offset = -cumulative * circumference;
          cumulative += pct;
          return `<circle cx="70" cy="70" r="${radius}" fill="transparent" stroke="${seg.color}" stroke-width="18" stroke-dasharray="${dash.toFixed(2)} ${gap.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" transform="rotate(-90 70 70)"></circle>`;
        }).join('')
      : `<circle cx="70" cy="70" r="${radius}" fill="transparent" stroke="#E2E8F0" stroke-width="18"></circle>`;

    const legend = segments.map(seg => {
      const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
      return `
        <div class="donut-legend-item">
          <span class="donut-dot" style="background:${seg.color};"></span>
          <span class="donut-label">${this.escapeHtml(seg.label)}</span>
          <strong class="donut-val">${seg.displayValue || seg.value} (${pct}%)</strong>
        </div>
      `;
    }).join('');

    return `
      <div class="donut-wrap">
        <svg viewBox="0 0 140 140" class="sales-donut-svg" role="img" aria-label="Diagram Proporsi Penjualan">
          ${circles}
          <text x="70" y="66" text-anchor="middle" font-size="14" font-weight="800" fill="#0F172A">${this.escapeHtml(centerTop)}</text>
          <text x="70" y="82" text-anchor="middle" font-size="9.5" font-weight="600" fill="#64748B">${this.escapeHtml(centerBottom)}</text>
        </svg>
        <div class="donut-legend-list">
          ${legend}
        </div>
      </div>
    `;
  }

  // =========================================================
  // RENDER: MERCHANT SALES VISUAL DASHBOARD
  // =========================================================
  renderMerchantSalesSection(state, currentTenant) {
    const data = this.computeMerchantSalesData(state, currentTenant);
    const maxMenuGross = Math.max(...data.menuBreakdown.map(m => m.gross), 1);

    const statusDonutHtml = this.renderSvgDonut(
      [
        { label: 'Selesai Dipindai (Drop & Go)', value: data.completedOrders, color: '#059669' },
        { label: 'Menunggu Scan Pagi', value: data.pendingOrders, color: '#F59E0B' }
      ],
      `${data.orderCount} Order`,
      `${data.totalQty} Porsi`
    );

    const trendSvg = this.renderSvgBarTrend(data.trendSeries, '#D97706', '#FDE68A');

    return `
      <section class="sales-dashboard-card" aria-label="Dashboard Visual Ringkasan Penjualan Mitra">
        <div class="sales-dash-header">
          <div>
            <div class="sales-eyebrow merchant">📊 ANALITIK PENJUALAN MITRA UMKM</div>
            <h3>Dashboard Visual Ringkasan Penjualan — ${this.escapeHtml(currentTenant.name)}</h3>
            <p>Ringkasan omzet kotor, potongan komisi ${data.commissionPercent}%, performa menu, dan tren penjualan 7 hari.</p>
          </div>
          <button type="button" class="btn-export-xls merchant" onclick="window.bekalReports.exportMerchantXls('${currentTenant.id}')">
            📥 Unduh Laporan Penjualan (.xls)
          </button>
        </div>

        <!-- Mini KPI Highlight Strip -->
        <div class="sales-kpi-strip">
          <div class="sales-kpi-pill">
            <span>Total Omzet Kotor H-1</span>
            <strong>${this.formatRupiah(data.totalGross)}</strong>
          </div>
          <div class="sales-kpi-pill">
            <span>Komisi Platform (${data.commissionPercent}%)</span>
            <strong style="color:#B45309;">-${this.formatRupiah(data.totalCommission)}</strong>
          </div>
          <div class="sales-kpi-pill">
            <span>Pendapatan Bersih Mitra</span>
            <strong style="color:#059669;">${this.formatRupiah(data.totalNet)}</strong>
          </div>
          <div class="sales-kpi-pill">
            <span>Rata-Rata / Pesanan</span>
            <strong>${this.formatRupiah(data.avgOrderValue)}</strong>
          </div>
        </div>

        <!-- Charts Grid -->
        <div class="sales-charts-grid">
          <div class="chart-panel">
            <div class="chart-panel-head">
              <h4>📈 Tren Omzet 7 Hari Terakhir</h4>
              <span class="tag tag-warning">Live H-1 Highlight</span>
            </div>
            ${trendSvg}
          </div>

          <div class="chart-panel">
            <div class="chart-panel-head">
              <h4>🍩 Status Penyerahan &amp; Porsi</h4>
              <span class="tag tag-info">${data.dropGoOrders} Drive-Thru &bull; ${data.bulkSchoolOrders} Bulk</span>
            </div>
            ${statusDonutHtml}
          </div>
        </div>

        <!-- Menu Performance Bars + Table -->
        <div class="chart-panel" style="margin-top: 16px;">
          <div class="chart-panel-head">
            <h4>🍱 Kontribusi Penjualan per Menu</h4>
            <span class="tag tag-success">${data.menuBreakdown.length} Menu Gerai</span>
          </div>

          <div class="sales-bars-list">
            ${data.menuBreakdown.map(m => `
              <div class="sales-bar-row">
                <div class="sales-bar-meta">
                  <span class="sales-bar-name">${this.escapeHtml(m.name)}</span>
                  <span class="sales-bar-numbers">
                    <strong>${m.qty} porsi</strong> &bull; ${this.formatRupiah(m.gross)} (${m.sharePercent}%)
                  </span>
                </div>
                <div class="sales-bar-track">
                  <div class="sales-bar-fill merchant" style="width: ${Math.max(4, Math.round((m.gross / maxMenuGross) * 100))}%"></div>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="sales-table-wrap">
            <table class="sales-summary-table">
              <thead>
                <tr>
                  <th>Menu Sarapan</th>
                  <th>Harga</th>
                  <th>Terjual</th>
                  <th>Omzet Kotor</th>
                  <th>Komisi (${data.commissionPercent}%)</th>
                  <th>Omzet Bersih</th>
                </tr>
              </thead>
              <tbody>
                ${data.menuBreakdown.map(m => `
                  <tr>
                    <td><strong>${this.escapeHtml(m.name)}</strong></td>
                    <td>${this.formatRupiah(m.price)}</td>
                    <td>${m.qty} porsi</td>
                    <td>${this.formatRupiah(m.gross)}</td>
                    <td style="color:#B45309;">-${this.formatRupiah(m.commission)}</td>
                    <td style="color:#059669; font-weight:700;">${this.formatRupiah(m.net)}</td>
                  </tr>
                `).join('')}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="2"><strong>TOTAL PENJUALAN H-1</strong></td>
                  <td><strong>${data.totalQty} porsi</strong></td>
                  <td><strong>${this.formatRupiah(data.totalGross)}</strong></td>
                  <td style="color:#B45309;"><strong>-${this.formatRupiah(data.totalCommission)}</strong></td>
                  <td style="color:#059669;"><strong>${this.formatRupiah(data.totalNet)}</strong></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================
  // RENDER: ADMIN SALES VISUAL DASHBOARD
  // =========================================================
  renderAdminSalesSection(state) {
    const data = this.computeAdminSalesData(state);
    const maxTenantGross = Math.max(...data.tenantBreakdown.map(t => t.gross), 1);

    const revenueDonutHtml = this.renderSvgDonut(
      [
        {
          label: 'Service Fee Pelanggan',
          value: data.totalServiceFee,
          displayValue: this.formatRupiah(data.totalServiceFee),
          color: '#4F46E5'
        },
        {
          label: `Komisi Mitra (${data.commissionPercent}%)`,
          value: data.totalCommission,
          displayValue: this.formatRupiah(data.totalCommission),
          color: '#10B981'
        }
      ],
      this.formatRupiah(data.totalPlatformRevenue),
      'Pendapatan Net'
    );

    const channelDonutHtml = this.renderSvgDonut(
      [
        { label: 'Drop & Go Drive-Thru', value: data.dropGoCount, color: '#2563EB' },
        { label: 'Bulk School Drop-Off', value: data.bulkSchoolCount, color: '#D97706' }
      ],
      `${data.orderCount} Order`,
      `${data.totalPortions} Box`
    );

    const trendSvg = this.renderSvgBarTrend(data.trendSeries, '#4F46E5', '#C7D2FE');

    return `
      <section class="sales-dashboard-card" aria-label="Dashboard Visual Ringkasan Penjualan Platform">
        <div class="sales-dash-header">
          <div>
            <div class="sales-eyebrow admin">📊 RINGKASAN PENJUALAN AGREGATOR PLATFORM</div>
            <h3>Dashboard Visual Ringkasan Penjualan Platform Bekal Go</h3>
            <p>Analisis GMV gabungan seluruh mitra UMKM, pendapatan komisi + service fee, kanal pickup, dan ekspor multi-sheet Excel.</p>
          </div>
          <button type="button" class="btn-export-xls admin" onclick="window.bekalReports.exportAdminXls()">
            📥 Unduh Laporan Penjualan (.xls)
          </button>
        </div>

        <!-- Mini KPI Highlight Strip -->
        <div class="sales-kpi-strip">
          <div class="sales-kpi-pill">
            <span>Total GMV (Makanan + Fee)</span>
            <strong>${this.formatRupiah(data.totalGMV)}</strong>
          </div>
          <div class="sales-kpi-pill">
            <span>Omzet Makanan UMKM</span>
            <strong>${this.formatRupiah(data.totalFoodGMV)}</strong>
          </div>
          <div class="sales-kpi-pill">
            <span>Pendapatan Platform</span>
            <strong style="color:#4F46E5;">${this.formatRupiah(data.totalPlatformRevenue)}</strong>
          </div>
          <div class="sales-kpi-pill">
            <span>Order Selesai / Total</span>
            <strong style="color:#059669;">${data.completedCount} / ${data.orderCount}</strong>
          </div>
        </div>

        <!-- Charts Grid (3-way visual overview) -->
        <div class="sales-charts-grid admin-three-col">
          <div class="chart-panel">
            <div class="chart-panel-head">
              <h4>📈 Tren GMV Platform 7 Hari</h4>
              <span class="tag tag-info">Live H-1</span>
            </div>
            ${trendSvg}
          </div>

          <div class="chart-panel">
            <div class="chart-panel-head">
              <h4>💰 Komposisi Pendapatan</h4>
              <span class="tag tag-success">Fee + Komisi</span>
            </div>
            ${revenueDonutHtml}
          </div>

          <div class="chart-panel">
            <div class="chart-panel-head">
              <h4>🚗 Kanal Pengambilan</h4>
              <span class="tag tag-warning">Drop &amp; Go vs Bulk</span>
            </div>
            ${channelDonutHtml}
          </div>
        </div>

        <!-- Tenant Leaderboard Bars + Summary Table -->
        <div class="chart-panel" style="margin-top: 16px;">
          <div class="chart-panel-head">
            <h4>🏪 Performa Penjualan per Mitra Tenant UMKM</h4>
            <span class="tag tag-info">${data.tenantBreakdown.length} Mitra Terdaftar</span>
          </div>

          <div class="sales-bars-list">
            ${data.tenantBreakdown.map(t => `
              <div class="sales-bar-row">
                <div class="sales-bar-meta">
                  <span class="sales-bar-name">${this.escapeHtml(t.name)} <small style="color:var(--text-muted);">(${t.routeId})</small></span>
                  <span class="sales-bar-numbers">
                    <strong>${t.portions} porsi</strong> &bull; ${this.formatRupiah(t.gross)} (${t.sharePercent}%)
                  </span>
                </div>
                <div class="sales-bar-track">
                  <div class="sales-bar-fill admin" style="width: ${Math.max(4, Math.round((t.gross / maxTenantGross) * 100))}%"></div>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="sales-table-wrap">
            <table class="sales-summary-table">
              <thead>
                <tr>
                  <th>Mitra UMKM</th>
                  <th>Koridor</th>
                  <th>Transaksi</th>
                  <th>Porsi</th>
                  <th>Omzet Kotor</th>
                  <th>Komisi Platform</th>
                  <th>Hak Bersih Mitra</th>
                </tr>
              </thead>
              <tbody>
                ${data.tenantBreakdown.map(t => `
                  <tr>
                    <td><strong>${this.escapeHtml(t.name)}</strong></td>
                    <td><span class="tag tag-info">${this.escapeHtml(t.routeId)}</span></td>
                    <td>${t.orderCount} order</td>
                    <td>${t.portions} porsi</td>
                    <td>${this.formatRupiah(t.gross)}</td>
                    <td style="color:#4F46E5; font-weight:700;">${this.formatRupiah(t.commission)} <small>(${t.commissionPct}%)</small></td>
                    <td style="color:#059669; font-weight:700;">${this.formatRupiah(t.netMerchant)}</td>
                  </tr>
                `).join('')}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="2"><strong>TOTAL KESELURUHAN</strong></td>
                  <td><strong>${data.orderCount} order</strong></td>
                  <td><strong>${data.totalPortions} porsi</strong></td>
                  <td><strong>${this.formatRupiah(data.totalFoodGMV)}</strong></td>
                  <td style="color:#4F46E5;"><strong>${this.formatRupiah(data.totalCommission)}</strong></td>
                  <td style="color:#059669;"><strong>${this.formatRupiah(data.totalFoodGMV - data.totalCommission)}</strong></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================
  // EXCEL (.XLS) SPREADSHEETML WORKBOOK GENERATOR
  // =========================================================
  generateExcelXmlWorkbook(sheets) {
    const stylesXml = `
      <Styles>
        <Style ss:ID="Default" ss:Name="Normal">
          <Alignment ss:Vertical="Center"/>
          <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#0F172A"/>
        </Style>
        <Style ss:ID="TitleStyle">
          <Font ss:FontName="Calibri" ss:Size="14" ss:Bold="1" ss:Color="#047857"/>
        </Style>
        <Style ss:ID="SubTitleStyle">
          <Font ss:FontName="Calibri" ss:Size="10" ss:Italic="1" ss:Color="#64748B"/>
        </Style>
        <Style ss:ID="HeaderStyle">
          <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
          <Borders>
            <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
            <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
          </Borders>
          <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/>
          <Interior ss:Color="#0F172A" ss:Pattern="Solid"/>
        </Style>
        <Style ss:ID="CellText">
          <Borders>
            <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
          </Borders>
        </Style>
        <Style ss:ID="CellNum">
          <Borders>
            <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
          </Borders>
          <NumberFormat ss:Format="#,##0"/>
        </Style>
        <Style ss:ID="TotalLabel">
          <Borders>
            <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#0F172A"/>
            <Border ss:Position="Bottom" ss:LineStyle="Double" ss:Weight="3" ss:Color="#0F172A"/>
          </Borders>
          <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1"/>
          <Interior ss:Color="#F1F5F9" ss:Pattern="Solid"/>
        </Style>
        <Style ss:ID="TotalNum">
          <Borders>
            <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#0F172A"/>
            <Border ss:Position="Bottom" ss:LineStyle="Double" ss:Weight="3" ss:Color="#0F172A"/>
          </Borders>
          <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1"/>
          <Interior ss:Color="#F1F5F9" ss:Pattern="Solid"/>
          <NumberFormat ss:Format="#,##0"/>
        </Style>
      </Styles>
    `;

    const worksheetsXml = sheets.map(sheet => {
      const safeName = this.escapeXml((sheet.name || 'Sheet').slice(0, 31).replace(/[\\/*?:\[\]]/g, '_'));
      const colsXml = (sheet.colWidths || []).map(w => `<Column ss:AutoFitWidth="0" ss:Width="${w}"/>`).join('');

      const rowsXml = (sheet.rows || []).map(row => {
        const cellsXml = row.cells.map(cell => {
          const styleAttr = cell.style ? ` ss:StyleID="${cell.style}"` : '';
          const mergeAttr = cell.mergeAcross ? ` ss:MergeAcross="${cell.mergeAcross}"` : '';
          const type = cell.type === 'Number' ? 'Number' : 'String';
          const val = cell.type === 'Number' ? Number(cell.value || 0) : this.escapeXml(cell.value);
          return `<Cell${styleAttr}${mergeAttr}><Data ss:Type="${type}">${val}</Data></Cell>`;
        }).join('');
        return `<Row>${cellsXml}</Row>`;
      }).join('');

      return `
        <Worksheet ss:Name="${safeName}">
          <Table>
            ${colsXml}
            ${rowsXml}
          </Table>
        </Worksheet>
      `;
    }).join('');

    return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  ${stylesXml}
  ${worksheetsXml}
</Workbook>`;
  }

  downloadXlsFile(filename, xmlContent) {
    const blob = new Blob(['\uFEFF' + xmlContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // =========================================================
  // EXPORT ACTIONS
  // =========================================================
  exportMerchantXls(tenantId) {
    const state = window.bekalStore.getState();
    const tenant = state.tenants.find(t => t.id === (tenantId || state.activeMerchantId)) || state.tenants[0];
    const data = this.computeMerchantSalesData(state, tenant);
    const exportedAt = new Date().toLocaleString('id-ID');

    const summarySheet = {
      name: 'Ringkasan Mitra',
      colWidths: [220, 220],
      rows: [
        { cells: [{ value: `Laporan Ringkasan Penjualan Mitra - ${tenant.name}`, style: 'TitleStyle', mergeAcross: 1 }] },
        { cells: [{ value: `Diekspor pada: ${exportedAt} WIB | Pemilik: ${tenant.owner}`, style: 'SubTitleStyle', mergeAcross: 1 }] },
        { cells: [{ value: '' }] },
        { cells: [{ value: 'Metrik Penjualan', style: 'HeaderStyle' }, { value: 'Nilai', style: 'HeaderStyle' }] },
        { cells: [{ value: 'Nama Gerai UMKM', style: 'CellText' }, { value: tenant.name, style: 'CellText' }] },
        { cells: [{ value: 'Lokasi Drop & Go', style: 'CellText' }, { value: tenant.dropPointName, style: 'CellText' }] },
        { cells: [{ value: 'Total Pesanan H-1', style: 'CellText' }, { value: data.orderCount, type: 'Number', style: 'CellNum' }] },
        { cells: [{ value: 'Selesai Dipindai (Drop & Go)', style: 'CellText' }, { value: data.completedOrders, type: 'Number', style: 'CellNum' }] },
        { cells: [{ value: 'Menunggu Scan Pagi', style: 'CellText' }, { value: data.pendingOrders, type: 'Number', style: 'CellNum' }] },
        { cells: [{ value: 'Total Porsi Terjual', style: 'CellText' }, { value: data.totalQty, type: 'Number', style: 'CellNum' }] },
        { cells: [{ value: 'Omzet Kotor (Rp)', style: 'CellText' }, { value: data.totalGross, type: 'Number', style: 'CellNum' }] },
        { cells: [{ value: `Komisi Platform ${data.commissionPercent}% (Rp)`, style: 'CellText' }, { value: data.totalCommission, type: 'Number', style: 'CellNum' }] },
        { cells: [{ value: 'Pendapatan Bersih Mitra (Rp)', style: 'TotalLabel' }, { value: data.totalNet, type: 'Number', style: 'TotalNum' }] },
        { cells: [{ value: 'Saldo Siap Dicairkan (Rp)', style: 'CellText' }, { value: tenant.balanceSettled, type: 'Number', style: 'CellNum' }] }
      ]
    };

    const menuSheet = {
      name: 'Penjualan per Menu',
      colWidths: [250, 120, 90, 80, 110, 110, 110],
      rows: [
        { cells: [{ value: `Rincian Penjualan per Menu - ${tenant.name}`, style: 'TitleStyle', mergeAcross: 6 }] },
        { cells: [{ value: '' }] },
        {
          cells: [
            { value: 'Nama Menu', style: 'HeaderStyle' },
            { value: 'Kategori', style: 'HeaderStyle' },
            { value: 'Harga Satuan (Rp)', style: 'HeaderStyle' },
            { value: 'Qty Terjual', style: 'HeaderStyle' },
            { value: 'Omzet Kotor (Rp)', style: 'HeaderStyle' },
            { value: `Komisi ${data.commissionPercent}% (Rp)`, style: 'HeaderStyle' },
            { value: 'Omzet Bersih (Rp)', style: 'HeaderStyle' }
          ]
        },
        ...data.menuBreakdown.map(m => ({
          cells: [
            { value: m.name, style: 'CellText' },
            { value: m.category, style: 'CellText' },
            { value: m.price, type: 'Number', style: 'CellNum' },
            { value: m.qty, type: 'Number', style: 'CellNum' },
            { value: m.gross, type: 'Number', style: 'CellNum' },
            { value: m.commission, type: 'Number', style: 'CellNum' },
            { value: m.net, type: 'Number', style: 'CellNum' }
          ]
        })),
        {
          cells: [
            { value: 'TOTAL', style: 'TotalLabel' },
            { value: '', style: 'TotalLabel' },
            { value: '', style: 'TotalLabel' },
            { value: data.totalQty, type: 'Number', style: 'TotalNum' },
            { value: data.totalGross, type: 'Number', style: 'TotalNum' },
            { value: data.totalCommission, type: 'Number', style: 'TotalNum' },
            { value: data.totalNet, type: 'Number', style: 'TotalNum' }
          ]
        }
      ]
    };

    const orderSheet = {
      name: 'Detail Pesanan H-1',
      colWidths: [130, 90, 130, 130, 160, 100, 220, 70, 100, 100, 110],
      rows: [
        { cells: [{ value: `Detail Transaksi Pesanan - ${tenant.name}`, style: 'TitleStyle', mergeAcross: 10 }] },
        { cells: [{ value: '' }] },
        {
          cells: [
            { value: 'Kode Pesanan', style: 'HeaderStyle' },
            { value: 'Tanggal', style: 'HeaderStyle' },
            { value: 'Orang Tua', style: 'HeaderStyle' },
            { value: 'Siswa', style: 'HeaderStyle' },
            { value: 'Sekolah', style: 'HeaderStyle' },
            { value: 'Metode Ambil', style: 'HeaderStyle' },
            { value: 'Item Menu', style: 'HeaderStyle' },
            { value: 'Qty', style: 'HeaderStyle' },
            { value: 'Kotor (Rp)', style: 'HeaderStyle' },
            { value: 'Bersih (Rp)', style: 'HeaderStyle' },
            { value: 'Status', style: 'HeaderStyle' }
          ]
        },
        ...data.orderRows.map(r => ({
          cells: [
            { value: r.orderId, style: 'CellText' },
            { value: r.dateFor, style: 'CellText' },
            { value: r.customerName, style: 'CellText' },
            { value: r.childName, style: 'CellText' },
            { value: r.schoolName, style: 'CellText' },
            { value: r.deliveryMode, style: 'CellText' },
            { value: r.itemsSummary, style: 'CellText' },
            { value: r.qty, type: 'Number', style: 'CellNum' },
            { value: r.gross, type: 'Number', style: 'CellNum' },
            { value: r.net, type: 'Number', style: 'CellNum' },
            { value: r.status, style: 'CellText' }
          ]
        }))
      ]
    };

    const xml = this.generateExcelXmlWorkbook([summarySheet, menuSheet, orderSheet]);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `Laporan_Penjualan_Mitra_${tenant.id}_${dateStamp}.xls`;
    this.downloadXlsFile(filename, xml);

    if (window.soundFx) window.soundFx.playSuccess();
    if (window.app) window.app.showToast(`File ${filename} berhasil diunduh!`, 'success');
  }

  exportAdminXls() {
    const state = window.bekalStore.getState();
    const data = this.computeAdminSalesData(state);
    const exportedAt = new Date().toLocaleString('id-ID');

    const summarySheet = {
      name: 'Ringkasan Platform',
      colWidths: [250, 200],
      rows: [
        { cells: [{ value: 'Laporan Ringkasan Penjualan Platform Bekal Go', style: 'TitleStyle', mergeAcross: 1 }] },
        { cells: [{ value: `Wilayah Sidoarjo | Diekspor pada: ${exportedAt} WIB`, style: 'SubTitleStyle', mergeAcross: 1 }] },
        { cells: [{ value: '' }] },
        { cells: [{ value: 'Indikator Kinerja Platform', style: 'HeaderStyle' }, { value: 'Nilai', style: 'HeaderStyle' }] },
        { cells: [{ value: 'Total Transaksi Aktif', style: 'CellText' }, { value: data.orderCount, type: 'Number', style: 'CellNum' }] },
        { cells: [{ value: 'Total Porsi Terpesan (Box)', style: 'CellText' }, { value: data.totalPortions, type: 'Number', style: 'CellNum' }] },
        { cells: [{ value: 'Transaksi Drop & Go Drive-Thru', style: 'CellText' }, { value: data.dropGoCount, type: 'Number', style: 'CellNum' }] },
        { cells: [{ value: 'Transaksi Bulk School Drop-Off', style: 'CellText' }, { value: data.bulkSchoolCount, type: 'Number', style: 'CellNum' }] },
        { cells: [{ value: 'Total GMV Transaksi (Rp)', style: 'CellText' }, { value: data.totalGMV, type: 'Number', style: 'CellNum' }] },
        { cells: [{ value: 'Total Omzet Makanan UMKM (Rp)', style: 'CellText' }, { value: data.totalFoodGMV, type: 'Number', style: 'CellNum' }] },
        { cells: [{ value: 'Pendapatan Service Fee (Rp)', style: 'CellText' }, { value: data.totalServiceFee, type: 'Number', style: 'CellNum' }] },
        { cells: [{ value: `Pendapatan Komisi ${data.commissionPercent}% (Rp)`, style: 'CellText' }, { value: data.totalCommission, type: 'Number', style: 'CellNum' }] },
        { cells: [{ value: 'Total Pendapatan Bersih Platform (Rp)', style: 'TotalLabel' }, { value: data.totalPlatformRevenue, type: 'Number', style: 'TotalNum' }] }
      ]
    };

    const tenantSheet = {
      name: 'Performa Mitra UMKM',
      colWidths: [230, 140, 80, 90, 90, 120, 120, 120],
      rows: [
        { cells: [{ value: 'Ringkasan Penjualan per Mitra Tenant UMKM', style: 'TitleStyle', mergeAcross: 7 }] },
        { cells: [{ value: '' }] },
        {
          cells: [
            { value: 'Nama Mitra Tenant', style: 'HeaderStyle' },
            { value: 'Pemilik', style: 'HeaderStyle' },
            { value: 'Koridor', style: 'HeaderStyle' },
            { value: 'Jml Order', style: 'HeaderStyle' },
            { value: 'Porsi', style: 'HeaderStyle' },
            { value: 'Omzet Kotor (Rp)', style: 'HeaderStyle' },
            { value: 'Komisi Platform (Rp)', style: 'HeaderStyle' },
            { value: 'Hak Bersih Mitra (Rp)', style: 'HeaderStyle' }
          ]
        },
        ...data.tenantBreakdown.map(t => ({
          cells: [
            { value: t.name, style: 'CellText' },
            { value: t.owner, style: 'CellText' },
            { value: t.routeId, style: 'CellText' },
            { value: t.orderCount, type: 'Number', style: 'CellNum' },
            { value: t.portions, type: 'Number', style: 'CellNum' },
            { value: t.gross, type: 'Number', style: 'CellNum' },
            { value: t.commission, type: 'Number', style: 'CellNum' },
            { value: t.netMerchant, type: 'Number', style: 'CellNum' }
          ]
        })),
        {
          cells: [
            { value: 'TOTAL', style: 'TotalLabel' },
            { value: '', style: 'TotalLabel' },
            { value: '', style: 'TotalLabel' },
            { value: data.orderCount, type: 'Number', style: 'TotalNum' },
            { value: data.totalPortions, type: 'Number', style: 'TotalNum' },
            { value: data.totalFoodGMV, type: 'Number', style: 'TotalNum' },
            { value: data.totalCommission, type: 'Number', style: 'TotalNum' },
            { value: data.totalFoodGMV - data.totalCommission, type: 'Number', style: 'TotalNum' }
          ]
        }
      ]
    };

    const routeSheet = {
      name: 'Penjualan per Koridor',
      colWidths: [90, 260, 100, 100, 130],
      rows: [
        { cells: [{ value: 'Distribusi Penjualan per Koridor Sidoarjo', style: 'TitleStyle', mergeAcross: 4 }] },
        { cells: [{ value: '' }] },
        {
          cells: [
            { value: 'Kode Rute', style: 'HeaderStyle' },
            { value: 'Nama Koridor', style: 'HeaderStyle' },
            { value: 'Jml Order', style: 'HeaderStyle' },
            { value: 'Total Porsi', style: 'HeaderStyle' },
            { value: 'Total GMV (Rp)', style: 'HeaderStyle' }
          ]
        },
        ...data.routeBreakdown.map(r => ({
          cells: [
            { value: r.code, style: 'CellText' },
            { value: r.name, style: 'CellText' },
            { value: r.orders, type: 'Number', style: 'CellNum' },
            { value: r.portions, type: 'Number', style: 'CellNum' },
            { value: r.gmv, type: 'Number', style: 'CellNum' }
          ]
        }))
      ]
    };

    const txSheet = {
      name: 'Log Transaksi',
      colWidths: [140, 90, 140, 130, 170, 80, 100, 70, 110, 90, 100, 110, 110],
      rows: [
        { cells: [{ value: 'Daftar Transaksi Pre-Order Bekal Go', style: 'TitleStyle', mergeAcross: 12 }] },
        { cells: [{ value: '' }] },
        {
          cells: [
            { value: 'Order ID', style: 'HeaderStyle' },
            { value: 'Tanggal', style: 'HeaderStyle' },
            { value: 'Pelanggan', style: 'HeaderStyle' },
            { value: 'Siswa', style: 'HeaderStyle' },
            { value: 'Sekolah', style: 'HeaderStyle' },
            { value: 'Koridor', style: 'HeaderStyle' },
            { value: 'Metode', style: 'HeaderStyle' },
            { value: 'Porsi', style: 'HeaderStyle' },
            { value: 'Makanan (Rp)', style: 'HeaderStyle' },
            { value: 'Service Fee', style: 'HeaderStyle' },
            { value: 'Komisi (Rp)', style: 'HeaderStyle' },
            { value: 'Total GMV (Rp)', style: 'HeaderStyle' },
            { value: 'Status', style: 'HeaderStyle' }
          ]
        },
        ...data.transactionRows.map(t => ({
          cells: [
            { value: t.orderId, style: 'CellText' },
            { value: t.dateFor, style: 'CellText' },
            { value: t.customerName, style: 'CellText' },
            { value: t.childName, style: 'CellText' },
            { value: t.schoolName, style: 'CellText' },
            { value: t.routeId, style: 'CellText' },
            { value: t.deliveryMode, style: 'CellText' },
            { value: t.portions, type: 'Number', style: 'CellNum' },
            { value: t.foodSubtotal, type: 'Number', style: 'CellNum' },
            { value: t.serviceFee, type: 'Number', style: 'CellNum' },
            { value: t.commission, type: 'Number', style: 'CellNum' },
            { value: t.totalGMV, type: 'Number', style: 'CellNum' },
            { value: t.status, style: 'CellText' }
          ]
        }))
      ]
    };

    const xml = this.generateExcelXmlWorkbook([summarySheet, tenantSheet, routeSheet, txSheet]);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `Laporan_Penjualan_Platform_BekalGo_${dateStamp}.xls`;
    this.downloadXlsFile(filename, xml);

    if (window.soundFx) window.soundFx.playSuccess();
    if (window.app) window.app.showToast(`File ${filename} berhasil diunduh!`, 'success');
  }
}

window.bekalReports = new BekalReportsEngine();
