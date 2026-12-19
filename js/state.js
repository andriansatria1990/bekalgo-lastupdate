/**
 * Bekal Go - State Management & LocalStorage Persistence
 * Central data store for Customer, Merchant, and Admin
 */

const STORAGE_KEY = 'BEKAL_GO_STATE_V1';

// Real-Time WIB (Asia/Jakarta) Date/Time Helpers
function getWibDatePartsHelper(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'long'
    }).formatToParts(date);

    const map = {};
    parts.forEach(p => { map[p.type] = p.value; });
    const year = parseInt(map.year, 10);
    const month = parseInt(map.month, 10);
    const day = parseInt(map.day, 10);
    const hours = parseInt(map.hour, 10) % 24;
    const minutes = parseInt(map.minute, 10);
    const seconds = parseInt(map.second, 10);

    const hh = String(hours).padStart(2, '0');
    const mm = String(minutes).padStart(2, '0');
    const ss = String(seconds).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const mo = String(month).padStart(2, '0');

    const dayNameMap = {
      Sunday: 'Minggu',
      Monday: 'Senin',
      Tuesday: 'Selasa',
      Wednesday: 'Rabu',
      Thursday: 'Kamis',
      Friday: 'Jumat',
      Saturday: 'Sabtu'
    };
    const monthShortId = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const weekdayId = dayNameMap[map.weekday] || map.weekday || '';
    const formattedDateLong = `${weekdayId ? weekdayId + ', ' : ''}${dd} ${monthShortId[month - 1] || mo} ${year}`;

    return {
      year,
      month,
      day,
      hours,
      minutes,
      seconds,
      weekday: weekdayId,
      isoDate: `${year}-${mo}-${dd}`,
      formattedTime: `${hh}:${mm}:${ss} WIB`,
      formattedShort: `${hh}:${mm} WIB`,
      formattedDate: `${dd}/${mo}/${year}`,
      formattedDateLong,
      formattedFull: `${formattedDateLong} • ${hh}:${mm}:${ss} WIB`
    };
  } catch (e) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();
    const hh = String(hours).padStart(2, '0');
    const mm = String(minutes).padStart(2, '0');
    const ss = String(seconds).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const mo = String(month).padStart(2, '0');
    return {
      year,
      month,
      day,
      hours,
      minutes,
      seconds,
      weekday: '',
      isoDate: `${year}-${mo}-${dd}`,
      formattedTime: `${hh}:${mm}:${ss} WIB`,
      formattedShort: `${hh}:${mm} WIB`,
      formattedDate: `${dd}/${mo}/${year}`,
      formattedDateLong: `${dd}/${mo}/${year}`,
      formattedFull: `${dd}/${mo}/${year} • ${hh}:${mm}:${ss} WIB`
    };
  }
}

function getWibOffsetIsoHelper(daysOffset = 0, baseDate = new Date()) {
  const shifted = new Date(baseDate.getTime() + (daysOffset * 86400000));
  return getWibDatePartsHelper(shifted).isoDate;
}

const _NOW_WIB = getWibDatePartsHelper();
const _TODAY_WIB_ISO = _NOW_WIB.isoDate;
const _TOMORROW_WIB_ISO = getWibOffsetIsoHelper(1);
const _YESTERDAY_WIB_ISO = getWibOffsetIsoHelper(-1);
const _TODAY_COMPACT = _TODAY_WIB_ISO.replace(/-/g, '');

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

  // System Settings & Real-Time Cut-Off
  systemSettings: {
    cutoffHour: 21, // 21:00 WIB
    serviceFee: 1000,
    merchantCommissionPercent: 3, // 3%
    timeMode: 'REALTIME', // 'REALTIME' | 'SIMULATED_PRE' | 'SIMULATED_POST'
    isSimulatedPostCutoff: false, // Kept synced for backward compatibility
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
      dateFor: _TOMORROW_WIB_ISO, // Besok Pagi (Real-Time WIB)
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
      createdAt: `${_TODAY_WIB_ISO}T10:15:00+07:00`,
      qrCodeData: 'BEKALGO-TICKET-001-SARI-KENZO',
      scannedAt: null,
      scannedByTenantId: null
    },
    {
      id: 'BKL-20261027-002',
      dateFor: _TOMORROW_WIB_ISO,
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
      createdAt: `${_TODAY_WIB_ISO}T11:00:00+07:00`,
      qrCodeData: 'BEKALGO-TICKET-002-AHMAD-NADIA',
      scannedAt: null,
      scannedByTenantId: null
    },
    {
      id: 'BKL-20261026-999',
      dateFor: _TODAY_WIB_ISO,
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
      createdAt: `${_YESTERDAY_WIB_ISO}T18:30:00+07:00`,
      qrCodeData: 'BEKALGO-TICKET-999-SARI-PAST',
      scannedAt: `${_TODAY_WIB_ISO}T06:22:15+07:00`,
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
      timestamp: `${_YESTERDAY_WIB_ISO} 14:20 WIB`,
      status: 'SUCCESS'
    },
    {
      id: 'WAL-02',
      type: 'PAYMENT',
      amount: -16000,
      desc: 'Pembayaran Pre-Order BKL-20261026-999',
      timestamp: `${_YESTERDAY_WIB_ISO} 18:30 WIB`,
      status: 'SUCCESS'
    },
    {
      id: 'WAL-03',
      type: 'TOPUP',
      amount: 75000,
      desc: 'Top Up BekalWallet via BCA Virtual Account',
      timestamp: `${_TODAY_WIB_ISO} 09:10 WIB`,
      status: 'SUCCESS'
    },
    {
      id: 'WAL-04',
      type: 'PAYMENT',
      amount: -24000,
      desc: 'Pembayaran Pre-Order BKL-20261027-001',
      timestamp: `${_TODAY_WIB_ISO} 10:15 WIB`,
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
      nextScheduledDate: _TOMORROW_WIB_ISO,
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

  // Dynamically onboarded customer login accounts (created automatically AFTER Platform Admin verification)
  onboardedCustomerAccounts: [],

  // Self-registered customer (parent) applications awaiting Platform Admin verification
  customerApplications: [
    {
      id: `CUST-APP-${_TODAY_COMPACT}-001`,
      status: 'PENDING_VERIFICATION', // 'PENDING_VERIFICATION' | 'APPROVED' | 'REJECTED'
      submittedAt: new Date().toISOString(),
      submittedAtLabel: `${_NOW_WIB.formattedDate} ${_NOW_WIB.formattedShort}`,
      reviewedAt: null,
      reviewedAtLabel: null,
      reviewedBy: null,
      reviewNote: '',
      approvedCustomerId: null,
      name: 'Ibu Maya Puspita',
      phone: '0813-2233-4455',
      childName: 'Raka (Kelas 2A)',
      defaultSchoolId: 'SCH01',
      preferredDeliveryMode: 'DROP_AND_GO',
      allergyNote: 'Tidak pedas, tanpa kacang',
      email: 'maya.puspita@bekalgo.id',
      password: 'password123',
      termsAgreed: true
    }
  ],

  // Dynamically onboarded merchant login accounts (created automatically AFTER Platform Admin verification)
  onboardedMerchantAccounts: [],

  // Self-registered tenant applications awaiting Platform Admin verification
  tenantApplications: [
    {
      id: `APP-${_TODAY_COMPACT}-001`,
      status: 'PENDING_VERIFICATION', // 'PENDING_VERIFICATION' | 'APPROVED' | 'REJECTED'
      submittedAt: new Date().toISOString(),
      submittedAtLabel: `${_NOW_WIB.formattedDate} ${_NOW_WIB.formattedShort}`,
      reviewedAt: null,
      reviewedAtLabel: null,
      reviewedBy: null,
      reviewNote: '',
      approvedTenantId: null,
      approvedMenuId: null,
      name: 'Warung Nasi Pecel Bu Tin',
      owner: 'Ibu Tin Kartini',
      phone: '0812-5544-3322',
      prepCapacityDaily: 45,
      routeId: 'ROUTE_A',
      dropPointName: 'Booth Drop & Go Taman Pinang B-2',
      specialty: 'Nasi Pecel Madiun & Ayam Suwir Sehat',
      email: 'pecel.butin@mitra.bekalgo.id',
      password: 'mitra123',
      bankInfo: 'BCA 018-555-7788 a/n Tin Kartini',
      hygieneDeclared: true,
      qrScannerReady: true,
      menuName: 'Nasi Pecel Komplit Ayam Suwir + Telur',
      menuCategory: 'Nasi Tradisional',
      menuPrice: 15000,
      menuQuota: 30,
      menuCalories: '400 kkal',
      menuProtein: '16g',
      menuDesc: 'Nasi pecel bumbu kacang tidak pedas dengan sayur segar, ayam suwir, dan telur rebus ramah anak.'
    }
  ],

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
        if (!parsed.onboardedCustomerAccounts) {
          parsed.onboardedCustomerAccounts = [];
        }
        if (!Array.isArray(parsed.customerApplications)) {
          const alreadyCustomerEmails = new Set(
            (parsed.onboardedCustomerAccounts || []).map(a => (a.email || '').toLowerCase())
          );
          parsed.customerApplications = JSON.parse(JSON.stringify(DEFAULT_STATE.customerApplications))
            .filter(app => !alreadyCustomerEmails.has((app.email || '').toLowerCase()));
        }
        if (!parsed.onboardedMerchantAccounts) {
          parsed.onboardedMerchantAccounts = [];
        }
        if (!Array.isArray(parsed.tenantApplications)) {
          const alreadyOnboardedEmails = new Set(
            (parsed.onboardedMerchantAccounts || []).map(a => (a.email || '').toLowerCase())
          );
          parsed.tenantApplications = JSON.parse(JSON.stringify(DEFAULT_STATE.tenantApplications))
            .filter(app => !alreadyOnboardedEmails.has((app.email || '').toLowerCase()));
        }
        // Always boot strictly in REALTIME WIB mode on page load
        if (!parsed.systemSettings) {
          parsed.systemSettings = JSON.parse(JSON.stringify(DEFAULT_STATE.systemSettings));
        }
        parsed.systemSettings.timeMode = 'REALTIME';
        parsed.systemSettings.isSimulatedPostCutoff = false;

        // Refresh stale static sample dates in old localStorage snapshots to real-time WIB dates
        if (Array.isArray(parsed.orders)) {
          const todayIso = getWibOffsetIsoHelper(0);
          const tomorrowIso = getWibOffsetIsoHelper(1);
          parsed.orders.forEach(o => {
            if ((o.id === 'BKL-20261027-001' || o.id === 'BKL-20261027-002') && o.dateFor === '2026-10-28') {
              o.dateFor = tomorrowIso;
            }
            if (o.id === 'BKL-20261026-999' && o.dateFor === '2026-10-27') {
              o.dateFor = todayIso;
            }
          });
        }
        if (Array.isArray(parsed.subscriptions)) {
          const tomorrowIso = getWibOffsetIsoHelper(1);
          parsed.subscriptions.forEach(sub => {
            if (sub.id === 'SUB-01' && sub.nextScheduledDate === '2026-10-28') {
              sub.nextScheduledDate = tomorrowIso;
            }
          });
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
          s.currentUser.preferredDeliveryMode = customerProfile.preferredDeliveryMode || 'DROP_AND_GO';
          s.currentUser.allergyNote = customerProfile.allergyNote || '';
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
      const clock = this.getWibClockParts();
      s.walletHistory.unshift({
        id: 'WAL-' + Date.now(),
        type: 'TOPUP',
        amount: amount,
        desc: `Top Up BekalWallet via ${method}`,
        timestamp: `${clock.formattedDate} ${clock.formattedShort}`,
        status: 'SUCCESS'
      });
      s.systemLogs.unshift({
        id: 'LOG-' + Date.now(),
        time: clock.formattedShort,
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
      const clock = this.getWibClockParts();
      s.walletHistory.unshift({
        id: 'WAL-' + Date.now(),
        type: 'PAYMENT',
        amount: -orderData.totalPayment,
        desc: `Pemesanan Pre-Order Bekal Go (${orderData.id})`,
        timestamp: `${clock.formattedDate} ${clock.formattedShort}`,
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
        time: clock.formattedShort,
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
          time: this.getWibClockParts().formattedShort,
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
    const nowTime = this.getWibClockParts().formattedShort;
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
      const nowTime = this.getWibClockParts().formattedShort;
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

  getTenantApplicationByEmail(email) {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail) return null;
    const apps = this.state.tenantApplications || [];
    return apps.find(a => (a.email || '').toLowerCase() === cleanEmail) || null;
  }

  submitTenantRegistration(payload) {
    const cleanEmail = (payload.email || '').trim().toLowerCase();
    const cleanName = (payload.name || '').trim();
    const cleanOwner = (payload.owner || '').trim();
    const cleanPhone = (payload.phone || '').trim();
    const cleanPassword = (payload.password || '').trim();
    const cleanBank = (payload.bankInfo || '').trim();
    const cleanDropPoint = (payload.dropPointName || '').trim();
    const cleanMenuName = (payload.menuName || '').trim();

    if (!cleanName || !cleanOwner || !cleanPhone || !cleanEmail || !cleanPassword || !cleanBank || !cleanMenuName) {
      return {
        ok: false,
        error: 'Mohon lengkapi seluruh data wajib (nama gerai, pemilik, WhatsApp, email, kata sandi, rekening bank, dan menu pertama).'
      };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Format email tidak valid. Contoh: nama.gerai@mitra.bekalgo.id' };
    }

    if (cleanPassword.length < 6) {
      return { ok: false, error: 'Kata sandi minimal 6 karakter.' };
    }

    if (!payload.hygieneDeclared || !payload.qrScannerReady) {
      return { ok: false, error: 'Anda wajib menyetujui pernyataan kesiapan higienitas dapur & perangkat scanner QR.' };
    }

    // Check duplicate against active accounts
    if (window.bekalAuth && window.bekalAuth.findAccountByEmail(cleanEmail)) {
      return { ok: false, error: `Email ${cleanEmail} sudah aktif terdaftar. Silakan masuk lewat Login Mitra atau gunakan email lain.` };
    }

    // Check duplicate against pending or approved applications
    const existingApp = this.getTenantApplicationByEmail(cleanEmail);
    if (existingApp && existingApp.status === 'PENDING_VERIFICATION') {
      return {
        ok: false,
        error: `Email ${cleanEmail} sudah mengajukan pendaftaran (${existingApp.id}) dan sedang menunggu verifikasi Platform Admin.`
      };
    }
    if (existingApp && existingApp.status === 'APPROVED') {
      return { ok: false, error: `Email ${cleanEmail} sudah disetujui dan aktif. Silakan masuk lewat halaman Login Mitra.` };
    }

    let createdApp = null;
    this.updateState(s => {
      if (!Array.isArray(s.tenantApplications)) s.tenantApplications = [];
      const clock = this.getWibClockParts();
      const dateCompact = clock.formattedDate.split('/').reverse().join('');
      const seq = String(s.tenantApplications.length + 1).padStart(3, '0');
      const routeObj = (s.routes || []).find(r => r.id === payload.routeId) || s.routes[0];

      createdApp = {
        id: `APP-${dateCompact}-${seq}`,
        status: 'PENDING_VERIFICATION',
        submittedAt: new Date().toISOString(),
        submittedAtLabel: `${clock.formattedDate} ${clock.formattedShort}`,
        reviewedAt: null,
        reviewedAtLabel: null,
        reviewedBy: null,
        reviewNote: '',
        approvedTenantId: null,
        approvedMenuId: null,
        name: cleanName,
        owner: cleanOwner,
        phone: cleanPhone,
        prepCapacityDaily: parseInt(payload.prepCapacityDaily, 10) || 40,
        routeId: routeObj ? routeObj.id : 'ROUTE_A',
        dropPointName: cleanDropPoint || 'Booth Drop & Go Mitra Baru',
        specialty: (payload.specialty || 'Sarapan Sehat Pagi H-1').trim(),
        email: cleanEmail,
        password: cleanPassword,
        bankInfo: cleanBank,
        hygieneDeclared: !!payload.hygieneDeclared,
        qrScannerReady: !!payload.qrScannerReady,
        menuName: cleanMenuName,
        menuCategory: payload.menuCategory || 'Nasi Tradisional',
        menuPrice: Math.max(5000, parseInt(payload.menuPrice, 10) || 15000),
        menuQuota: Math.max(5, parseInt(payload.menuQuota, 10) || 25),
        menuCalories: (payload.menuCalories || '390 kkal').trim(),
        menuProtein: (payload.menuProtein || '15g').trim(),
        menuDesc: (payload.menuDesc || `${cleanMenuName} disiapkan fresh sebelum fajar oleh ${cleanName}.`).trim()
      };

      s.tenantApplications.unshift(createdApp);
      s.systemLogs.unshift({
        id: 'LOG-' + Date.now(),
        time: clock.formattedShort,
        role: 'MERCHANT',
        message: `Registrasi Mandiri Tenant Baru: ${cleanName} (${createdApp.id} • ${cleanEmail}) menunggu verifikasi Platform Admin.`
      });
    });

    return { ok: true, application: createdApp };
  }

  verifyTenantApplication(applicationId, options = {}) {
    const appItem = (this.state.tenantApplications || []).find(a => a.id === applicationId);
    if (!appItem) {
      return { ok: false, error: 'Data pengajuan tenant tidak ditemukan.' };
    }
    if (appItem.status !== 'PENDING_VERIFICATION') {
      return { ok: false, error: `Pengajuan ${appItem.id} sudah diproses sebelumnya (${appItem.status}).` };
    }
    if (window.bekalAuth && window.bekalAuth.findAccountByEmail(appItem.email)) {
      return { ok: false, error: `Email ${appItem.email} sudah terdaftar pada akun aktif lain.` };
    }

    let createdTenant = null;
    let createdMenu = null;
    let createdAccount = null;
    let updatedApp = null;

    this.updateState(s => {
      if (!s.onboardedMerchantAccounts) s.onboardedMerchantAccounts = [];
      if (!s.crmNotifications) s.crmNotifications = [];

      const target = s.tenantApplications.find(a => a.id === applicationId);
      if (!target) return;

      const maxTNum = s.tenants.reduce((max, t) => {
        const m = /^T(\d+)$/.exec(t.id);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 4);
      const nextTenantId = 'T' + String(maxTNum + 1).padStart(2, '0');

      const maxMNum = s.menus.reduce((max, mItem) => {
        const m = /^M(\d+)$/.exec(mItem.id);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 7);
      const nextMenuId = 'M' + String(maxMNum + 1).padStart(2, '0');

      const routeObj = (s.routes || []).find(r => r.id === target.routeId) || s.routes[0];
      const clock = this.getWibClockParts();
      const verifierName = (options.verifierName || (s.currentUser && s.currentUser.name) || 'Platform Admin').trim();
      const reviewNote = (options.note || 'Seluruh data & kesiapan operasional telah diverifikasi dan disetujui.').trim();

      createdTenant = {
        id: nextTenantId,
        name: target.name,
        owner: target.owner,
        phone: target.phone,
        loginEmail: target.email,
        rating: 5.0,
        reviewCount: 0,
        routeId: routeObj ? routeObj.id : 'ROUTE_A',
        dropPointName: target.dropPointName,
        specialty: target.specialty,
        bankInfo: target.bankInfo,
        balancePending: 0,
        balanceSettled: 0,
        monthlyGmv: 0,
        monthlyTxCount: 0,
        firstTxVoucherClaimed: false,
        isNewlyOnboarded: true,
        verifiedFromAppId: target.id,
        verifiedBy: verifierName,
        onboardedAt: new Date().toISOString(),
        badge: 'Mitra Baru (Terverifikasi)',
        prepCapacityDaily: target.prepCapacityDaily || 40,
        photo: 'assets/logo.jpg'
      };
      s.tenants.push(createdTenant);

      if (target.menuName && target.menuName.trim()) {
        const menuQuota = target.menuQuota || 25;
        createdMenu = {
          id: nextMenuId,
          tenantId: nextTenantId,
          name: target.menuName.trim(),
          category: target.menuCategory || 'Nasi Tradisional',
          price: target.menuPrice || 15000,
          dailyQuota: menuQuota,
          remainingQuota: menuQuota,
          desc: target.menuDesc || `${target.menuName.trim()} disiapkan fresh sebelum fajar oleh ${target.name}.`,
          nutrition: {
            kalori: target.menuCalories || '390 kkal',
            protein: target.menuProtein || '15g'
          },
          isHalal: true,
          isAvailable: true,
          tag: 'Mitra Baru'
        };
        s.menus.push(createdMenu);
      }

      createdAccount = {
        id: 'merchant_' + nextTenantId.toLowerCase(),
        role: 'merchant',
        merchantId: nextTenantId,
        email: target.email,
        password: target.password,
        name: target.name,
        subtitle: `${target.owner} • ${target.dropPointName}`,
        badge: `${routeObj ? routeObj.code : 'KOR'} • Terverifikasi`
      };
      s.onboardedMerchantAccounts.push(createdAccount);

      target.status = 'APPROVED';
      target.reviewedAt = new Date().toISOString();
      target.reviewedAtLabel = `${clock.formattedDate} ${clock.formattedShort}`;
      target.reviewedBy = verifierName;
      target.reviewNote = reviewNote;
      target.approvedTenantId = nextTenantId;
      target.approvedMenuId = createdMenu ? createdMenu.id : null;
      updatedApp = target;

      s.crmNotifications.unshift({
        id: 'CRM-ONBOARD-' + Date.now() + '-' + nextTenantId,
        tenantId: nextTenantId,
        type: 'FIRST_TX_CASHBACK',
        title: 'Selamat! Akun Terverifikasi & Voucher Rp5.000 Aktif',
        message: `${target.name} telah lolos verifikasi Platform Admin (${verifierName}) dan resmi aktif di Bekal Go! Dapatkan Voucher Cashback Rp5.000 (BEKALFIRST5K) pada transaksi pertama.`,
        time: clock.formattedShort,
        read: false
      });

      s.systemLogs.unshift({
        id: 'LOG-' + Date.now(),
        time: clock.formattedShort,
        role: 'ADMIN',
        message: `Verifikasi Disetujui (${target.id}): ${target.name} (${nextTenantId}) resmi aktif oleh ${verifierName}`
      });
    });

    return { ok: true, application: updatedApp, tenant: createdTenant, menu: createdMenu, account: createdAccount };
  }

  rejectTenantApplication(applicationId, options = {}) {
    const cleanNote = (options.note || '').trim();
    if (!cleanNote) {
      return { ok: false, error: 'Alasan penolakan wajib diisi agar tenant mengetahui bagian yang perlu diperbaiki.' };
    }

    const appItem = (this.state.tenantApplications || []).find(a => a.id === applicationId);
    if (!appItem) {
      return { ok: false, error: 'Data pengajuan tenant tidak ditemukan.' };
    }
    if (appItem.status !== 'PENDING_VERIFICATION') {
      return { ok: false, error: `Pengajuan ${appItem.id} sudah diproses sebelumnya (${appItem.status}).` };
    }

    let updatedApp = null;
    this.updateState(s => {
      const target = s.tenantApplications.find(a => a.id === applicationId);
      if (!target) return;
      const clock = this.getWibClockParts();
      const verifierName = (options.verifierName || (s.currentUser && s.currentUser.name) || 'Platform Admin').trim();

      target.status = 'REJECTED';
      target.reviewedAt = new Date().toISOString();
      target.reviewedAtLabel = `${clock.formattedDate} ${clock.formattedShort}`;
      target.reviewedBy = verifierName;
      target.reviewNote = cleanNote;
      updatedApp = target;

      s.systemLogs.unshift({
        id: 'LOG-' + Date.now(),
        time: clock.formattedShort,
        role: 'ADMIN',
        message: `Verifikasi Ditolak (${target.id}): ${target.name} (${target.email}) — Alasan: ${cleanNote}`
      });
    });

    return { ok: true, application: updatedApp };
  }

  onboardNewTenant(payload) {
    // Deprecated direct admin onboarding: kept only for backward compatibility with legacy callers
    const reg = this.submitTenantRegistration({
      ...payload,
      hygieneDeclared: true,
      qrScannerReady: true
    });
    if (!reg.ok) return reg;
    return this.verifyTenantApplication(reg.application.id, {
      note: 'Aktivasi legacy.'
    });
  }

  // =========================================================
  // CUSTOMER (PARENT) SELF-REGISTRATION & ADMIN VERIFICATION
  // =========================================================
  getCustomerApplicationByEmail(email) {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail) return null;
    const apps = this.state.customerApplications || [];
    return apps.find(a => (a.email || '').toLowerCase() === cleanEmail) || null;
  }

  submitCustomerRegistration(payload) {
    const cleanName = (payload.name || '').trim();
    const cleanEmail = (payload.email || '').trim().toLowerCase();
    const cleanPhone = (payload.phone || '').trim();
    const cleanChild = (payload.childName || '').trim();
    const cleanPassword = (payload.password || '').trim();

    if (!cleanName || !cleanEmail || !cleanPhone || !cleanChild || !cleanPassword) {
      return {
        ok: false,
        error: 'Mohon lengkapi seluruh data wajib (nama orang tua, WhatsApp, nama & kelas siswa, email, dan kata sandi).'
      };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Format email tidak valid. Contoh: nama.anda@bekalgo.id' };
    }

    if (cleanPassword.length < 6) {
      return { ok: false, error: 'Kata sandi minimal 6 karakter.' };
    }

    if (!payload.termsAgreed) {
      return { ok: false, error: 'Anda wajib menyetujui ketentuan layanan Pre-Order H-1 & verifikasi akun Bekal Go.' };
    }

    if (window.bekalAuth && window.bekalAuth.findAccountByEmail(cleanEmail)) {
      return { ok: false, error: `Email ${cleanEmail} sudah aktif terdaftar. Silakan masuk lewat halaman Login Pelanggan.` };
    }

    const existingApp = this.getCustomerApplicationByEmail(cleanEmail);
    if (existingApp && existingApp.status === 'PENDING_VERIFICATION') {
      return {
        ok: false,
        error: `Email ${cleanEmail} sudah mengajukan pendaftaran (${existingApp.id}) dan sedang menunggu verifikasi Platform Admin.`
      };
    }
    if (existingApp && existingApp.status === 'APPROVED') {
      return { ok: false, error: `Email ${cleanEmail} sudah disetujui dan aktif. Silakan masuk lewat halaman Login Pelanggan.` };
    }

    let createdApp = null;
    this.updateState(s => {
      if (!Array.isArray(s.customerApplications)) s.customerApplications = [];
      const clock = this.getWibClockParts();
      const dateCompact = clock.formattedDate.split('/').reverse().join('');
      const seq = String(s.customerApplications.length + 1).padStart(3, '0');
      const schoolObj = (s.schools || []).find(sc => sc.id === payload.defaultSchoolId) || s.schools[0];

      createdApp = {
        id: `CUST-APP-${dateCompact}-${seq}`,
        status: 'PENDING_VERIFICATION',
        submittedAt: new Date().toISOString(),
        submittedAtLabel: `${clock.formattedDate} ${clock.formattedShort}`,
        reviewedAt: null,
        reviewedAtLabel: null,
        reviewedBy: null,
        reviewNote: '',
        approvedCustomerId: null,
        name: cleanName,
        phone: cleanPhone,
        childName: cleanChild,
        defaultSchoolId: schoolObj ? schoolObj.id : 'SCH01',
        preferredDeliveryMode: payload.preferredDeliveryMode === 'BULK_SCHOOL' ? 'BULK_SCHOOL' : 'DROP_AND_GO',
        allergyNote: (payload.allergyNote || '').trim(),
        email: cleanEmail,
        password: cleanPassword,
        termsAgreed: !!payload.termsAgreed
      };

      s.customerApplications.unshift(createdApp);
      s.systemLogs.unshift({
        id: 'LOG-' + Date.now(),
        time: clock.formattedShort,
        role: 'CUSTOMER',
        message: `Registrasi Mandiri Pelanggan Baru: ${cleanName} (${createdApp.id} • ${cleanEmail}) menunggu verifikasi Platform Admin.`
      });
    });

    return { ok: true, application: createdApp };
  }

  verifyCustomerApplication(applicationId, options = {}) {
    const appItem = (this.state.customerApplications || []).find(a => a.id === applicationId);
    if (!appItem) {
      return { ok: false, error: 'Data pengajuan pelanggan tidak ditemukan.' };
    }
    if (appItem.status !== 'PENDING_VERIFICATION') {
      return { ok: false, error: `Pengajuan ${appItem.id} sudah diproses sebelumnya (${appItem.status}).` };
    }
    if (window.bekalAuth && window.bekalAuth.findAccountByEmail(appItem.email)) {
      return { ok: false, error: `Email ${appItem.email} sudah terdaftar pada akun aktif lain.` };
    }

    let createdCustomer = null;
    let createdAccount = null;
    let updatedApp = null;

    this.updateState(s => {
      if (!Array.isArray(s.customers)) s.customers = [];
      if (!Array.isArray(s.onboardedCustomerAccounts)) s.onboardedCustomerAccounts = [];

      const target = s.customerApplications.find(a => a.id === applicationId);
      if (!target) return;

      const schoolObj = (s.schools || []).find(sc => sc.id === target.defaultSchoolId) || s.schools[0];
      const shortSchool = schoolObj ? schoolObj.name : 'Sidoarjo';
      const clock = this.getWibClockParts();
      const verifierName = (options.verifierName || (s.currentUser && s.currentUser.name) || 'Platform Admin').trim();
      const reviewNote = (options.note || 'Identitas orang tua & data siswa telah diverifikasi. Akun siap digunakan untuk Pre-Order H-1.').trim();
      const nextCustId = 'user_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 100);

      createdCustomer = {
        id: nextCustId,
        name: target.name,
        email: target.email,
        phone: target.phone,
        childName: target.childName,
        defaultSchoolId: schoolObj ? schoolObj.id : 'SCH01',
        preferredDeliveryMode: target.preferredDeliveryMode || 'DROP_AND_GO',
        allergyNote: target.allergyNote || '',
        walletBalance: 0,
        verifiedFromAppId: target.id,
        verifiedBy: verifierName
      };
      s.customers.push(createdCustomer);

      createdAccount = {
        id: nextCustId,
        role: 'customer',
        email: target.email,
        password: target.password,
        name: target.name,
        subtitle: `Orang Tua dari ${target.childName} • ${shortSchool}`,
        badge: 'Terverifikasi'
      };
      s.onboardedCustomerAccounts.push(createdAccount);

      target.status = 'APPROVED';
      target.reviewedAt = new Date().toISOString();
      target.reviewedAtLabel = `${clock.formattedDate} ${clock.formattedShort}`;
      target.reviewedBy = verifierName;
      target.reviewNote = reviewNote;
      target.approvedCustomerId = nextCustId;
      updatedApp = target;

      s.systemLogs.unshift({
        id: 'LOG-' + Date.now(),
        time: clock.formattedShort,
        role: 'ADMIN',
        message: `Verifikasi Pelanggan Disetujui (${target.id}): ${target.name} (${target.email}) resmi aktif oleh ${verifierName}`
      });
    });

    return { ok: true, application: updatedApp, customer: createdCustomer, account: createdAccount };
  }

  rejectCustomerApplication(applicationId, options = {}) {
    const cleanNote = (options.note || '').trim();
    if (!cleanNote) {
      return { ok: false, error: 'Alasan penolakan wajib diisi agar calon pelanggan mengetahui bagian yang perlu diperbaiki.' };
    }

    const appItem = (this.state.customerApplications || []).find(a => a.id === applicationId);
    if (!appItem) {
      return { ok: false, error: 'Data pengajuan pelanggan tidak ditemukan.' };
    }
    if (appItem.status !== 'PENDING_VERIFICATION') {
      return { ok: false, error: `Pengajuan ${appItem.id} sudah diproses sebelumnya (${appItem.status}).` };
    }

    let updatedApp = null;
    this.updateState(s => {
      const target = s.customerApplications.find(a => a.id === applicationId);
      if (!target) return;
      const clock = this.getWibClockParts();
      const verifierName = (options.verifierName || (s.currentUser && s.currentUser.name) || 'Platform Admin').trim();

      target.status = 'REJECTED';
      target.reviewedAt = new Date().toISOString();
      target.reviewedAtLabel = `${clock.formattedDate} ${clock.formattedShort}`;
      target.reviewedBy = verifierName;
      target.reviewNote = cleanNote;
      updatedApp = target;

      s.systemLogs.unshift({
        id: 'LOG-' + Date.now(),
        time: clock.formattedShort,
        role: 'ADMIN',
        message: `Verifikasi Pelanggan Ditolak (${target.id}): ${target.name} (${target.email}) — Alasan: ${cleanNote}`
      });
    });

    return { ok: true, application: updatedApp };
  }

  getWibClockParts(date = new Date()) {
    return getWibDatePartsHelper(date);
  }

  getWibTodayIso() {
    return getWibOffsetIsoHelper(0);
  }

  getWibTomorrowIso() {
    return getWibOffsetIsoHelper(1);
  }

  getCutoffStatus(stateRef = null, dateOverride = null) {
    const s = stateRef || this.state;
    const settings = (s && s.systemSettings) || {};
    const cutoffHour = settings.cutoffHour || 21;
    const timeMode = settings.timeMode || (settings.isSimulatedPostCutoff ? 'SIMULATED_POST' : 'REALTIME');
    const clock = this.getWibClockParts(dateOverride || new Date());

    let isPostCutoff = false;
    let msUntilCutoff = 0;
    let msUntilReopen = 0;

    if (timeMode === 'SIMULATED_POST') {
      isPostCutoff = true;
      msUntilCutoff = 0;
      msUntilReopen = Math.max(0, ((24 - clock.hours) * 3600 - clock.minutes * 60 - clock.seconds) * 1000);
    } else if (timeMode === 'SIMULATED_PRE') {
      isPostCutoff = false;
      if (clock.hours < cutoffHour) {
        msUntilCutoff = ((cutoffHour - clock.hours) * 3600 - clock.minutes * 60 - clock.seconds) * 1000;
      } else {
        // Simulating pre-cutoff after 21:00: show simulated remaining window (~1h 15m)
        msUntilCutoff = ((24 + cutoffHour - clock.hours) * 3600 - clock.minutes * 60 - clock.seconds) * 1000;
      }
    } else {
      // REALTIME mode: strictly follows real-time WIB clock
      isPostCutoff = clock.hours >= cutoffHour;
      if (!isPostCutoff) {
        msUntilCutoff = Math.max(0, ((cutoffHour - clock.hours) * 3600 - clock.minutes * 60 - clock.seconds) * 1000);
      } else {
        msUntilCutoff = 0;
        msUntilReopen = Math.max(0, ((24 - clock.hours) * 3600 - clock.minutes * 60 - clock.seconds) * 1000);
      }
    }

    return {
      timeMode,
      isRealtime: timeMode === 'REALTIME',
      isPostCutoff,
      cutoffHour,
      clock,
      msUntilCutoff,
      msUntilReopen
    };
  }

  setTimeMode(mode) {
    const validModes = ['REALTIME', 'SIMULATED_PRE', 'SIMULATED_POST'];
    const nextMode = validModes.includes(mode) ? mode : 'REALTIME';
    this.updateState(s => {
      s.systemSettings.timeMode = nextMode;
      s.systemSettings.isSimulatedPostCutoff = nextMode === 'SIMULATED_POST';
      const status = this.getCutoffStatus(s);
      const labelMap = {
        REALTIME: `Mode REAL-TIME diaktifkan (${status.clock.formattedTime} - ${status.isPostCutoff ? 'Setelah Cut-Off 21:00' : 'Pre-Order Terbuka'})`,
        SIMULATED_PRE: `Simulasi Pre-Cutoff diaktifkan (Pre-Order Terbuka)`,
        SIMULATED_POST: `Simulasi Post-Cutoff diaktifkan (Pesanan Ditutup)`
      };
      s.systemLogs.unshift({
        id: 'LOG-' + Date.now(),
        time: status.clock.formattedShort,
        role: 'ADMIN',
        message: labelMap[nextMode]
      });
    });
  }

  toggleSimulationCutoff(isPostCutoff) {
    this.setTimeMode(isPostCutoff ? 'SIMULATED_POST' : 'SIMULATED_PRE');
  }
}

// Export singleton to window
window.bekalStore = new BekalGoStore();
