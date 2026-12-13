/**
 * Bekal Go - State Management & LocalStorage Persistence
 * Central data store for Customer, Merchant, and Admin
 */

const STORAGE_KEY = 'BEKAL_GO_STATE_V1';

// Initial Mock Data
const DEFAULT_STATE = {
  // Current logged in role: 'customer' | 'merchant' | 'admin'
  currentUser: {
    role: 'customer',
    id: 'user_sari',
    name: 'Ibu Sari Rahayu',
    email: 'sari.rahayu@bekalgo.id',
    phone: '0812-3456-7890',
    childName: 'Kenzo (Kelas 3B)',
    defaultSchoolId: 'SCH01',
    walletBalance: 135000,
  },

  // Registered customer profiles (for multi-account trial login)
  customers: [
    {
      id: 'user_sari',
      name: 'Ibu Sari Rahayu',
      email: 'sari.rahayu@bekalgo.id',
      phone: '0812-3456-7890',
      childName: 'Kenzo (Kelas 3B)',
      defaultSchoolId: 'SCH01',
      walletBalance: 135000
    },
    {
      id: 'user_ahmad',
      name: 'Bpk. Ahmad Fauzi',
      email: 'ahmad.fauzi@bekalgo.id',
      phone: '0813-9988-7711',
      childName: 'Nadia (Kelas 5A)',
      defaultSchoolId: 'SCH01',
      walletBalance: 185000
    }
  ],
  
  // Active merchant context (for Merchant dashboard)
  activeMerchantId: 'T01',

  // System Settings & Simulation Time
  systemSettings: {
    cutoffHour: 21, // 21:00 WIB
    serviceFee: 1000,
    merchantCommissionPercent: 3, // 3%
    isSimulatedPostCutoff: false, // If true, forces time to be after 21:00
    pickupSlots: [
      { id: 'slot_1', label: '06.00 - 06.15 WIB', desc: 'Cocok untuk masuk jam 06.30' },
      { id: 'slot_2', label: '06.15 - 06.30 WIB', desc: 'Slot terfavorit orang tua' },
      { id: 'slot_3', label: '06.30 - 06.45 WIB', desc: 'Pagi santai' },
      { id: 'slot_4', label: '06.45 - 07.00 WIB', desc: 'Jarak dekat sekolah' }
    ]
  },

  // Schools list in Sidoarjo
  schools: [
    {
      id: 'SCH01',
      name: 'SD Al-Falah Darussalam',
      address: 'Jl. Taman Pinang Indah Blok BB-1, Sidoarjo',
      routeId: 'ROUTE_A',
      bulkDropSupported: true,
      pickupPoint: 'Pos Lobi Utama / Drop & Go Gerbang Utara'
    },
    {
      id: 'SCH02',
      name: 'SMP Negeri 1 Sidoarjo',
      address: 'Jl. Ponti No. 9, Magersari, Sidoarjo',
      routeId: 'ROUTE_A',
      bulkDropSupported: true,
      pickupPoint: 'Drop Zone Satpam Timur'
    },
    {
      id: 'SCH03',
      name: 'SD Pucang 1 Sidoarjo',
      address: 'Jl. Raden Patah No. 88, Pucang, Sidoarjo',
      routeId: 'ROUTE_C',
      bulkDropSupported: true,
      pickupPoint: 'Pintu Gerbang Barat'
    },
    {
      id: 'SCH04',
      name: 'SD Kreatif The Nuri Buduran',
      address: 'Jl. Raya Buduran No. 15, Sidoarjo',
      routeId: 'ROUTE_C',
      bulkDropSupported: false,
      pickupPoint: 'Hanya Pick-Up Drive-Thru Tenant'
    }
  ],

  // Routes / Corridors
  routes: [
    {
      id: 'ROUTE_A',
      name: 'Koridor 1: Taman Pinang - Jl. Pahlawan',
      code: 'KOR-01',
      trafficDesc: 'Jalur padat pagi hari arah Al-Falah & GOR Sidoarjo',
      color: '#059669',
      dropPoints: ['Booth Taman Pinang A-1', 'Shelter Pahlawan 42', 'Lobi SD Al-Falah']
    },
    {
      id: 'ROUTE_B',
      name: 'Koridor 2: Kahuripan Nirwana - Lingkar Barat',
      code: 'KOR-02',
      trafficDesc: 'Rute perumahan sub-urban menuju akses tol Sidoarjo',
      color: '#D97706',
      dropPoints: ['Booth Kahuripan Avenue B-3', 'Pos Lingkar Barat 12']
    },
    {
      id: 'ROUTE_C',
      name: 'Koridor 3: Buduran - Jl. A. Yani - Pucang',
      code: 'KOR-03',
      trafficDesc: 'Akses arteri Surabaya-Sidoarjo jam 06.00-07.00',
      color: '#2563EB',
      dropPoints: ['Booth Buduran Square', 'Drop Zone Pucang 88']
    }
  ],

  // Tenants (Merchants)
  tenants: [
    {
      id: 'T01',
      name: 'Dapur Bu Nanik (Nasi Tradisional)',
      owner: 'Ibu Hj. Nanik S.',
      phone: '0813-8899-1122',
      rating: 4.9,
      reviewCount: 420,
      routeId: 'ROUTE_A',
      dropPointName: 'Booth Drop & Go Taman Pinang A-1 (Sebelah Pos Satpam Indah)',
      specialty: 'Nasi Uduk & Lontong Sayur Gurih',
      bankInfo: 'BCA 018-872-9901 a/n Nanik Sulistyowati',
      balancePending: 425000,
      balanceSettled: 3120000,
      monthlyGmv: 34500000,
      monthlyTxCount: 186,
      firstTxVoucherClaimed: true,
      badge: 'Tenant Paling Higienis',
      prepCapacityDaily: 50,
      photo: 'assets/logo.jpg'
    },
    {
      id: 'T02',
      name: 'Mas Dwi Roti Bakar & Susu Murni',
      owner: 'Dwi Prasetyo',
      phone: '0857-3322-4411',
      rating: 4.8,
      reviewCount: 310,
      routeId: 'ROUTE_A',
      dropPointName: 'Shelter Drop & Go Jl. Pahlawan No. 42 (Drive-thru Gerai)',
      specialty: 'Roti Gandum Panggang & Susu Pasteurisasi Sehat',
      bankInfo: 'Mandiri 141-00-1928374 a/n Dwi Prasetyo',
      balancePending: 280000,
      balanceSettled: 2450000,
      monthlyGmv: 22400000,
      monthlyTxCount: 142,
      firstTxVoucherClaimed: true,
      badge: 'Bahan Organik',
      prepCapacityDaily: 40,
      photo: 'assets/logo.jpg'
    },
    {
      id: 'T03',
      name: 'Bubur Ayam Cianjur Barokah',
      owner: 'Pak Mamat Barokah',
      phone: '0812-7766-5544',
      rating: 4.7,
      reviewCount: 195,
      routeId: 'ROUTE_B',
      dropPointName: 'Booth Kahuripan Avenue B-3',
      specialty: 'Bubur Ayam Gurih Kuah Kuning & Cakwe Gurih',
      bankInfo: 'BRI 001-928-118239 a/n Muhammad Mamat',
      balancePending: 0,
      balanceSettled: 0,
      monthlyGmv: 0,
      monthlyTxCount: 0,
      firstTxVoucherClaimed: false,
      badge: 'Mitra Baru (0 Transaksi)',
      prepCapacityDaily: 35,
      photo: 'assets/logo.jpg'
    },
    {
      id: 'T04',
      name: 'Bento Sehat Cilik (Kids Nutrition)',
      owner: 'dr. Anita (Ahli Gizi Anak)',
      phone: '0811-9922-8877',
      rating: 4.9,
      reviewCount: 260,
      routeId: 'ROUTE_C',
      dropPointName: 'Booth Buduran Square No. 5',
      specialty: 'Bento Karakter Seimbang Karbo-Protein-Sayur',
      bankInfo: 'BSI 718-293-8472 a/n Anita Wulandari',
      balancePending: 380000,
      balanceSettled: 3950000,
      monthlyGmv: 51200000,
      monthlyTxCount: 245,
      firstTxVoucherClaimed: true,
      badge: 'Rekomendasi Ahli Gizi',
      prepCapacityDaily: 45,
      photo: 'assets/logo.jpg'
    }
  ],

  // Breakfast Menus available for Pre-Order H-1
  menus: [
    {
      id: 'M01',
      tenantId: 'T01',
      name: 'Nasi Uduk Komplit Telur Balado & Orek Tempe',
      category: 'Nasi Tradisional',
      price: 16000,
      dailyQuota: 30,
      remainingQuota: 14,
      desc: 'Nasi uduk wangi daun pandan, telur balado bulat, orek tempe manis, serundeng kelapa, kerupuk, & sambal terpisah.',
      nutrition: { kalori: '420 kkal', protein: '16g', sayur: 'Timun & Daun Kemangi' },
      isHalal: true,
      isAvailable: true,
      tag: 'Favorit Anak'
    },
    {
      id: 'M02',
      tenantId: 'T01',
      name: 'Lontong Sayur Gurih Betawi Telur Puyuh',
      category: 'Nasi Tradisional',
      price: 18000,
      dailyQuota: 25,
      remainingQuota: 9,
      desc: 'Lontong lembut, sayur labu siam kuah santan gurih segar tidak pedas, telur puyuh 3 butir, tahu & bawang goreng.',
      nutrition: { kalori: '380 kkal', protein: '14g', sayur: 'Labu Siam & Kacang Panjang' },
      isHalal: true,
      isAvailable: true,
      tag: 'Hangat Pagi'
    },
    {
      id: 'M03',
      tenantId: 'T02',
      name: 'Roti Gandum Panggang Choco-Cheese + Susu UHT',
      category: 'Roti & Susu',
      price: 15000,
      dailyQuota: 35,
      remainingQuota: 22,
      desc: 'Roti tawar gandum utuh panggang mentega dengan isian cokelat lumer & keju cheddar parut, include 1 kotak Susu UHT 200ml.',
      nutrition: { kalori: '360 kkal', protein: '12g', kalsium: 'Tinggi Kalsium' },
      isHalal: true,
      isAvailable: true,
      tag: 'Praktis Mobil'
    },
    {
      id: 'M04',
      tenantId: 'T02',
      name: 'Club Sandwich Telur Mayones & Smoked Beef',
      category: 'Roti & Susu',
      price: 17000,
      dailyQuota: 25,
      remainingQuota: 11,
      desc: 'Sandwich 3 lapis dengan selada segar, tomat, telur dadar lembut, irisan smoked beef halal, keju & mayo ringan.',
      nutrition: { kalori: '390 kkal', protein: '18g', sayur: 'Selada & Tomat Ceri' },
      isHalal: true,
      isAvailable: true,
      tag: 'Tinggi Protein'
    },
    {
      id: 'M05',
      tenantId: 'T03',
      name: 'Bubur Ayam Barokah Komplit Cakwe & Telur Rebus',
      category: 'Bubur Sehat',
      price: 15000,
      dailyQuota: 30,
      remainingQuota: 16,
      desc: 'Bubur beras pandan wangi lembut, suwiran ayam kampung, kuah kuning gurih sedap, cakwe garing, kedelai goreng, & kerupuk.',
      nutrition: { kalori: '340 kkal', protein: '15g', tekstur: 'Mudah Dicerna' },
      isHalal: true,
      isAvailable: true,
      tag: 'Mudah Dicerna'
    },
    {
      id: 'M06',
      tenantId: 'T04',
      name: 'Bento Dino Nasi Kuning + Chicken Pop Nugget Sayur',
      category: 'Bento Sehat',
      price: 22000,
      dailyQuota: 25,
      remainingQuota: 8,
      desc: 'Nasi kuning rempah dicetak bentuk Dino imut, nugget ayam wortel buatan rumahan tanpa pengawet, sosis mini, brokoli kukus & saus tomat.',
      nutrition: { kalori: '450 kkal', protein: '19g', sayur: 'Wortel & Brokoli' },
      isHalal: true,
      isAvailable: true,
      tag: 'Bikin Anak Lahap'
    },
    {
      id: 'M07',
      tenantId: 'T04',
      name: 'Fruit Cup Segar + Madu Randu Murni',
      category: 'Pelengkap',
      price: 8000,
      dailyQuota: 40,
      remainingQuota: 28,
      desc: 'Potongan buah segar melon manis, apel fuji, anggur merah, & semangka, dilengkapi cocolan sachet madu murni.',
      nutrition: { kalori: '110 kkal', vitamin: 'Vitamin C & Antioksidan' },
      isHalal: true,
      isAvailable: true,
      tag: 'Ekstra Buah'
    }
  ],

  // Active & Past Orders
  orders: [
    {
      id: 'BKL-20261027-001',
      dateFor: '2026-10-28', // Besok Pagi
      customerName: 'Ibu Sari Rahayu',
      customerPhone: '0812-3456-7890',
      childName: 'Kenzo (Kelas 3B)',
      schoolId: 'SCH01',
      schoolName: 'SD Al-Falah Darussalam',
      deliveryMode: 'DROP_AND_GO', // or 'BULK_SCHOOL'
      pickupSlotId: 'slot_2',
      pickupSlotTime: '06.15 - 06.30 WIB',
      pickupLocationName: 'Booth Drop & Go Taman Pinang A-1',
      routeId: 'ROUTE_A',
      items: [
        {
          menuId: 'M01',
          name: 'Nasi Uduk Komplit Telur Balado & Orek Tempe',
          tenantId: 'T01',
          tenantName: 'Dapur Bu Nanik',
          qty: 1,
          price: 16000,
          notes: 'Sambal dipisah ya Bu'
        },
        {
          menuId: 'M07',
          name: 'Fruit Cup Segar + Madu Randu Murni',
          tenantId: 'T04',
          tenantName: 'Bento Sehat Cilik',
          qty: 1,
          price: 8000,
          notes: 'Buah dingin segar'
        }
      ],
      foodSubtotal: 24000,
      serviceFee: 1000,
      totalPayment: 25000,
      paymentMethod: 'BEKAL_WALLET',
      status: 'READY_FOR_PICKUP', // 'PENDING_CUTOFF', 'READY_FOR_PICKUP', 'COMPLETED', 'CANCELLED'
      createdAt: '2026-10-27T10:15:00',
      qrCodeData: 'BEKALGO-TICKET-001-SARI-KENZO',
      scannedAt: null,
      scannedByTenantId: null
    },
    {
      id: 'BKL-20261027-002',
      dateFor: '2026-10-28',
      customerName: 'Bpk. Ahmad Fauzi',
      customerPhone: '0813-9988-7711',
      childName: 'Nadia (Kelas 5A)',
      schoolId: 'SCH01',
      schoolName: 'SD Al-Falah Darussalam',
      deliveryMode: 'BULK_SCHOOL', // Drop-off massal ke sekolah langsung
      pickupSlotId: 'slot_1',
      pickupSlotTime: '06.15 WIB (Lobi Pos Satpam)',
      pickupLocationName: 'Bulk Drop-off Lobi SD Al-Falah Darussalam',
      routeId: 'ROUTE_A',
      items: [
        {
          menuId: 'M06',
          name: 'Bento Dino Nasi Kuning + Chicken Pop',
          tenantId: 'T04',
          tenantName: 'Bento Sehat Cilik',
          qty: 1,
          price: 22000,
          notes: 'Nasi banyakin sedikit'
        }
      ],
      foodSubtotal: 22000,
      serviceFee: 1000,
      totalPayment: 23000,
      paymentMethod: 'BEKAL_WALLET',
      status: 'READY_FOR_PICKUP',
      createdAt: '2026-10-27T11:00:00',
      qrCodeData: 'BEKALGO-TICKET-002-AHMAD-NADIA',
      scannedAt: null,
      scannedByTenantId: null
    },
    {
      id: 'BKL-20261026-999',
      dateFor: '2026-10-27',
      customerName: 'Ibu Sari Rahayu',
      customerPhone: '0812-3456-7890',
      childName: 'Kenzo (Kelas 3B)',
      schoolId: 'SCH01',
      schoolName: 'SD Al-Falah Darussalam',
      deliveryMode: 'DROP_AND_GO',
      pickupSlotId: 'slot_2',
      pickupSlotTime: '06.15 - 06.30 WIB',
      pickupLocationName: 'Booth Drop & Go Taman Pinang A-1',
      routeId: 'ROUTE_A',
      items: [
        {
          menuId: 'M03',
          name: 'Roti Gandum Panggang Choco-Cheese + Susu UHT',
          tenantId: 'T02',
          tenantName: 'Mas Dwi Roti Bakar',
          qty: 1,
          price: 15000,
          notes: 'Keju banyakin'
        }
      ],
      foodSubtotal: 15000,
      serviceFee: 1000,
      totalPayment: 16000,
      paymentMethod: 'BEKAL_WALLET',
      status: 'COMPLETED',
      createdAt: '2026-10-26T18:30:00',
      qrCodeData: 'BEKALGO-TICKET-999-SARI-PAST',
      scannedAt: '2026-10-27T06:22:15',
      scannedByTenantId: 'T02'
    }
  ],

  // Wallet Mutations Log
  walletHistory: [
    {
      id: 'WAL-01',
      type: 'TOPUP',
      amount: 100000,
      desc: 'Top Up BekalWallet via QRIS Mandiri',
      timestamp: '2026-10-26 14:20 WIB',
      status: 'SUCCESS'
    },
    {
      id: 'WAL-02',
      type: 'PAYMENT',
      amount: -16000,
      desc: 'Pembayaran Pre-Order BKL-20261026-999',
      timestamp: '2026-10-26 18:30 WIB',
      status: 'SUCCESS'
    },
    {
      id: 'WAL-03',
      type: 'TOPUP',
      amount: 75000,
      desc: 'Top Up BekalWallet via BCA Virtual Account',
      timestamp: '2026-10-27 09:10 WIB',
      status: 'SUCCESS'
    },
    {
      id: 'WAL-04',
      type: 'PAYMENT',
      amount: -24000,
      desc: 'Pembayaran Pre-Order BKL-20261027-001',
      timestamp: '2026-10-27 10:15 WIB',
      status: 'SUCCESS'
    }
  ],

  // Recurring Subscriptions (Pengunci Retensi Blueprint 3.A)
  subscriptions: [
    {
      id: 'SUB-01',
      customerName: 'Ibu Sari Rahayu',
      childName: 'Kenzo (Kelas 3B)',
      planType: 'PAKET_MINGGUAN_5HARI', // Senin-Jumat
      title: 'Paket Sarapan Gizi 5 Hari (Senin - Jumat)',
      daysCount: 5,
      totalAmount: 95000, // Diskon dari 105.000
      discountLabel: 'Hemat 10% & Anti Lupa',
      status: 'ACTIVE',
      nextScheduledDate: '2026-10-28',
      schoolName: 'SD Al-Falah Darussalam',
      autoDeduct: true
    }
  ],

  // Tenant CRM Push Notifications & Incentives
  crmNotifications: [
    {
      id: 'CRM-INIT-T01',
      tenantId: 'T01',
      type: 'GMV_30M_CHALLENGE',
      title: 'Push Notif Target Komisi 2%!',
      message: 'GMV bulan ini sudah menembus Rp34.500.000 (> Rp30 Juta). Capai total GMV Rp50.000.000 bulan ini untuk mendapat potongan komisi platform menjadi 2%!',
      time: 'Hari ini, 08:30 WIB',
      read: false
    },
    {
      id: 'CRM-INIT-T03',
      tenantId: 'T03',
      type: 'FIRST_TX_CASHBACK',
      title: 'Voucher Cashback Rp5.000 Transaksi Pertama!',
      message: 'Gerai Anda belum bertransaksi bulan ini. Aktifkan transaksi pertama Anda dan dapatkan Voucher Cashback Rp5.000 (Kode: BEKALFIRST5K) langsung ke saldo pencairan!',
      time: 'Hari ini, 07:00 WIB',
      read: false
    },
    {
      id: 'CRM-INIT-T04',
      tenantId: 'T04',
      type: 'GMV_50M_COMMISSION_2PCT',
      title: 'Selamat! Potongan Komisi 2% Aktif!',
      message: 'GMV bulan ini telah mencapai Rp51.200.000 (>= Rp50 Juta). Potongan komisi platform Anda resmi turun dari 3% menjadi 2%!',
      time: 'Kemarin, 21:05 WIB',
      read: false
    }
  ],

  // Dynamically onboarded merchant login accounts (created via Platform Admin)
  onboardedMerchantAccounts: [],

  // Activity Logs for Platform Audit
  systemLogs: [
    { id: 'LOG-01', time: '10:15 WIB', role: 'CUSTOMER', message: 'Ibu Sari membuat Pre-Order H-1 (BKL-20261027-001) - 2 Tenant Multi-Cart' },
    { id: 'LOG-02', time: '10:30 WIB', role: 'MERCHANT', message: 'Dapur Bu Nanik menerima alokasi 1 porsi Nasi Uduk' },
    { id: 'LOG-03', time: '11:00 WIB', role: 'CUSTOMER', message: 'Bpk. Ahmad Fauzi memilih Bulk School Drop-Off SD Al-Falah' },
    { id: 'LOG-04', time: '11:15 WIB', role: 'ADMIN', message: 'Validasi Koridor 1 selesai. Semua gerai Drop & Go status NORMAL' }
  ]
};

// Global Store Helper
class BekalGoStore {
  constructor() {
    this.state = this.loadState();
    this.listeners = [];
  }

  loadState() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        if (!parsed.customers) {
          parsed.customers = JSON.parse(JSON.stringify(DEFAULT_STATE.customers));
        }
        if (!parsed.crmNotifications) {
          parsed.crmNotifications = JSON.parse(JSON.stringify(DEFAULT_STATE.crmNotifications));
        }
        if (!parsed.onboardedMerchantAccounts) {
          parsed.onboardedMerchantAccounts = [];
        }
        if (Array.isArray(parsed.tenants)) {
          parsed.tenants.forEach(t => {
            const def = DEFAULT_STATE.tenants.find(d => d.id === t.id);
            if (def) {
              if (t.monthlyGmv == null) t.monthlyGmv = def.monthlyGmv;
              if (t.monthlyTxCount == null) t.monthlyTxCount = def.monthlyTxCount;
              if (t.firstTxVoucherClaimed == null) t.firstTxVoucherClaimed = def.firstTxVoucherClaimed;
            }
          });
        }
        return parsed;
      }
    } catch (e) {
      console.warn('Error loading state from localStorage:', e);
    }
    this.saveState(DEFAULT_STATE);
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }

  saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Error saving state:', e);
    }
  }

  getState() {
    return this.state;
  }

  updateState(updaterFn) {
    updaterFn(this.state);
    this.saveState(this.state);
    this.notify();
  }

  resetToDefault() {
    this.state = JSON.parse(JSON.stringify(DEFAULT_STATE));
    this.saveState(this.state);
    this.notify();
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify() {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  // Convenience helper methods
  setCurrentRole(role, extra = {}) {
    this.updateState(s => {
      s.currentUser.role = role;
      if (role === 'merchant' && extra.merchantId) {
        s.activeMerchantId = extra.merchantId;
      }
    });
  }

  syncAuthenticatedUser(session) {
    if (!session) return;
    this.updateState(s => {
      s.currentUser.role = session.role;
      s.currentUser.email = session.email;

      if (session.role === 'customer') {
        const customerProfile = (s.customers || []).find(c => c.id === session.userId)
          || (s.customers || [])[0];
        if (customerProfile) {
          s.currentUser.id = customerProfile.id;
          s.currentUser.name = customerProfile.name;
          s.currentUser.email = customerProfile.email;
          s.currentUser.phone = customerProfile.phone;
          s.currentUser.childName = customerProfile.childName;
          s.currentUser.defaultSchoolId = customerProfile.defaultSchoolId;
          s.currentUser.walletBalance = customerProfile.walletBalance;
        }
      } else if (session.role === 'merchant') {
        s.currentUser.id = session.userId;
        s.currentUser.name = session.name;
        if (session.merchantId) {
          s.activeMerchantId = session.merchantId;
        }
      } else if (session.role === 'admin') {
        s.currentUser.id = session.userId;
        s.currentUser.name = session.name;
      }
    });
  }

  setActiveMerchant(merchantId) {
    this.updateState(s => {
      s.activeMerchantId = merchantId;
    });
  }

  topupWallet(amount, method = 'QRIS') {
    this.updateState(s => {
      s.currentUser.walletBalance += amount;
      const activeCustomer = (s.customers || []).find(c => c.id === s.currentUser.id);
      if (activeCustomer) {
        activeCustomer.walletBalance = s.currentUser.walletBalance;
      }
      s.walletHistory.unshift({
        id: 'WAL-' + Date.now(),
        type: 'TOPUP',
        amount: amount,
        desc: `Top Up BekalWallet via ${method}`,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
        status: 'SUCCESS'
      });
      s.systemLogs.unshift({
        id: 'LOG-' + Date.now(),
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
        role: 'CUSTOMER',
        message: `${s.currentUser.name} melakukan Top Up saldo Rp${amount.toLocaleString('id-ID')} via ${method}`
      });
    });
  }

  addOrder(orderData) {
    this.updateState(s => {
      // Deduct wallet
      s.currentUser.walletBalance -= orderData.totalPayment;
      const activeCustomer = (s.customers || []).find(c => c.id === s.currentUser.id);
      if (activeCustomer) {
        activeCustomer.walletBalance = s.currentUser.walletBalance;
      }
      
      // Add wallet history
      s.walletHistory.unshift({
        id: 'WAL-' + Date.now(),
        type: 'PAYMENT',
        amount: -orderData.totalPayment,
        desc: `Pemesanan Pre-Order Bekal Go (${orderData.id})`,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
        status: 'SUCCESS'
      });

      // Update menu quotas & evaluate Tenant CRM milestones
      const tenantOrderTotals = {};
      orderData.items.forEach(item => {
        const menu = s.menus.find(m => m.id === item.menuId);
        if (menu && menu.remainingQuota > 0) {
          menu.remainingQuota = Math.max(0, menu.remainingQuota - item.qty);
        }
        tenantOrderTotals[item.tenantId] = (tenantOrderTotals[item.tenantId] || 0) + (item.price * item.qty);
      });

      Object.keys(tenantOrderTotals).forEach(tId => {
        this._applyTenantCrmProgress(s, tId, tenantOrderTotals[tId], 'PREORDER');
      });

      // Add to orders list
      s.orders.unshift(orderData);

      // Add system log
      s.systemLogs.unshift({
        id: 'LOG-' + Date.now(),
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
        role: 'CUSTOMER',
        message: `Pesanan Baru: ${orderData.id} oleh ${orderData.customerName} (${orderData.items.length} menu)`
      });
    });
  }

  scanAndCompleteOrder(ticketCode, scannedByTenantId) {
    let matchedOrder = null;
    this.updateState(s => {
      matchedOrder = s.orders.find(o => 
        (o.qrCodeData === ticketCode || o.id === ticketCode) && o.status !== 'CANCELLED'
      );

      if (matchedOrder) {
        matchedOrder.status = 'COMPLETED';
        matchedOrder.scannedAt = new Date().toISOString();
        matchedOrder.scannedByTenantId = scannedByTenantId;

        // Credit tenant balance
        const tenant = s.tenants.find(t => t.id === scannedByTenantId);
        const tenantTotal = matchedOrder.items
          .filter(i => i.tenantId === scannedByTenantId)
          .reduce((sum, i) => sum + (i.price * i.qty), 0);

        if (tenant && tenantTotal > 0) {
          const commissionPct = this.getTenantCommissionPercent(tenant, s);
          const commission = tenantTotal * (commissionPct / 100);
          const net = tenantTotal - commission;
          tenant.balancePending = Math.max(0, tenant.balancePending - net);
          tenant.balanceSettled += net;
        }

        s.systemLogs.unshift({
          id: 'LOG-' + Date.now(),
          time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
          role: 'MERCHANT',
          message: `QR Scanned & Handed Over: Tiket ${matchedOrder.id} untuk ${matchedOrder.childName} berhasil dipindai tenant ${scannedByTenantId}`
        });
      }
    });

    return matchedOrder;
  }

  getTenantCommissionPercent(tenantOrId, stateRef = null) {
    const s = stateRef || this.state;
    const tenant = typeof tenantOrId === 'string'
      ? (s.tenants || []).find(t => t.id === tenantOrId)
      : tenantOrId;
    if (tenant && (tenant.monthlyGmv || 0) >= 50000000) {
      return 2;
    }
    return (s.systemSettings && s.systemSettings.merchantCommissionPercent) || 3;
  }

  _applyTenantCrmProgress(s, tenantId, gmvDelta, sourceLabel = 'ORDER') {
    const tenant = (s.tenants || []).find(t => t.id === tenantId);
    if (!tenant) return null;

    if (!s.crmNotifications) s.crmNotifications = [];
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    const prevGmv = tenant.monthlyGmv || 0;
    const prevTx = tenant.monthlyTxCount || 0;
    const events = [];

    // Rule 1: Tenant with 0 prior transactions gets Rp5.000 cashback voucher on 1st transaction
    if (prevTx === 0 && !tenant.firstTxVoucherClaimed) {
      tenant.firstTxVoucherClaimed = true;
      tenant.balanceSettled = (tenant.balanceSettled || 0) + 5000;
      const notif = {
        id: 'CRM-' + Date.now() + '-' + tenantId + '-VOUCHER',
        tenantId,
        type: 'FIRST_TX_CASHBACK_CLAIMED',
        title: 'Cashback Transaksi Pertama Rp5.000 Cair!',
        message: `Selamat ${tenant.name}! Voucher Cashback Rp5.000 (BEKALFIRST5K) untuk transaksi pertama telah dikreditkan ke saldo pencairan Anda.`,
        time: nowTime,
        read: false
      };
      s.crmNotifications.unshift(notif);
      s.systemLogs.unshift({
        id: 'LOG-' + Date.now() + '-CRM1',
        time: nowTime,
        role: 'ADMIN',
        message: `CRM Auto-Reward: ${tenant.name} menerima Voucher Cashback Rp5.000 pada transaksi pertama.`
      });
      events.push(notif);
    }

    tenant.monthlyTxCount = prevTx + 1;
    tenant.monthlyGmv = prevGmv + (gmvDelta || 0);

    // Rule 2: GMV crosses > 30.000.000 -> Push Notif target 50.000.000 for 2% commission
    if (prevGmv <= 30000000 && tenant.monthlyGmv > 30000000 && tenant.monthlyGmv < 50000000) {
      const notif = {
        id: 'CRM-' + Date.now() + '-' + tenantId + '-30M',
        tenantId,
        type: 'GMV_30M_CHALLENGE',
        title: 'Push Notif: Target Komisi 2% Terbuka!',
        message: `Selamat! GMV ${tenant.name} bulan ini menembus Rp${tenant.monthlyGmv.toLocaleString('id-ID')} (> Rp30 Juta). Capai GMV total Rp50.000.000 dalam sebulan untuk potongan komisi platform menjadi 2%!`,
        time: nowTime,
        read: false
      };
      s.crmNotifications.unshift(notif);
      s.systemLogs.unshift({
        id: 'LOG-' + Date.now() + '-CRM2',
        time: nowTime,
        role: 'ADMIN',
        message: `CRM Push Notif: ${tenant.name} melewati GMV Rp30 Juta (tawaran komisi 2% di Rp50 Juta).`
      });
      events.push(notif);
    }

    // Rule 3: GMV reaches >= 50.000.000 -> Commission automatically becomes 2%
    if (prevGmv < 50000000 && tenant.monthlyGmv >= 50000000) {
      const notif = {
        id: 'CRM-' + Date.now() + '-' + tenantId + '-50M',
        tenantId,
        type: 'GMV_50M_COMMISSION_2PCT',
        title: 'Target 50 Juta Tercapai! Komisi Turun Jadi 2%',
        message: `Luar biasa! GMV ${tenant.name} mencapai Rp${tenant.monthlyGmv.toLocaleString('id-ID')}. Potongan komisi platform resmi turun dari 3% menjadi 2%!`,
        time: nowTime,
        read: false
      };
      s.crmNotifications.unshift(notif);
      s.systemLogs.unshift({
        id: 'LOG-' + Date.now() + '-CRM3',
        time: nowTime,
        role: 'ADMIN',
        message: `CRM Tier Upgrade: ${tenant.name} mencapai GMV Rp50 Juta! Komisi platform turun menjadi 2%.`
      });
      events.push(notif);
    }

    return events;
  }

  simulateTenantCrmProgress(tenantId, gmvDelta) {
    let generatedEvents = [];
    this.updateState(s => {
      generatedEvents = this._applyTenantCrmProgress(s, tenantId, gmvDelta, 'SIMULATION') || [];
    });
    return generatedEvents;
  }

  pushTenantCrmNotification(tenantId, customNotif) {
    this.updateState(s => {
      if (!s.crmNotifications) s.crmNotifications = [];
      const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
      s.crmNotifications.unshift({
        id: 'CRM-' + Date.now() + '-' + tenantId,
        tenantId,
        type: customNotif.type,
        title: customNotif.title,
        message: customNotif.message,
        time: nowTime,
        read: false
      });
      s.systemLogs.unshift({
        id: 'LOG-' + Date.now(),
        time: nowTime,
        role: 'ADMIN',
        message: `CRM Push Notif dikirim ke ${tenantId}: ${customNotif.title}`
      });
    });
  }

  markTenantCrmRead(notifId) {
    this.updateState(s => {
      const n = (s.crmNotifications || []).find(item => item.id === notifId);
      if (n) n.read = true;
    });
  }

  onboardNewTenant(payload) {
    const cleanEmail = (payload.email || '').trim().toLowerCase();
    const cleanName = (payload.name || '').trim();
    const cleanOwner = (payload.owner || '').trim();

    if (!cleanName || !cleanOwner || !cleanEmail || !payload.password) {
      return { ok: false, error: 'Nama gerai, pemilik, email login, dan kata sandi wajib diisi.' };
    }

    // Check duplicate email against auth & existing onboarded accounts
    if (window.bekalAuth && window.bekalAuth.findAccountByEmail(cleanEmail)) {
      return { ok: false, error: `Email ${cleanEmail} sudah terdaftar. Gunakan email lain.` };
    }

    let createdTenant = null;
    let createdMenu = null;
    let createdAccount = null;

    this.updateState(s => {
      if (!s.onboardedMerchantAccounts) s.onboardedMerchantAccounts = [];
      if (!s.crmNotifications) s.crmNotifications = [];

      // Generate next Tenant ID (T05, T06, ...)
      const maxTNum = s.tenants.reduce((max, t) => {
        const m = /^T(\d+)$/.exec(t.id);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 4);
      const nextTenantId = 'T' + String(maxTNum + 1).padStart(2, '0');

      // Generate next Menu ID (M08, M09, ...)
      const maxMNum = s.menus.reduce((max, mItem) => {
        const m = /^M(\d+)$/.exec(mItem.id);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 7);
      const nextMenuId = 'M' + String(maxMNum + 1).padStart(2, '0');

      const routeObj = (s.routes || []).find(r => r.id === payload.routeId) || s.routes[0];
      const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';

      createdTenant = {
        id: nextTenantId,
        name: cleanName,
        owner: cleanOwner,
        phone: (payload.phone || '0812-0000-0000').trim(),
        loginEmail: cleanEmail,
        rating: 5.0,
        reviewCount: 0,
        routeId: routeObj ? routeObj.id : 'ROUTE_A',
        dropPointName: (payload.dropPointName || 'Booth Drop & Go Mitra Baru').trim(),
        specialty: (payload.specialty || 'Sarapan Sehat Pagi H-1').trim(),
        bankInfo: (payload.bankInfo || 'BCA 000-000-0000 a/n ' + cleanOwner).trim(),
        balancePending: 0,
        balanceSettled: 0,
        monthlyGmv: 0,
        monthlyTxCount: 0,
        firstTxVoucherClaimed: false,
        isNewlyOnboarded: true,
        onboardedAt: new Date().toISOString(),
        badge: 'Mitra Baru (Onboarded)',
        prepCapacityDaily: parseInt(payload.prepCapacityDaily, 10) || 40,
        photo: 'assets/logo.jpg'
      };

      s.tenants.push(createdTenant);

      // Register initial menu so customers can immediately order from new tenant
      if (payload.menuName && payload.menuName.trim()) {
        const menuQuota = parseInt(payload.menuQuota, 10) || 25;
        createdMenu = {
          id: nextMenuId,
          tenantId: nextTenantId,
          name: payload.menuName.trim(),
          category: payload.menuCategory || 'Nasi Tradisional',
          price: parseInt(payload.menuPrice, 10) || 15000,
          dailyQuota: menuQuota,
          remainingQuota: menuQuota,
          desc: (payload.menuDesc || `${payload.menuName.trim()} disiapkan fresh sebelum fajar oleh ${cleanName}.`).trim(),
          nutrition: {
            kalori: (payload.menuCalories || '390 kkal').trim(),
            protein: (payload.menuProtein || '15g').trim()
          },
          isHalal: true,
          isAvailable: true,
          tag: 'Mitra Baru'
        };
        s.menus.push(createdMenu);
      }

      // Register Merchant login credential
      createdAccount = {
        id: 'merchant_' + nextTenantId.toLowerCase(),
        role: 'merchant',
        merchantId: nextTenantId,
        email: cleanEmail,
        password: (payload.password || 'mitra123').trim(),
        name: cleanName,
        subtitle: `${cleanOwner} • ${createdTenant.dropPointName}`,
        badge: `${routeObj ? routeObj.code : 'KOR'} • Baru`
      };
      s.onboardedMerchantAccounts.push(createdAccount);

      // CRM Auto-Welcome Voucher Rp5.000 (0 transactions)
      s.crmNotifications.unshift({
        id: 'CRM-ONBOARD-' + Date.now() + '-' + nextTenantId,
        tenantId: nextTenantId,
        type: 'FIRST_TX_CASHBACK',
        title: 'Selamat Bergabung! Voucher Cashback Rp5.000 Aktif',
        message: `${cleanName} resmi aktif di Bekal Go! Karena belum memiliki transaksi, Anda berhak mendapat Voucher Cashback Rp5.000 (BEKALFIRST5K) pada transaksi pertama.`,
        time: nowTime,
        read: false
      });

      // Add system log
      s.systemLogs.unshift({
        id: 'LOG-' + Date.now(),
        time: nowTime,
        role: 'ADMIN',
        message: `Onboarding Tenant Baru: ${cleanName} (${nextTenantId}) di ${createdTenant.routeId} dengan akun login ${cleanEmail}`
      });
    });

    return { ok: true, tenant: createdTenant, menu: createdMenu, account: createdAccount };
  }

  toggleSimulationCutoff(isPostCutoff) {
    this.updateState(s => {
      s.systemSettings.isSimulatedPostCutoff = isPostCutoff;
      s.systemLogs.unshift({
        id: 'LOG-' + Date.now(),
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
        role: 'ADMIN',
        message: `Simulasi Waktu Sistem diubah: ${isPostCutoff ? 'SETELAH CUT-OFF (21:05 WIB - Pesanan Ditutup)' : 'SEBELUM CUT-OFF (19:30 WIB - Pre-Order Terbuka)'}`
      });
    });
  }
}

// Export singleton to window
window.bekalStore = new BekalGoStore();
