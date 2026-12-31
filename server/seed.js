import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { db } from './db.js';

const now = () => new Date().toISOString();

export function seedDatabase({ force = false } = {}) {
  if (force) {
    db.exec(`
      DELETE FROM wishlist;
      DELETE FROM products;
      DELETE FROM making_rules;
      DELETE FROM metal_rates;
      DELETE FROM banners;
      DELETE FROM lookbook_items;
      DELETE FROM reels;
      DELETE FROM inquiries;
      DELETE FROM showroom_settings;
    `);
  }

  const existingProducts = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
  if (existingProducts > 0 && !force) {
    return { skipped: true, count: existingProducts };
  }

  // 1. Seed Users (Admin + Demo Patron)
  const adminExists = db.prepare('SELECT id FROM users WHERE email = ?').get(config.adminEmail);
  if (!adminExists) {
    const hash = bcrypt.hashSync(config.adminPassword, 10);
    db.prepare(
      'INSERT INTO users (id, name, email, phone, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run('usr_admin_1', config.adminName, config.adminEmail, '+919820010001', hash, 'admin', now());
  }

  const demoCustId = 'usr_cust_demo';
  const demoExists = db.prepare('SELECT id FROM users WHERE id = ?').get(demoCustId);
  if (!demoExists) {
    const hash = bcrypt.hashSync('SaubhagyaGuest#2026', 10);
    db.prepare(
      'INSERT INTO users (id, name, email, phone, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(demoCustId, 'Meera Deshmukh', 'meera@example.com', '+919820055432', hash, 'customer', now());
  }

  // 2. Seed Live Silk / Handloom Rates (INR per metre)
  const rates = [
    ['Pure Mulberry', 'Pure Mulberry Kanjivaram Silk', 3250, 45],
    ['Katan Silk', 'Varanasi Katan Pure Silk', 2980, 38],
    ['Handloom Tissue', 'Pure Zari Tissue Silk', 3640, 60],
    ['Pure Organza', 'Hand-Woven Silk Organza', 2450, 22],
    ['Silk Cotton', 'Chanderi Silk Cotton', 1620, 15],
    ['Soft Linen', 'Handloom Zari Linen', 1390, 12],
  ];
  const upsertRate = db.prepare(
    `INSERT INTO metal_rates (purity, label, rate_per_gram, change_24h, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(purity) DO UPDATE SET label=excluded.label, rate_per_gram=excluded.rate_per_gram, change_24h=excluded.change_24h, updated_at=excluded.updated_at`
  );
  for (const r of rates) upsertRate.run(...r, now());

  // 3. Seed Loom & Finishing Rules (% or per-metre)
  const rules = [
    ['rule_kanjivaram', 'Korvai Temple-Border Weaving', 'kanjivaram', 'percent', 18, 2800],
    ['rule_banarasi', 'Kadwa Brocade & Tassel Finishing', 'banarasi', 'percent', 20, 3200],
    ['rule_paithani', 'Oblique Square Pallu Tapestry', 'paithani', 'percent', 22, 4200],
    ['rule_chanderi', 'Hand-Buti Gossamer Looming', 'chanderi', 'per_gram', 520, 1400],
    ['rule_patola', 'Double-Ikat Natural Dyeing', 'patola', 'percent', 26, 6500],
    ['rule_organza', 'Hand-Painted Floral & Scallop Edging', 'organza-silk', 'per_gram', 680, 1800],
  ];
  const upsertRule = db.prepare(
    `INSERT INTO making_rules (id, name, craft_slug, rule_type, value, min_charge, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name=excluded.name, rule_type=excluded.rule_type, value=excluded.value, min_charge=excluded.min_charge, updated_at=excluded.updated_at`
  );
  for (const rule of rules) upsertRule.run(...rule, now());

  // 4. Seed 18 Heritage Indian Handloom Sarees
  const products = [
    {
      id: 'prd_01',
      sku: 'KVR-KNJ-001',
      slug: 'maharani-crimson-kanjivaram-silk',
      name: 'Maharani Crimson Kanjivaram',
      subtitle: 'Pure Mulberry Silk • Korvai Antique Zari Peacock Border',
      description:
        'Woven over 28 days in Kanchipuram on a traditional three-shuttle loom, this bridal crimson Kanjivaram carries a gleaming antique gold korvai temple border and a hand-knotted peacock zari pallu.',
      occasion: 'bridal',
      craft: 'kanjivaram',
      category: 'Bridal Silk',
      purityOptions: ['Pure Mulberry', 'Handloom Tissue'],
      defaultPurity: 'Pure Mulberry',
      metalTones: ['Crimson', 'Gold', 'Ivory'],
      sizes: ['5.5m + Unstitched Blouse', '6.2m + Brocade Blouse', '9-Yard Nauvari'],
      grossWeight: 780,
      netWeight: 5.5,
      stoneWeight: 18,
      stoneValue: 18500,
      makingRuleId: 'rule_kanjivaram',
      huidCode: 'SMK8A2',
      stock: 4,
      images: ['/images/hero-velvet.jpg', '/images/occasion-bridal.jpg'],
      featuredRail: 1,
      featuredBridal: 1,
      isThreeMetals: 1,
    },
    {
      id: 'prd_02',
      sku: 'KVR-BNR-002',
      slug: 'varanasi-kadwa-banarasi-katan',
      name: 'Varanasi Kadwa Banarasi Katan',
      subtitle: 'Katan Silk • Real Gold-Dipped Zari Jaal & Hand Tassels',
      description:
        'An heirloom maroon Banarasi Katan woven using the painstaking kadwa technique so no floating threads appear on the reverse. Finished with dense floral shikargah pallu and braided zari tassels.',
      occasion: 'banarasi',
      craft: 'banarasi',
      category: 'Katan Brocade',
      purityOptions: ['Katan Silk', 'Handloom Tissue'],
      defaultPurity: 'Katan Silk',
      metalTones: ['Crimson', 'Gold', 'Emerald'],
      sizes: ['5.5m + Unstitched Blouse', '6.2m + Brocade Blouse'],
      grossWeight: 720,
      netWeight: 5.5,
      stoneWeight: 14,
      stoneValue: 16200,
      makingRuleId: 'rule_banarasi',
      huidCode: 'SMK4K9',
      stock: 3,
      images: ['/images/occasion-banarasi.jpg', '/images/hero-showroom.jpg'],
      featuredRail: 1,
      featuredBridal: 1,
      isThreeMetals: 0,
    },
    {
      id: 'prd_03',
      sku: 'KVR-PAI-003',
      slug: 'yeola-mor-peacock-paithani',
      name: 'Yeola Mor Peacock Paithani',
      subtitle: 'Pure Mulberry • Oblique Square Lotus & Peacock Pallu',
      description:
        'Handwoven in Yeola, Maharashtra, this ivory-bodied Paithani bursts into jewel magenta, emerald, and gold zari peacocks perched inside oblique lotus squares across an heirloom pallu.',
      occasion: 'bridal',
      craft: 'paithani',
      category: 'Paithani Silk',
      purityOptions: ['Pure Mulberry', 'Katan Silk'],
      defaultPurity: 'Pure Mulberry',
      metalTones: ['Ivory', 'Crimson', 'Peacock'],
      sizes: ['5.5m + Unstitched Blouse', '9-Yard Nauvari'],
      grossWeight: 740,
      netWeight: 5.5,
      stoneWeight: 22,
      stoneValue: 32000,
      makingRuleId: 'rule_paithani',
      huidCode: 'SMK9D3',
      stock: 2,
      images: ['/images/weave-paithani.jpg', '/images/occasion-bridal.jpg'],
      featuredRail: 1,
      featuredBridal: 1,
      isThreeMetals: 0,
    },
    {
      id: 'prd_04',
      sku: 'KVR-PTL-004',
      slug: 'patan-double-ikat-patola',
      name: 'Patan Double-Ikat Patola',
      subtitle: 'Pure Mulberry • Navratna Elephant & Floral Geometry',
      description:
        'A collector-grade Patan Patola where both warp and weft threads are individually tie-dyed with natural pigments before weaving so the pattern shines identically on both faces of the drape.',
      occasion: 'bridal',
      craft: 'patola',
      category: 'Heirloom Ikat',
      purityOptions: ['Pure Mulberry'],
      defaultPurity: 'Pure Mulberry',
      metalTones: ['Crimson', 'Emerald', 'Gold'],
      sizes: ['5.5m + Unstitched Blouse', '6.2m + Brocade Blouse'],
      grossWeight: 690,
      netWeight: 5.5,
      stoneWeight: 10,
      stoneValue: 58000,
      makingRuleId: 'rule_patola',
      huidCode: 'SMK7M1',
      stock: 1,
      images: ['/images/weave-patola.jpg'],
      featuredRail: 1,
      featuredBridal: 1,
      isThreeMetals: 0,
    },
    {
      id: 'prd_05',
      sku: 'KVR-ORG-005',
      slug: 'gulbahar-hand-painted-organza',
      name: 'Gulbahar Hand-Painted Organza',
      subtitle: 'Pure Organza • Botanical Roses & Scalloped Zari Border',
      description:
        'Feather-light ivory pure silk organza brushed by hand with watercolour blush roses and antique gold foliage, framed along a crisp scalloped zari cutwork edge.',
      occasion: 'organza',
      craft: 'organza-silk',
      category: 'Floral Organza',
      purityOptions: ['Pure Organza', 'Silk Cotton'],
      defaultPurity: 'Pure Organza',
      metalTones: ['Ivory', 'Rose', 'Gold'],
      sizes: ['5.5m + Unstitched Blouse', '6.2m + Brocade Blouse'],
      grossWeight: 380,
      netWeight: 5.5,
      stoneWeight: 6,
      stoneValue: 8200,
      makingRuleId: 'rule_organza',
      huidCode: 'SMK2P8',
      stock: 6,
      images: ['/images/occasion-organza.jpg', '/images/weave-chanderi.jpg'],
      featuredRail: 1,
      featuredBridal: 0,
      isThreeMetals: 0,
    },
    {
      id: 'prd_06',
      sku: 'KVR-TRI-006',
      slug: 'saubhagya-signature-peacock-kanjivaram',
      name: 'Saubhagya Emporium Three-Finish Kanjivaram',
      subtitle: 'Three Colourways, One Weave • Peacock Korvai Border',
      description:
        'Our signature peacock-bordered Kanjivaram offered identically in Crimson Bridal Maroon, Antique Gold Tissue, and Pearl Ivory so you can match muhurtham, reception, or daytime ceremonies.',
      occasion: 'bridal',
      craft: 'kanjivaram',
      category: 'Signature Weave',
      purityOptions: ['Pure Mulberry', 'Handloom Tissue'],
      defaultPurity: 'Pure Mulberry',
      metalTones: ['Crimson', 'Gold', 'Ivory'],
      sizes: ['5.5m + Unstitched Blouse', '6.2m + Brocade Blouse', '9-Yard Nauvari'],
      grossWeight: 760,
      netWeight: 5.5,
      stoneWeight: 16,
      stoneValue: 14500,
      makingRuleId: 'rule_kanjivaram',
      huidCode: 'SMK6H4',
      stock: 9,
      images: ['/images/three-finishes.jpg', '/images/occasion-bridal.jpg'],
      featuredRail: 1,
      featuredBridal: 1,
      isThreeMetals: 1,
    },
    {
      id: 'prd_07',
      sku: 'KVR-FST-007',
      slug: 'noor-gold-tissue-banarasi',
      name: 'Noor Gold Tissue Banarasi',
      subtitle: 'Handloom Tissue • Emerald Minakari Border',
      description:
        'Liquid antique gold zari woven into gossamer silk tissue, anchored by a regal emerald green brocade border engineered to catch candlelight effortlessly at sangeet evenings.',
      occasion: 'festive',
      craft: 'banarasi',
      category: 'Tissue Silk',
      purityOptions: ['Handloom Tissue', 'Katan Silk'],
      defaultPurity: 'Handloom Tissue',
      metalTones: ['Gold', 'Emerald', 'Crimson'],
      sizes: ['5.5m + Unstitched Blouse', '6.2m + Brocade Blouse'],
      grossWeight: 610,
      netWeight: 5.5,
      stoneWeight: 14,
      stoneValue: 19000,
      makingRuleId: 'rule_banarasi',
      huidCode: 'SMK5J7',
      stock: 4,
      images: ['/images/occasion-festive.jpg', '/images/occasion-banarasi.jpg'],
      featuredRail: 1,
      featuredBridal: 1,
      isThreeMetals: 0,
    },
    {
      id: 'prd_08',
      sku: 'KVR-CHD-008',
      slug: 'malwa-chanderi-zari-buti',
      name: 'Malwa Chanderi Coin-Buti',
      subtitle: 'Silk Cotton • Floating Gold Asharfi Motifs',
      description:
        'Airy sunlit ivory Chanderi silk-cotton punctuated by hand-inserted gold zari coin butis and a crisp floral border ideal for daytime pujas and summer celebrations.',
      occasion: 'daily',
      craft: 'chanderi',
      category: 'Chanderi Silk',
      purityOptions: ['Silk Cotton', 'Pure Organza'],
      defaultPurity: 'Silk Cotton',
      metalTones: ['Ivory', 'Gold', 'Rose'],
      sizes: ['5.5m + Unstitched Blouse', '6.2m + Brocade Blouse'],
      grossWeight: 420,
      netWeight: 5.5,
      stoneWeight: 4,
      stoneValue: 4800,
      makingRuleId: 'rule_chanderi',
      huidCode: 'SMK9M2',
      stock: 11,
      images: ['/images/weave-chanderi.jpg', '/images/occasion-daily.jpg'],
      featuredRail: 1,
      featuredBridal: 0,
      isThreeMetals: 0,
    },
    {
      id: 'prd_09',
      sku: 'KVR-TSR-009',
      slug: 'bhagalpur-kantha-tussar-silk',
      name: 'Bhagalpur Kantha Tussar',
      subtitle: 'Pure Mulberry • Raw Honey Tussar & Charcoal Kantha',
      description:
        'Unbleached wild honey-gold Bhagalpuri Tussar silk carrying hours of fine hand-stitched charcoal and copper kantha paisley detailing along the anchal and border.',
      occasion: 'festive',
      craft: 'organza-silk',
      category: 'Tussar Silk',
      purityOptions: ['Pure Mulberry', 'Silk Cotton'],
      defaultPurity: 'Pure Mulberry',
      metalTones: ['Gold', 'Ivory'],
      sizes: ['5.5m + Unstitched Blouse'],
      grossWeight: 540,
      netWeight: 5.5,
      stoneWeight: 5,
      stoneValue: 6400,
      makingRuleId: 'rule_organza',
      huidCode: 'SMK3B5',
      stock: 7,
      images: ['/images/weave-tussar.jpg'],
      featuredRail: 1,
      featuredBridal: 0,
      isThreeMetals: 0,
    },
    {
      id: 'prd_10',
      sku: 'KVR-GFT-010',
      slug: 'shagun-velvet-trousseau-hamper',
      name: 'Shagun Champagne Silk Trunk',
      subtitle: 'Katan Silk • Presented in Brass-Clasped Velvet Box',
      description:
        'Our signature gifting presentation: a champagne-gold zari woven Banarasi silk saree tied in ivory ribbon with dried jasmine inside a keepsake deep-burgundy velvet trunk.',
      occasion: 'gifting',
      craft: 'banarasi',
      category: 'Trousseau Box',
      purityOptions: ['Katan Silk', 'Handloom Tissue'],
      defaultPurity: 'Katan Silk',
      metalTones: ['Gold', 'Ivory', 'Crimson'],
      sizes: ['5.5m + Unstitched Blouse', '6.2m + Brocade Blouse'],
      grossWeight: 700,
      netWeight: 5.5,
      stoneWeight: 12,
      stoneValue: 13500,
      makingRuleId: 'rule_banarasi',
      huidCode: 'SMK1L6',
      stock: 10,
      images: ['/images/occasion-gifting.jpg'],
      featuredRail: 1,
      featuredBridal: 0,
      isThreeMetals: 0,
    },
    {
      id: 'prd_11',
      sku: 'KVR-DLY-011',
      slug: 'deccan-sage-zari-linen',
      name: 'Deccan Sage Zari Linen',
      subtitle: 'Soft Linen • Antique Gold Selvedge & Tassel Pallu',
      description:
        'Breathable 100-count handloom ivory linen softened with muted sage panels and a delicate antique gold selvedge—tailored for effortless weekday elegance.',
      occasion: 'daily',
      craft: 'chanderi',
      category: 'Linen Saree',
      purityOptions: ['Soft Linen', 'Silk Cotton'],
      defaultPurity: 'Soft Linen',
      metalTones: ['Ivory', 'Emerald'],
      sizes: ['5.5m + Unstitched Blouse'],
      grossWeight: 460,
      netWeight: 5.5,
      stoneWeight: 2,
      stoneValue: 1800,
      makingRuleId: 'rule_chanderi',
      huidCode: 'SMK4C2',
      stock: 14,
      images: ['/images/occasion-daily.jpg'],
      featuredRail: 0,
      featuredBridal: 0,
      isThreeMetals: 0,
    },
    {
      id: 'prd_12',
      sku: 'KVR-BRD-012',
      slug: 'devika-muhurtham-temple-silk',
      name: 'Devika Muhurtham Korvai Silk',
      subtitle: 'Pure Mulberry • Traditional Crimson & Gold Bridal Drape',
      description:
        'Classic South Indian bridal red-maroon silk enriched with delicate chakra butis across the body and an opulent handwoven mango-paisley zari border.',
      occasion: 'bridal',
      craft: 'kanjivaram',
      category: 'Bridal Silk',
      purityOptions: ['Pure Mulberry', 'Katan Silk'],
      defaultPurity: 'Pure Mulberry',
      metalTones: ['Crimson', 'Gold'],
      sizes: ['5.5m + Unstitched Blouse', '6.2m + Brocade Blouse', '9-Yard Nauvari'],
      grossWeight: 790,
      netWeight: 5.5,
      stoneWeight: 18,
      stoneValue: 21000,
      makingRuleId: 'rule_kanjivaram',
      huidCode: 'SMK8E1',
      stock: 3,
      images: ['/images/occasion-bridal.jpg', '/images/hero-velvet.jpg'],
      featuredRail: 0,
      featuredBridal: 1,
      isThreeMetals: 0,
    },
    {
      id: 'prd_13',
      sku: 'KVR-PAI-013',
      slug: 'peshwa-nauvari-paithani',
      name: 'Peshwa Heritage Nauvari Paithani',
      subtitle: 'Pure Mulberry • Traditional 9-Yard Maharashtrian Drape',
      description:
        'Designed specifically for a graceful nine-yard Maharashtrian nauvari pleat, woven with gleaming peacock motifs and a vibrant double-shaded ruby border.',
      occasion: 'bridal',
      craft: 'paithani',
      category: 'Nauvari',
      purityOptions: ['Pure Mulberry'],
      defaultPurity: 'Pure Mulberry',
      metalTones: ['Ivory', 'Crimson', 'Peacock'],
      sizes: ['9-Yard Nauvari', '5.5m + Unstitched Blouse'],
      grossWeight: 820,
      netWeight: 5.5,
      stoneWeight: 20,
      stoneValue: 29500,
      makingRuleId: 'rule_paithani',
      huidCode: 'SMK2T4',
      stock: 2,
      images: ['/images/weave-paithani.jpg'],
      featuredRail: 0,
      featuredBridal: 1,
      isThreeMetals: 0,
    },
    {
      id: 'prd_14',
      sku: 'KVR-ORG-014',
      slug: 'roshni-ivory-scallop-organza',
      name: 'Roshni Scallop Zari Organza',
      subtitle: 'Pure Organza • Pastel Botanical Handwork',
      description:
        'Daylight-ready sheer silk organza finished with blush-pink blossoms and delicate gold vine stems along an artisanal scalloped pallu.',
      occasion: 'organza',
      craft: 'organza-silk',
      category: 'Floral Organza',
      purityOptions: ['Pure Organza'],
      defaultPurity: 'Pure Organza',
      metalTones: ['Ivory', 'Rose'],
      sizes: ['5.5m + Unstitched Blouse'],
      grossWeight: 370,
      netWeight: 5.5,
      stoneWeight: 5,
      stoneValue: 7400,
      makingRuleId: 'rule_organza',
      huidCode: 'SMK5B9',
      stock: 5,
      images: ['/images/occasion-organza.jpg'],
      featuredRail: 0,
      featuredBridal: 0,
      isThreeMetals: 0,
    },
    {
      id: 'prd_15',
      sku: 'KVR-BNR-015',
      slug: 'awadh-emerald-border-banarasi',
      name: 'Awadh Zari-Tissue Banarasi',
      subtitle: 'Handloom Tissue • Rich Metallic Weave',
      description:
        'Celebratory champagne tissue crafted on traditional Varanasi pit looms with contrasting forest-green meenakari floral borders.',
      occasion: 'banarasi',
      craft: 'banarasi',
      category: 'Tissue Silk',
      purityOptions: ['Handloom Tissue', 'Katan Silk'],
      defaultPurity: 'Handloom Tissue',
      metalTones: ['Gold', 'Emerald'],
      sizes: ['5.5m + Unstitched Blouse', '6.2m + Brocade Blouse'],
      grossWeight: 625,
      netWeight: 5.5,
      stoneWeight: 12,
      stoneValue: 16800,
      makingRuleId: 'rule_banarasi',
      huidCode: 'SMK7N3',
      stock: 0,
      images: ['/images/occasion-festive.jpg'],
      featuredRail: 0,
      featuredBridal: 1,
      isThreeMetals: 0,
    },
    {
      id: 'prd_16',
      sku: 'KVR-CHD-016',
      slug: 'narmada-pastel-chanderi-silk',
      name: 'Narmada Heirloom Chanderi',
      subtitle: 'Silk Cotton • Sunlit Zari Borders',
      description:
        'Crisp yet fluid Chanderi handloom weave embellished with spaced gold medallions, crafted for intimate family gatherings and gifting.',
      occasion: 'gifting',
      craft: 'chanderi',
      category: 'Chanderi Silk',
      purityOptions: ['Silk Cotton', 'Soft Linen'],
      defaultPurity: 'Silk Cotton',
      metalTones: ['Ivory', 'Gold'],
      sizes: ['5.5m + Unstitched Blouse'],
      grossWeight: 410,
      netWeight: 5.5,
      stoneWeight: 4,
      stoneValue: 4200,
      makingRuleId: 'rule_chanderi',
      huidCode: 'SMK999',
      stock: 8,
      images: ['/images/weave-chanderi.jpg', '/images/occasion-gifting.jpg'],
      featuredRail: 0,
      featuredBridal: 0,
      isThreeMetals: 0,
    },
    {
      id: 'prd_17',
      sku: 'KVR-PTL-017',
      slug: 'rajkot-ceremonial-patola-silk',
      name: 'Siddhpur Ceremonial Patola',
      subtitle: 'Pure Mulberry • Maroon & Turmeric Geometric Ikat',
      description:
        'Heirloom double-ikat geometry woven in auspicious Sindoori maroon, emerald green, and saffron gold—an unmistakable Gujarati wedding classic.',
      occasion: 'festive',
      craft: 'patola',
      category: 'Heirloom Ikat',
      purityOptions: ['Pure Mulberry'],
      defaultPurity: 'Pure Mulberry',
      metalTones: ['Crimson', 'Gold', 'Emerald'],
      sizes: ['5.5m + Unstitched Blouse', '6.2m + Brocade Blouse'],
      grossWeight: 675,
      netWeight: 5.5,
      stoneWeight: 9,
      stoneValue: 46000,
      makingRuleId: 'rule_patola',
      huidCode: 'SMK9C4',
      stock: 2,
      images: ['/images/weave-patola.jpg'],
      featuredRail: 0,
      featuredBridal: 0,
      isThreeMetals: 0,
    },
    {
      id: 'prd_18',
      sku: 'KVR-TSR-018',
      slug: 'santini-raw-tussar-drape',
      name: 'Shantiniketan Kantha Tussar',
      subtitle: 'Pure Mulberry • Artisan Hand-Stitched Story Pallu',
      description:
        'Earthy honey-toned wild tussar silk framed by meditative running-stitch kantha motifs crafted by women artisan collectives in Bengal & Bihar.',
      occasion: 'daily',
      craft: 'organza-silk',
      category: 'Tussar Silk',
      purityOptions: ['Pure Mulberry', 'Soft Linen'],
      defaultPurity: 'Pure Mulberry',
      metalTones: ['Gold', 'Ivory'],
      sizes: ['5.5m + Unstitched Blouse'],
      grossWeight: 525,
      netWeight: 5.5,
      stoneWeight: 4,
      stoneValue: 5900,
      makingRuleId: 'rule_organza',
      huidCode: 'SMK3E9',
      stock: 6,
      images: ['/images/weave-tussar.jpg', '/images/occasion-daily.jpg'],
      featuredRail: 0,
      featuredBridal: 0,
      isThreeMetals: 0,
    },
  ];

  const upsertProd = db.prepare(`
    INSERT INTO products (
      id, sku, slug, name, subtitle, description, occasion, craft, category,
      purity_options, default_purity, metal_tones, sizes,
      gross_weight, net_weight, stone_weight, stone_value,
      making_rule_id, making_override_type, making_override_value,
      huid_code, stock, images, featured_rail, featured_bridal, is_three_metals, is_active,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name=excluded.name, subtitle=excluded.subtitle, description=excluded.description,
      images=excluded.images, stock=excluded.stock, updated_at=excluded.updated_at
  `);

  for (const p of products) {
    upsertProd.run(
      p.id,
      p.sku,
      p.slug,
      p.name,
      p.subtitle,
      p.description,
      p.occasion,
      p.craft,
      p.category,
      JSON.stringify(p.purityOptions),
      p.defaultPurity,
      JSON.stringify(p.metalTones),
      JSON.stringify(p.sizes),
      p.grossWeight,
      p.netWeight,
      p.stoneWeight,
      p.stoneValue,
      p.makingRuleId || null,
      p.makingOverrideType || null,
      p.makingOverrideValue != null ? p.makingOverrideValue : null,
      p.huidCode,
      p.stock,
      JSON.stringify(p.images),
      p.featuredRail,
      p.featuredBridal,
      p.isThreeMetals,
      now(),
      now()
    );
  }

  // 5. Seed Promo Banners & Heroes
  const banners = [
    [
      'bnr_velvet',
      'hero_reveal',
      'EST. 1954 • KANCHIPURAM, VARANASI & MUMBAI',
      'Silk, Woven in Heritage',
      'Browse Silk Mark certified handloom sarees, shortlist your favourites, and connect with our showroom on WhatsApp or call.',
      'Enter the Showroom',
      '#showroom-hero',
      '/images/hero-velvet.jpg',
      1,
    ],
    [
      'bnr_showroom',
      'hero_showroom',
      'HANDLOOM SHOWROOM EDITION',
      'Draped for Generations',
      'Heirloom Kanjivarams, Varanasi Katan brocades, Yeola Paithanis, and hand-painted organzas—shortlist online and check live availability.',
      'WhatsApp Showroom',
      '/collections',
      '/images/hero-showroom.jpg',
      2,
    ],
    [
      'bnr_bridal',
      'bridal_edit',
      'THE BRIDAL TROUSSEAU',
      'Six Yards for the Seven Vows',
      'Private bridal draping appointments across Mumbai, Jaipur & live video viewings directly from the loom room.',
      'Book Draping Session',
      '/bridal',
      '/images/occasion-bridal.jpg',
      3,
    ],
  ];
  const upsertBanner = db.prepare(`
    INSERT INTO banners (id, slot, eyebrow, title, subtitle, cta_label, cta_link, image_url, sort_order, is_active, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(id) DO UPDATE SET title=excluded.title, subtitle=excluded.subtitle, image_url=excluded.image_url, updated_at=excluded.updated_at
  `);
  for (const b of banners) upsertBanner.run(...b, now());

  // 6. Seed Shoppable Lookbook ("Draped in Light")
  const lookbook = [
    [
      'lb_01',
      'The Crimson Muhurtham',
      'Pure Mulberry Kanjivaram with antique korvai zari border',
      'bridal',
      '/images/occasion-bridal.jpg',
      JSON.stringify([
        { x: 52, y: 58, productSlug: 'maharani-crimson-kanjivaram-silk', label: 'Crimson Kanjivaram' },
        { x: 58, y: 80, productSlug: 'devika-muhurtham-temple-silk', label: 'Temple Pallu' },
      ]),
      1,
    ],
    [
      'lb_02',
      'Candlelit Sangeet',
      'Antique gold tissue Banarasi with emerald border',
      'festive',
      '/images/occasion-festive.jpg',
      JSON.stringify([
        { x: 48, y: 52, productSlug: 'noor-gold-tissue-banarasi', label: 'Gold Tissue Banarasi' },
        { x: 54, y: 78, productSlug: 'awadh-emerald-border-banarasi', label: 'Emerald Border' },
      ]),
      2,
    ],
    [
      'lb_03',
      'Heirloom Paithani',
      'Oblique square peacock & lotus tapestry woven in Yeola',
      'bridal',
      '/images/weave-paithani.jpg',
      JSON.stringify([
        { x: 46, y: 48, productSlug: 'yeola-mor-peacock-paithani', label: 'Mor Paithani' },
        { x: 64, y: 72, productSlug: 'peshwa-nauvari-paithani', label: '9-Yard Nauvari' },
      ]),
      3,
    ],
    [
      'lb_04',
      'Morning Handloom',
      'Breathable ivory Chanderi & sage zari linen drapes',
      'daily',
      '/images/occasion-daily.jpg',
      JSON.stringify([
        { x: 52, y: 55, productSlug: 'deccan-sage-zari-linen', label: 'Sage Zari Linen' },
        { x: 38, y: 38, productSlug: 'malwa-chanderi-zari-buti', label: 'Chanderi Coin-Buti' },
      ]),
      4,
    ],
  ];
  const upsertLook = db.prepare(`
    INSERT INTO lookbook_items (id, title, subtitle, occasion, image_url, tags_json, sort_order, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    ON CONFLICT(id) DO UPDATE SET title=excluded.title, tags_json=excluded.tags_json
  `);
  for (const l of lookbook) upsertLook.run(...l);

  // 7. Seed Vertical Video Stories Carousel ("Silk, in Motion")
  const reels = [
    [
      'rel_01',
      'Inside the Korvai Loom',
      'Three shuttles weaving a crimson bridal Kanjivaram border.',
      '/images/hero-velvet.jpg',
      '',
      'maharani-crimson-kanjivaram-silk',
      '0:24',
      '48.2K',
      1,
    ],
    [
      'rel_02',
      'Bridal Draping Edit',
      'Pleating a wide-border silk saree for effortless fall.',
      '/images/occasion-bridal.jpg',
      '',
      'devika-muhurtham-temple-silk',
      '0:19',
      '91.6K',
      2,
    ],
    [
      'rel_03',
      'Yeola Peacock Pallu',
      'Close-up of hand-interlocked Paithani lotus motifs.',
      '/images/weave-paithani.jpg',
      '',
      'yeola-mor-peacock-paithani',
      '0:31',
      '34.9K',
      3,
    ],
    [
      'rel_04',
      'Three Colourways, One Weave',
      'Crimson, Antique Gold Tissue & Pearl Ivory side-by-side.',
      '/images/three-finishes.jpg',
      '',
      'saubhagya-signature-peacock-kanjivaram',
      '0:15',
      '62.1K',
      4,
    ],
    [
      'rel_05',
      'Hand-Painted Organza',
      'Watercolour blush roses brushing sheer silk organza.',
      '/images/occasion-organza.jpg',
      '',
      'gulbahar-hand-painted-organza',
      '0:22',
      '41.0K',
      5,
    ],
  ];
  const upsertReel = db.prepare(`
    INSERT INTO reels (id, title, caption, poster_url, video_url, linked_product_slug, duration_label, views_label, sort_order, is_active, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(id) DO UPDATE SET title=excluded.title, poster_url=excluded.poster_url, updated_at=excluded.updated_at
  `);
  for (const r of reels) upsertReel.run(...r, now());

  // 8. Seed Sample Availability Inquiries
  db.prepare(`
    INSERT INTO inquiries (id, user_id, name, email, phone, inquiry_type, preferred_date, preferred_slot, product_slug, message, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'inq_demo_1',
    demoCustId,
    'Meera Deshmukh',
    'meera@example.com',
    '+919820055432',
    'whatsapp_check',
    '2027-01-05',
    '11:30 AM IST',
    'maharani-crimson-kanjivaram-silk',
    'Hi, is the Maharani Crimson Kanjivaram (9-Yard Nauvari option) currently available at Kala Ghoda showroom?',
    'new',
    now()
  );

  // 9. Seed Showroom Contact Settings
  db.prepare(`
    INSERT INTO showroom_settings (
      id, showroom_name, whatsapp_number, phone_number, email, business_hours, primary_address, welcome_note, updated_at
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'SAUBHAGYA EMPORIUM Handloom Sarees',
    '919820019540',
    '+912248901954',
    'concierge@saubhagyaemporium.in',
    'Mon – Sun · 11:00 AM – 8:00 PM IST',
    'Kala Ghoda, Fort, Mumbai 400001 | Johari Bazaar, Jaipur',
    'Namaste SAUBHAGYA EMPORIUM Saree Showroom, I would like to check availability for:',
    now()
  );

  return { skipped: false, count: products.length };
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  const res = seedDatabase({ force: process.argv.includes('--force') });
  console.log('Saree showroom seed complete:', res);
}
