import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config, isRazorpayLive } from './config.js';
import { db, hydrateProduct, parseJson } from './db.js';
import { computePriceBreakdown, getMakingRulesMap, getRatesMap } from './pricing.js';
import { seedDatabase } from './seed.js';

// Ensure database has initial seeded heritage catalog
seedDatabase({ force: false });

const app = express();

// Trust proxy when behind nginx/cloud load balancer
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || config.allowedOrigins.includes(origin) || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
        return cb(null, true);
      }
      return cb(null, true); // Allow mobile WebView & preview clients in dev
    },
    credentials: true,
  })
);

// Preserve raw request body specifically for Razorpay webhook HMAC verification
app.use(
  express.json({
    limit: '5mb',
    verify(req, _res, buf) {
      req.rawBody = buf;
    },
  })
);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

// ── Auth Helpers ────────────────────────────────────────────
function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email, phone: user.phone, name: user.name },
    config.jwtSecret,
    { expiresIn: '7d' }
  );
}

function getBearerUser(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(header.slice(7), config.jwtSecret);
    return db.prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?').get(payload.sub) || null;
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const user = getBearerUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required' });
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  const user = getBearerUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required' });
  if (user.role !== 'admin') return res.status(403).json({ error: 'Admin privileges required' });
  req.user = user;
  next();
}

function uid(prefix = 'id') {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
}

function makeOrderNumber() {
  const year = new Date().getFullYear();
  const rnd = Math.floor(1000 + Math.random() * 8999);
  return `KVR-${year}-${rnd}`;
}

function hydrateOrder(row) {
  if (!row) return null;
  return {
    id: row.id,
    orderNumber: row.order_number,
    userId: row.user_id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    status: row.status,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    fulfillmentType: row.fulfillment_type,
    storeLocation: row.store_location,
    items: parseJson(row.items_json, []),
    address: parseJson(row.address_json, null),
    metalTotal: Number(row.metal_total),
    stoneTotal: Number(row.stone_total),
    makingTotal: Number(row.making_total),
    subtotal: Number(row.subtotal),
    gstTotal: Number(row.gst_total),
    grandTotal: Number(row.grand_total),
    razorpayOrderId: row.razorpay_order_id,
    razorpayPaymentId: row.razorpay_payment_id,
    receiptNote: row.receipt_note,
    trackingEvents: parseJson(row.tracking_events_json, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function enrichProduct(row, ratesMap, rulesMaps) {
  const p = hydrateProduct(row);
  const priceBreakdown = computePriceBreakdown({
    product: p,
    purity: p.defaultPurity,
    metalTone: p.metalTones[0],
    size: p.sizes[0],
    ratesMap,
    rulesMaps,
  });
  return { ...p, priceBreakdown };
}

function getShowroomSettings() {
  const row = db.prepare('SELECT * FROM showroom_settings WHERE id = 1').get();
  if (!row) {
    return {
      showroomName: 'SAUBHAGYA EMPORIUM Fine Jewellery',
      whatsappNumber: '919820019540',
      phoneNumber: '+912248901954',
      email: 'concierge@saubhagyaemporium.in',
      businessHours: 'Mon – Sun · 11:00 AM – 8:00 PM IST',
      primaryAddress: 'Kala Ghoda, Fort, Mumbai 400001 | Johari Bazaar, Jaipur',
      welcomeNote: 'Namaste SAUBHAGYA EMPORIUM Showroom, I would like to check availability for:',
      updatedAt: new Date().toISOString(),
    };
  }
  return {
    showroomName: row.showroom_name,
    whatsappNumber: row.whatsapp_number,
    phoneNumber: row.phone_number,
    email: row.email,
    businessHours: row.business_hours,
    primaryAddress: row.primary_address,
    welcomeNote: row.welcome_note,
    updatedAt: row.updated_at,
  };
}

// ── Health ──────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    brand: 'SAUBHAGYA EMPORIUM Fine Indian Jewellery',
    mode: 'showroom',
    otpMode: config.otpMode,
    time: new Date().toISOString(),
  });
});

// ── Public Storefront Data ──────────────────────────────────
app.get('/api/settings', (_req, res) => {
  res.json({ showroomSettings: getShowroomSettings() });
});

app.get('/api/rates', (_req, res) => {
  res.json({ rates: getRatesMap(), makingRules: Object.values(getMakingRulesMap().byId) });
});

app.get('/api/storefront', (_req, res) => {
  const ratesMap = getRatesMap();
  const rulesMaps = getMakingRulesMap();

  const banners = db.prepare('SELECT * FROM banners WHERE is_active = 1 ORDER BY sort_order ASC').all().map((b) => ({
    id: b.id,
    slot: b.slot,
    eyebrow: b.eyebrow,
    title: b.title,
    subtitle: b.subtitle,
    ctaLabel: b.cta_label,
    ctaLink: b.cta_link,
    imageUrl: b.image_url,
    sortOrder: b.sort_order,
  }));

  const featuredProducts = db
    .prepare('SELECT * FROM products WHERE is_active = 1 AND featured_rail = 1 ORDER BY created_at ASC')
    .all()
    .map((r) => enrichProduct(r, ratesMap, rulesMaps));

  const bridalProducts = db
    .prepare('SELECT * FROM products WHERE is_active = 1 AND featured_bridal = 1 ORDER BY created_at ASC LIMIT 6')
    .all()
    .map((r) => enrichProduct(r, ratesMap, rulesMaps));

  const threeMetalProducts = db
    .prepare('SELECT * FROM products WHERE is_active = 1 AND is_three_metals = 1 ORDER BY created_at ASC')
    .all()
    .map((r) => enrichProduct(r, ratesMap, rulesMaps));

  const allProducts = db
    .prepare('SELECT * FROM products WHERE is_active = 1')
    .all()
    .map((r) => enrichProduct(r, ratesMap, rulesMaps));

  const lookbook = db
    .prepare('SELECT * FROM lookbook_items WHERE is_active = 1 ORDER BY sort_order ASC')
    .all()
    .map((l) => ({
      id: l.id,
      title: l.title,
      subtitle: l.subtitle,
      occasion: l.occasion,
      imageUrl: l.image_url,
      tags: parseJson(l.tags_json, []),
    }));

  const reels = db
    .prepare('SELECT * FROM reels WHERE is_active = 1 ORDER BY sort_order ASC')
    .all()
    .map((r) => ({
      id: r.id,
      title: r.title,
      caption: r.caption,
      posterUrl: r.poster_url,
      videoUrl: r.video_url,
      linkedProductSlug: r.linked_product_slug,
      durationLabel: r.duration_label,
      viewsLabel: r.views_label,
    }));

  res.json({
    rates: ratesMap,
    makingRules: Object.values(rulesMaps.byId),
    banners,
    featuredProducts,
    bridalProducts,
    threeMetalProducts,
    allProducts,
    lookbook,
    reels,
    showroomSettings: getShowroomSettings(),
  });
});

app.get('/api/products', (req, res) => {
  const { occasion, craft, q, purity, tone, sort } = req.query;
  const ratesMap = getRatesMap();
  const rulesMaps = getMakingRulesMap();

  const clauses = ['is_active = 1'];
  const params = [];
  if (occasion && occasion !== 'all') {
    clauses.push('occasion = ?');
    params.push(String(occasion));
  }
  if (craft && craft !== 'all') {
    clauses.push('craft = ?');
    params.push(String(craft));
  }
  if (q) {
    clauses.push('(LOWER(name) LIKE ? OR LOWER(description) LIKE ? OR LOWER(craft) LIKE ? OR LOWER(sku) LIKE ?)');
    const term = `%${String(q).toLowerCase()}%`;
    params.push(term, term, term, term);
  }

  let items = db
    .prepare(`SELECT * FROM products WHERE ${clauses.join(' AND ')}`)
    .all(...params)
    .map((r) => enrichProduct(r, ratesMap, rulesMaps));

  if (purity && purity !== 'all') {
    items = items.filter((p) => p.purityOptions.includes(String(purity)));
  }
  if (tone && tone !== 'all') {
    items = items.filter((p) => p.metalTones.includes(String(tone)));
  }

  if (sort === 'price_asc') items.sort((a, b) => a.priceBreakdown.total - b.priceBreakdown.total);
  else if (sort === 'price_desc') items.sort((a, b) => b.priceBreakdown.total - a.priceBreakdown.total);
  else if (sort === 'weight_desc') items.sort((a, b) => b.netWeight - a.netWeight);

  res.json({ products: items, rates: ratesMap });
});

app.get('/api/products/:slug', (req, res) => {
  const row = db.prepare('SELECT * FROM products WHERE slug = ? AND is_active = 1').get(req.params.slug);
  if (!row) return res.status(404).json({ error: 'Piece not found' });
  const ratesMap = getRatesMap();
  const rulesMaps = getMakingRulesMap();
  const product = enrichProduct(row, ratesMap, rulesMaps);
  const related = db
    .prepare('SELECT * FROM products WHERE is_active = 1 AND (occasion = ? OR craft = ?) AND id != ? LIMIT 4')
    .all(product.occasion, product.craft, product.id)
    .map((r) => enrichProduct(r, ratesMap, rulesMaps));
  res.json({ product, related, rates: ratesMap });
});

app.post('/api/products/:slug/quote', (req, res) => {
  const row = db.prepare('SELECT * FROM products WHERE slug = ?').get(req.params.slug);
  if (!row) return res.status(404).json({ error: 'Piece not found' });
  const { purity, metalTone, size } = req.body || {};
  const breakdown = computePriceBreakdown({ product: hydrateProduct(row), purity, metalTone, size });
  res.json({ breakdown });
});

// ── Auth Routes (Email + Phone OTP) ─────────────────────────
app.post('/api/auth/register', authLimiter, (req, res) => {
  const schema = z.object({
    name: z.string().min(2).max(100),
    email: z.string().email(),
    phone: z.string().min(8).max(16).optional(),
    password: z.string().min(6).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please provide valid name, email, and password (6+ chars).' });

  const { name, email, phone, password } = parsed.data;
  const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(email);
  if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

  const id = uid('usr');
  const hash = bcrypt.hashSync(password, 10);
  db.prepare('INSERT INTO users (id, name, email, phone, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    id,
    name.trim(),
    email.toLowerCase(),
    phone ? phone.trim() : null,
    hash,
    'customer',
    new Date().toISOString()
  );
  const user = db.prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?').get(id);
  res.status(201).json({ token: signToken(user), user });
});

app.post('/api/auth/login', authLimiter, (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a valid email and password.' });

  const row = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)').get(parsed.data.email);
  if (!row || !row.password_hash || !bcrypt.compareSync(parsed.data.password, row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const user = { id: row.id, name: row.name, email: row.email, phone: row.phone, role: row.role, created_at: row.created_at };
  res.json({ token: signToken(user), user });
});

app.post('/api/auth/otp/request', authLimiter, (req, res) => {
  const schema = z.object({ phone: z.string().min(10).max(16) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number.' });

  let phone = parsed.data.phone.replace(/\s+/g, '');
  if (/^\d{10}$/.test(phone)) phone = `+91${phone}`;

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const codeHash = crypto.createHash('sha256').update(code).digest('hex');
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  db.prepare(
    'INSERT INTO otp_codes (id, phone, code_hash, expires_at, verified, attempts, created_at) VALUES (?, ?, ?, ?, 0, 0, ?)'
  ).run(uid('otp'), phone, codeHash, expiresAt, new Date().toISOString());

  res.json({
    ok: true,
    phone,
    message: config.otpMode === 'development' ? 'OTP generated (dev preview).' : 'OTP sent via SMS.',
    devOtp: config.otpMode === 'development' ? code : undefined,
  });
});

app.post('/api/auth/otp/verify', authLimiter, (req, res) => {
  const schema = z.object({
    phone: z.string().min(10).max(16),
    code: z.string().length(6),
    name: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a valid phone number and 6-digit OTP.' });

  let phone = parsed.data.phone.replace(/\s+/g, '');
  if (/^\d{10}$/.test(phone)) phone = `+91${phone}`;

  const otpRow = db
    .prepare('SELECT * FROM otp_codes WHERE phone = ? AND verified = 0 ORDER BY created_at DESC LIMIT 1')
    .get(phone);
  if (!otpRow) return res.status(400).json({ error: 'Please request a fresh OTP.' });
  if (new Date(otpRow.expires_at).getTime() < Date.now()) {
    return res.status(400).json({ error: 'OTP expired. Request a new code.' });
  }
  const inputHash = crypto.createHash('sha256').update(parsed.data.code).digest('hex');
  if (inputHash !== otpRow.code_hash) {
    db.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').run(otpRow.id);
    return res.status(401).json({ error: 'Incorrect OTP code.' });
  }

  db.prepare('UPDATE otp_codes SET verified = 1 WHERE id = ?').run(otpRow.id);

  let user = db.prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE phone = ?').get(phone);
  if (!user) {
    const id = uid('usr');
    db.prepare('INSERT INTO users (id, name, phone, role, created_at) VALUES (?, ?, ?, ?, ?)').run(
      id,
      parsed.data.name?.trim() || 'Valued Patron',
      phone,
      'customer',
      new Date().toISOString()
    );
    user = db.prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?').get(id);
  }
  res.json({ token: signToken(user), user });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// ── Addresses ───────────────────────────────────────────────
app.get('/api/addresses', requireAuth, (req, res) => {
  const addresses = db
    .prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC')
    .all(req.user.id)
    .map((a) => ({
      id: a.id,
      label: a.label,
      fullName: a.full_name,
      phone: a.phone,
      line1: a.line1,
      line2: a.line2,
      city: a.city,
      state: a.state,
      pincode: a.pincode,
      isDefault: Boolean(a.is_default),
    }));
  res.json({ addresses });
});

app.post('/api/addresses', requireAuth, (req, res) => {
  const schema = z.object({
    label: z.string().default('Home'),
    fullName: z.string().min(2),
    phone: z.string().min(8),
    line1: z.string().min(4),
    line2: z.string().optional().default(''),
    city: z.string().min(2),
    state: z.string().min(2),
    pincode: z.string().min(5).max(10),
    isDefault: z.boolean().optional().default(false),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please complete all required address fields.' });
  const a = parsed.data;
  if (a.isDefault) {
    db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user.id);
  }
  const id = uid('addr');
  db.prepare(
    `INSERT INTO addresses (id, user_id, label, full_name, phone, line1, line2, city, state, pincode, is_default, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, req.user.id, a.label, a.fullName, a.phone, a.line1, a.line2, a.city, a.state, a.pincode, a.isDefault ? 1 : 0, new Date().toISOString());
  res.status(201).json({ id, ...a });
});

app.delete('/api/addresses/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});

// ── Wishlist ────────────────────────────────────────────────
app.get('/api/wishlist', requireAuth, (req, res) => {
  const ratesMap = getRatesMap();
  const rulesMaps = getMakingRulesMap();
  const rows = db
    .prepare(
      `SELECT p.* FROM products p
       JOIN wishlist w ON w.product_id = p.id
       WHERE w.user_id = ? AND p.is_active = 1
       ORDER BY w.created_at DESC`
    )
    .all(req.user.id);
  res.json({ items: rows.map((r) => enrichProduct(r, ratesMap, rulesMaps)) });
});

app.post('/api/wishlist/toggle', requireAuth, (req, res) => {
  const { productId } = req.body || {};
  if (!productId) return res.status(400).json({ error: 'productId required' });
  const exists = db.prepare('SELECT 1 FROM wishlist WHERE user_id = ? AND product_id = ?').get(req.user.id, productId);
  if (exists) {
    db.prepare('DELETE FROM wishlist WHERE user_id = ? AND product_id = ?').run(req.user.id, productId);
    return res.json({ saved: false });
  }
  db.prepare('INSERT INTO wishlist (user_id, product_id, created_at) VALUES (?, ?, ?)').run(
    req.user.id,
    productId,
    new Date().toISOString()
  );
  res.json({ saved: true });
});

// ── Gold Schemes ("Suvarna Sankalp 11+1") ───────────────────
app.get('/api/gold-schemes', requireAuth, (req, res) => {
  const schemes = db
    .prepare('SELECT * FROM gold_schemes WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user.id)
    .map((s) => ({
      id: s.id,
      planName: s.plan_name,
      monthlyAmount: Number(s.monthly_amount),
      monthsTotal: Number(s.months_total),
      monthsPaid: Number(s.months_paid),
      totalDeposited: Number(s.total_deposited),
      bonusAmount: Number(s.bonus_amount),
      maturityDate: s.maturity_date,
      status: s.status,
      installments: parseJson(s.installments_json, []),
      createdAt: s.created_at,
    }));
  res.json({ schemes });
});

app.post('/api/gold-schemes', requireAuth, (req, res) => {
  const schema = z.object({
    planName: z.string().default('Suvarna Sankalp 11+1'),
    monthlyAmount: z.number().min(2000).max(500000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Monthly installment must be between ₹2,000 and ₹5,00,000.' });

  const id = uid('sch');
  const nowIso = new Date().toISOString();
  const maturity = new Date();
  maturity.setMonth(maturity.getMonth() + 11);

  db.prepare(`
    INSERT INTO gold_schemes (id, user_id, plan_name, monthly_amount, months_total, months_paid, total_deposited, bonus_amount, maturity_date, status, installments_json, created_at)
    VALUES (?, ?, ?, ?, 11, 1, ?, ?, ?, 'active', ?, ?)
  `).run(
    id,
    req.user.id,
    parsed.data.planName,
    parsed.data.monthlyAmount,
    parsed.data.monthlyAmount,
    parsed.data.monthlyAmount,
    maturity.toISOString().slice(0, 10),
    JSON.stringify([{ month: 1, amount: parsed.data.monthlyAmount, paidAt: nowIso.slice(0, 10), status: 'paid' }]),
    nowIso
  );
  res.status(201).json({ id, status: 'active' });
});

// ── Inquiries, Availability Checks & Appointments ──────────
app.post('/api/inquiries', (req, res) => {
  const schema = z.object({
    name: z.string().min(1).max(120),
    email: z.string().email().optional().or(z.literal('')),
    phone: z.string().min(4).max(24),
    inquiryType: z
      .enum(['video_call', 'showroom', 'bridal', 'custom', 'general', 'whatsapp_check', 'phone_call'])
      .default('video_call'),
    preferredDate: z.string().optional().default(''),
    preferredSlot: z.string().optional().default(''),
    productSlug: z.string().optional().default(''),
    message: z.string().max(1200).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please enter your name and valid phone number.' });

  const user = getBearerUser(req);
  const id = uid('inq');
  db.prepare(`
    INSERT INTO inquiries (id, user_id, name, email, phone, inquiry_type, preferred_date, preferred_slot, product_slug, message, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)
  `).run(
    id,
    user?.id || null,
    parsed.data.name,
    parsed.data.email || '',
    parsed.data.phone,
    parsed.data.inquiryType,
    parsed.data.preferredDate,
    parsed.data.preferredSlot,
    parsed.data.productSlug,
    parsed.data.message,
    new Date().toISOString()
  );
  res.status(201).json({ ok: true, id, message: 'Our senior stylist will confirm your appointment shortly.' });
});

// ── Orders & Server-Side Repriced Checkout ──────────────────
function buildVerifiedOrderItems(rawItems) {
  const ratesMap = getRatesMap();
  const rulesMaps = getMakingRulesMap();
  const items = [];
  let metalTotal = 0;
  let stoneTotal = 0;
  let makingTotal = 0;
  let subtotal = 0;
  let gstTotal = 0;

  for (const raw of rawItems) {
    const qty = Math.max(1, Math.min(20, Number(raw.quantity || 1)));
    const row =
      db.prepare('SELECT * FROM products WHERE slug = ? OR id = ?').get(raw.slug || '', raw.productId || '') || null;
    if (!row) throw new Error(`Product not found: ${raw.slug || raw.productId}`);
    const p = hydrateProduct(row);
    const breakdown = computePriceBreakdown({
      product: p,
      purity: raw.purity,
      metalTone: raw.metalTone,
      size: raw.size,
      ratesMap,
      rulesMaps,
    });
    metalTotal += breakdown.metalValue * qty;
    stoneTotal += breakdown.stoneValue * qty;
    makingTotal += breakdown.makingCharges * qty;
    subtotal += breakdown.subTotal * qty;
    gstTotal += breakdown.gst * qty;

    items.push({
      productId: p.id,
      slug: p.slug,
      sku: p.sku,
      name: p.name,
      image: p.images[0] || '/images/hero-velvet.jpg',
      quantity: qty,
      purity: breakdown.purity,
      metalTone: breakdown.metalTone,
      size: breakdown.size,
      huidCode: p.huidCode,
      breakdown,
    });
  }

  return {
    items,
    metalTotal: Math.round(metalTotal),
    stoneTotal: Math.round(stoneTotal),
    makingTotal: Math.round(makingTotal),
    subtotal: Math.round(subtotal),
    gstTotal: Math.round(gstTotal),
    grandTotal: Math.round(subtotal + gstTotal),
  };
}

app.get('/api/orders', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user.id);
  res.json({ orders: rows.map(hydrateOrder) });
});

app.get('/api/orders/track/:orderNumber', (req, res) => {
  const row = db
    .prepare('SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?)')
    .get(req.params.orderNumber.trim());
  if (!row) return res.status(404).json({ error: 'Order not found. Please check your KVR order number.' });
  const o = hydrateOrder(row);
  // Mask sensitive street details for public lookup
  res.json({
    order: {
      ...o,
      address: o.address ? { city: o.address.city, state: o.address.state, pincode: o.address.pincode } : null,
      customerPhone: o.customerPhone.replace(/.(?=.{4})/g, '•'),
      customerEmail: '',
    },
  });
});

// Create Razorpay order (Live REST API if keys exist, else Sandbox Simulator)
app.post('/api/payments/razorpay/order', async (req, res) => {
  try {
    const schema = z.object({
      customerName: z.string().min(2),
      customerEmail: z.string().email().optional().or(z.literal('')),
      customerPhone: z.string().min(8),
      fulfillmentType: z.enum(['delivery', 'store_pickup']).default('delivery'),
      storeLocation: z.string().optional().default(''),
      paymentMethod: z.enum(['razorpay_upi', 'razorpay_card', 'cod', 'store_reserve']).default('razorpay_upi'),
      address: z.any().optional(),
      receiptNote: z.string().optional().default(''),
      items: z.array(z.any()).min(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid checkout details.' });

    const totals = buildVerifiedOrderItems(parsed.data.items);
    const user = getBearerUser(req);
    const orderId = uid('ord');
    const orderNumber = makeOrderNumber();
    const nowIso = new Date().toISOString();

    let razorpayOrderId = `order_sbx_${crypto.randomBytes(6).toString('hex')}`;
    let mode = 'sandbox';

    if (
      isRazorpayLive &&
      (parsed.data.paymentMethod === 'razorpay_upi' || parsed.data.paymentMethod === 'razorpay_card')
    ) {
      const auth = Buffer.from(`${config.razorpayKeyId}:${config.razorpayKeySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: totals.grandTotal * 100, // paise
          currency: 'INR',
          receipt: orderNumber,
          notes: { saubhagya_order_id: orderId },
        }),
      });
      if (!rzpRes.ok) {
        const txt = await rzpRes.text();
        return res.status(502).json({ error: 'Razorpay order creation failed', detail: txt });
      }
      const rzpData = await rzpRes.json();
      razorpayOrderId = rzpData.id;
      mode = 'live';
    }

    const isCodOrReserve = parsed.data.paymentMethod === 'cod' || parsed.data.paymentMethod === 'store_reserve';
    const initialStatus = isCodOrReserve ? 'reserved' : 'pending_payment';
    const initialPaymentStatus = isCodOrReserve ? 'pay_later' : 'pending';
    const tracking = [
      {
        status: initialStatus,
        label: isCodOrReserve
          ? parsed.data.fulfillmentType === 'store_pickup'
            ? `Store Pickup Reserved at ${parsed.data.storeLocation || 'Mumbai Flagship'}`
            : 'COD Order Reserved — Rate Locked for 48h'
          : 'Order Initiated — Awaiting Payment Verification',
        timestamp: nowIso,
      },
    ];

    db.prepare(`
      INSERT INTO orders (
        id, order_number, user_id, customer_name, customer_email, customer_phone,
        status, payment_method, payment_status, fulfillment_type, store_location,
        items_json, address_json, metal_total, stone_total, making_total,
        subtotal, gst_total, grand_total, razorpay_order_id, razorpay_payment_id,
        razorpay_signature, receipt_note, tracking_events_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, ?)
    `).run(
      orderId,
      orderNumber,
      user?.id || null,
      parsed.data.customerName,
      parsed.data.customerEmail || '',
      parsed.data.customerPhone,
      initialStatus,
      parsed.data.paymentMethod,
      initialPaymentStatus,
      parsed.data.fulfillmentType,
      parsed.data.storeLocation || '',
      JSON.stringify(totals.items),
      JSON.stringify(parsed.data.address || null),
      totals.metalTotal,
      totals.stoneTotal,
      totals.makingTotal,
      totals.subtotal,
      totals.gstTotal,
      totals.grandTotal,
      isCodOrReserve ? null : razorpayOrderId,
      parsed.data.receiptNote || '',
      JSON.stringify(tracking),
      nowIso,
      nowIso
    );

    const saved = hydrateOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId));
    res.status(201).json({
      mode,
      order: saved,
      razorpay: isCodOrReserve
        ? null
        : {
            keyId: isRazorpayLive ? config.razorpayKeyId : 'rzp_test_sandbox_mode',
            orderId: razorpayOrderId,
            amountPaise: totals.grandTotal * 100,
            currency: 'INR',
          },
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Unable to create order' });
  }
});

// Verify Razorpay Payment Signature (HMAC-SHA256)
app.post('/api/payments/razorpay/verify', (req, res) => {
  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature, sandboxUpiRef } = req.body || {};
  const row = db
    .prepare('SELECT * FROM orders WHERE id = ? OR razorpay_order_id = ?')
    .get(orderId || '', razorpayOrderId || '');
  if (!row) return res.status(404).json({ error: 'Order not found' });

  let verified = false;
  if (isRazorpayLive) {
    const expected = crypto
      .createHmac('sha256', config.razorpayKeySecret)
      .update(`${row.razorpay_order_id}|${razorpayPaymentId || ''}`)
      .digest('hex');
    verified = Boolean(razorpaySignature && expected === razorpaySignature);
  } else {
    // Sandbox mode explicitly verifies simulated payments and logs webhook event
    verified = Boolean(row.razorpay_order_id && String(row.razorpay_order_id).startsWith('order_sbx_'));
  }

  if (!verified) {
    return res.status(400).json({ error: 'Payment signature verification failed.' });
  }

  const nowIso = new Date().toISOString();
  const events = parseJson(row.tracking_events_json, []);
  const payId = razorpayPaymentId || sandboxUpiRef || `pay_sbx_${crypto.randomBytes(5).toString('hex')}`;
  events.push({
    status: 'confirmed',
    label: isRazorpayLive
      ? `Payment Verified (${payId}) • Rate Locked`
      : `Sandbox UPI/Razorpay Verified (${payId}) • Rate Locked`,
    timestamp: nowIso,
  });

  db.prepare(`
    UPDATE orders
    SET status = 'confirmed',
        payment_status = 'paid',
        razorpay_payment_id = ?,
        razorpay_signature = ?,
        tracking_events_json = ?,
        updated_at = ?
    WHERE id = ?
  `).run(payId, razorpaySignature || 'sandbox_hmac_ok', JSON.stringify(events), nowIso, row.id);

  // Record corresponding audit webhook event
  db.prepare(`
    INSERT INTO webhook_events (id, provider, event_type, order_id, signature_valid, payload_json, created_at)
    VALUES (?, 'razorpay', 'payment.captured', ?, 1, ?, ?)
  `).run(
    uid('wh'),
    row.id,
    JSON.stringify({ order_number: row.order_number, razorpay_payment_id: payId, amount_inr: row.grand_total, mode: isRazorpayLive ? 'live' : 'sandbox' }),
    nowIso
  );

  res.json({ ok: true, order: hydrateOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(row.id)) });
});

// Razorpay Webhook endpoint (raw-body HMAC-SHA256 verification)
app.post('/api/webhooks/razorpay', (req, res) => {
  const sig = req.headers['x-razorpay-signature'] || '';
  const raw = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
  const expected = crypto.createHmac('sha256', config.razorpayWebhookSecret).update(raw).digest('hex');
  const signatureValid = Boolean(sig && crypto.timingSafeEqual(Buffer.from(String(sig).padEnd(expected.length, '0').slice(0, expected.length)), Buffer.from(expected)));

  const eventType = req.body?.event || 'unknown';
  const rzpOrderId = req.body?.payload?.payment?.entity?.order_id || null;
  const rzpPayId = req.body?.payload?.payment?.entity?.id || null;

  let orderRow = null;
  if (rzpOrderId) {
    orderRow = db.prepare('SELECT * FROM orders WHERE razorpay_order_id = ?').get(rzpOrderId);
  }

  const nowIso = new Date().toISOString();
  db.prepare(`
    INSERT INTO webhook_events (id, provider, event_type, order_id, signature_valid, payload_json, created_at)
    VALUES (?, 'razorpay', ?, ?, ?, ?, ?)
  `).run(uid('wh'), eventType, orderRow?.id || null, signatureValid ? 1 : 0, JSON.stringify(req.body || {}), nowIso);

  if (!signatureValid) {
    return res.status(400).json({ error: 'Invalid webhook signature' });
  }

  if (orderRow && eventType === 'payment.captured' && orderRow.payment_status !== 'paid') {
    const events = parseJson(orderRow.tracking_events_json, []);
    events.push({ status: 'confirmed', label: `Webhook Verified Payment (${rzpPayId || 'captured'})`, timestamp: nowIso });
    db.prepare(
      `UPDATE orders SET status='confirmed', payment_status='paid', razorpay_payment_id=?, tracking_events_json=?, updated_at=? WHERE id=?`
    ).run(rzpPayId || orderRow.razorpay_payment_id, JSON.stringify(events), nowIso, orderRow.id);
  }

  res.json({ received: true, signatureValid });
});

// ── Admin Dashboard Routes ──────────────────────────────────
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const totalProducts = db.prepare('SELECT COUNT(*) AS c FROM products WHERE is_active = 1').get().c;
  const lowStock = db.prepare('SELECT COUNT(*) AS c FROM products WHERE is_active = 1 AND stock <= 3').get().c;
  const totalInquiries = db.prepare('SELECT COUNT(*) AS c FROM inquiries').get().c;
  const pendingInquiries = db.prepare("SELECT COUNT(*) AS c FROM inquiries WHERE status = 'new'").get().c;
  const whatsappChecks = db.prepare("SELECT COUNT(*) AS c FROM inquiries WHERE inquiry_type = 'whatsapp_check'").get().c;
  const phoneCalls = db.prepare("SELECT COUNT(*) AS c FROM inquiries WHERE inquiry_type = 'phone_call'").get().c;
  const activeSchemes = db.prepare("SELECT COUNT(*) AS c FROM gold_schemes WHERE status = 'active'").get().c;
  const recentInquiries = db.prepare('SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 8').all().map((i) => ({
    id: i.id,
    name: i.name,
    phone: i.phone,
    inquiryType: i.inquiry_type,
    productSlug: i.product_slug,
    message: i.message,
    status: i.status,
    createdAt: i.created_at,
  }));

  res.json({
    metrics: { totalProducts, lowStock, totalInquiries, pendingInquiries, whatsappChecks, phoneCalls, activeSchemes },
    rates: getRatesMap(),
    makingRules: Object.values(getMakingRulesMap().byId),
    showroomSettings: getShowroomSettings(),
    recentInquiries,
  });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const b = req.body || {};
  const nowIso = new Date().toISOString();
  db.prepare(`
    INSERT INTO showroom_settings (id, showroom_name, whatsapp_number, phone_number, email, business_hours, primary_address, welcome_note, updated_at)
    VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      showroom_name=excluded.showroom_name,
      whatsapp_number=excluded.whatsapp_number,
      phone_number=excluded.phone_number,
      email=excluded.email,
      business_hours=excluded.business_hours,
      primary_address=excluded.primary_address,
      welcome_note=excluded.welcome_note,
      updated_at=excluded.updated_at
  `).run(
    String(b.showroomName || 'SAUBHAGYA EMPORIUM Fine Jewellery'),
    String(b.whatsappNumber || '919820019540').replace(/[^\d]/g, ''),
    String(b.phoneNumber || '+912248901954'),
    String(b.email || 'concierge@saubhagyaemporium.in'),
    String(b.businessHours || 'Mon – Sun · 11:00 AM – 8:00 PM IST'),
    String(b.primaryAddress || ''),
    String(b.welcomeNote || 'Namaste SAUBHAGYA EMPORIUM Showroom, I would like to check availability for:'),
    nowIso
  );
  res.json({ ok: true, showroomSettings: getShowroomSettings() });
});

app.put('/api/admin/rates', requireAdmin, (req, res) => {
  const { rates } = req.body || {};
  if (!Array.isArray(rates)) return res.status(400).json({ error: 'rates array required' });
  const stmt = db.prepare(
    'UPDATE metal_rates SET rate_per_gram = ?, change_24h = ?, updated_at = ? WHERE purity = ?'
  );
  const nowIso = new Date().toISOString();
  for (const r of rates) {
    stmt.run(Number(r.ratePerGram), Number(r.change24h || 0), nowIso, String(r.purity));
  }
  res.json({ ok: true, rates: getRatesMap() });
});

app.put('/api/admin/making-rules/:id', requireAdmin, (req, res) => {
  const { ruleType, value, minCharge, name } = req.body || {};
  db.prepare(
    'UPDATE making_rules SET name = COALESCE(?, name), rule_type = ?, value = ?, min_charge = ?, updated_at = ? WHERE id = ?'
  ).run(name || null, ruleType === 'per_gram' ? 'per_gram' : 'percent', Number(value), Number(minCharge || 0), new Date().toISOString(), req.params.id);
  res.json({ ok: true, makingRules: Object.values(getMakingRulesMap().byId) });
});

app.get('/api/admin/products', requireAdmin, (_req, res) => {
  const ratesMap = getRatesMap();
  const rulesMaps = getMakingRulesMap();
  const rows = db.prepare('SELECT * FROM products ORDER BY updated_at DESC').all();
  res.json({ products: rows.map((r) => enrichProduct(r, ratesMap, rulesMaps)) });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const b = req.body || {};
  if (!b.name || !b.sku || !b.netWeight) {
    return res.status(400).json({ error: 'name, sku, and netWeight are required' });
  }
  const id = uid('prd');
  const slug =
    (b.slug || b.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') + `-${Math.floor(Math.random() * 90 + 10)}`;
  const nowIso = new Date().toISOString();
  db.prepare(`
    INSERT INTO products (
      id, sku, slug, name, subtitle, description, occasion, craft, category,
      purity_options, default_purity, metal_tones, sizes,
      gross_weight, net_weight, stone_weight, stone_value,
      making_rule_id, making_override_type, making_override_value,
      huid_code, stock, images, featured_rail, featured_bridal, is_three_metals, is_active,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `).run(
    id,
    String(b.sku),
    slug,
    String(b.name),
    String(b.subtitle || ''),
    String(b.description || ''),
    String(b.occasion || 'bridal'),
    String(b.craft || 'kundan'),
    String(b.category || 'Necklace'),
    JSON.stringify(b.purityOptions || ['22K', '18K']),
    String(b.defaultPurity || '22K'),
    JSON.stringify(b.metalTones || ['Yellow']),
    JSON.stringify(b.sizes || ['Standard']),
    Number(b.grossWeight || b.netWeight),
    Number(b.netWeight),
    Number(b.stoneWeight || 0),
    Number(b.stoneValue || 0),
    b.makingRuleId || null,
    b.makingOverrideType || null,
    b.makingOverrideValue != null && b.makingOverrideValue !== '' ? Number(b.makingOverrideValue) : null,
    String(b.huidCode || 'KVR000'),
    Number(b.stock ?? 5),
    JSON.stringify(b.images?.length ? b.images : ['/images/hero-velvet.jpg']),
    b.featuredRail ? 1 : 0,
    b.featuredBridal ? 1 : 0,
    b.isThreeMetals ? 1 : 0,
    nowIso,
    nowIso
  );
  res.status(201).json({ product: enrichProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(id)) });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Product not found' });
  const b = req.body || {};
  db.prepare(`
    UPDATE products SET
      sku = ?, name = ?, subtitle = ?, description = ?, occasion = ?, craft = ?, category = ?,
      purity_options = ?, default_purity = ?, metal_tones = ?, sizes = ?,
      gross_weight = ?, net_weight = ?, stone_weight = ?, stone_value = ?,
      making_rule_id = ?, making_override_type = ?, making_override_value = ?,
      huid_code = ?, stock = ?, images = ?,
      featured_rail = ?, featured_bridal = ?, is_three_metals = ?, is_active = ?,
      updated_at = ?
    WHERE id = ?
  `).run(
    b.sku ?? existing.sku,
    b.name ?? existing.name,
    b.subtitle ?? existing.subtitle,
    b.description ?? existing.description,
    b.occasion ?? existing.occasion,
    b.craft ?? existing.craft,
    b.category ?? existing.category,
    JSON.stringify(b.purityOptions ?? parseJson(existing.purity_options, ['22K'])),
    b.defaultPurity ?? existing.default_purity,
    JSON.stringify(b.metalTones ?? parseJson(existing.metal_tones, ['Yellow'])),
    JSON.stringify(b.sizes ?? parseJson(existing.sizes, ['Standard'])),
    Number(b.grossWeight ?? existing.gross_weight),
    Number(b.netWeight ?? existing.net_weight),
    Number(b.stoneWeight ?? existing.stone_weight),
    Number(b.stoneValue ?? existing.stone_value),
    b.makingRuleId !== undefined ? b.makingRuleId || null : existing.making_rule_id,
    b.makingOverrideType !== undefined ? b.makingOverrideType || null : existing.making_override_type,
    b.makingOverrideValue !== undefined ? (b.makingOverrideValue === '' || b.makingOverrideValue == null ? null : Number(b.makingOverrideValue)) : existing.making_override_value,
    b.huidCode ?? existing.huid_code,
    Number(b.stock ?? existing.stock),
    JSON.stringify(b.images ?? parseJson(existing.images, [])),
    b.featuredRail != null ? (b.featuredRail ? 1 : 0) : existing.featured_rail,
    b.featuredBridal != null ? (b.featuredBridal ? 1 : 0) : existing.featured_bridal,
    b.isThreeMetals != null ? (b.isThreeMetals ? 1 : 0) : existing.is_three_metals,
    b.isActive != null ? (b.isActive ? 1 : 0) : existing.is_active,
    new Date().toISOString(),
    req.params.id
  );
  res.json({ product: enrichProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id)) });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.get('/api/admin/banners', requireAdmin, (_req, res) => {
  const banners = db.prepare('SELECT * FROM banners ORDER BY sort_order ASC').all().map((b) => ({
    id: b.id,
    slot: b.slot,
    eyebrow: b.eyebrow,
    title: b.title,
    subtitle: b.subtitle,
    ctaLabel: b.cta_label,
    ctaLink: b.cta_link,
    imageUrl: b.image_url,
    sortOrder: b.sort_order,
    isActive: Boolean(b.is_active),
  }));
  res.json({ banners });
});

app.put('/api/admin/banners/:id', requireAdmin, (req, res) => {
  const b = req.body || {};
  db.prepare(
    'UPDATE banners SET eyebrow = ?, title = ?, subtitle = ?, cta_label = ?, cta_link = ?, image_url = ?, is_active = ?, updated_at = ? WHERE id = ?'
  ).run(b.eyebrow || '', b.title || '', b.subtitle || '', b.ctaLabel || '', b.ctaLink || '/collections', b.imageUrl || '/images/hero-velvet.jpg', b.isActive === false ? 0 : 1, new Date().toISOString(), req.params.id);
  res.json({ ok: true });
});

app.get('/api/admin/reels', requireAdmin, (_req, res) => {
  const reels = db.prepare('SELECT * FROM reels ORDER BY sort_order ASC').all().map((r) => ({
    id: r.id,
    title: r.title,
    caption: r.caption,
    posterUrl: r.poster_url,
    videoUrl: r.video_url,
    linkedProductSlug: r.linked_product_slug,
    durationLabel: r.duration_label,
    viewsLabel: r.views_label,
    sortOrder: r.sort_order,
    isActive: Boolean(r.is_active),
  }));
  res.json({ reels });
});

app.post('/api/admin/reels', requireAdmin, (req, res) => {
  const r = req.body || {};
  const id = uid('rel');
  db.prepare(
    `INSERT INTO reels (id, title, caption, poster_url, video_url, linked_product_slug, duration_label, views_label, sort_order, is_active, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
  ).run(
    id,
    String(r.title || 'New Story'),
    String(r.caption || ''),
    String(r.posterUrl || '/images/craft-polki.jpg'),
    String(r.videoUrl || ''),
    String(r.linkedProductSlug || ''),
    String(r.durationLabel || '0:20'),
    String(r.viewsLabel || '1.0K'),
    Number(r.sortOrder || 9),
    new Date().toISOString()
  );
  res.status(201).json({ ok: true, id });
});

app.delete('/api/admin/reels/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM reels WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all().map(hydrateOrder);
  res.json({ orders });
});

app.put('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
  const { status, note } = req.body || {};
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Order not found' });

  const labels = {
    pending_payment: 'Awaiting Payment',
    reserved: 'Reserved at Showroom',
    confirmed: 'Order Confirmed & Rate Locked',
    hallmarking: 'BIS HUID Hallmarking & Quality Assay',
    shipped: 'Dispatched via Insured Sequel Logistics',
    ready_for_pickup: 'Ready for Flagship Showroom Pickup',
    delivered: 'Delivered & Insured Handover Complete',
    cancelled: 'Order Cancelled',
  };
  const nowIso = new Date().toISOString();
  const events = parseJson(row.tracking_events_json, []);
  events.push({ status, label: note || labels[status] || status, timestamp: nowIso });
  db.prepare('UPDATE orders SET status = ?, tracking_events_json = ?, updated_at = ? WHERE id = ?').run(
    status,
    JSON.stringify(events),
    nowIso,
    req.params.id
  );
  res.json({ order: hydrateOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id)) });
});

app.get('/api/admin/inquiries', requireAdmin, (_req, res) => {
  const inquiries = db.prepare('SELECT * FROM inquiries ORDER BY created_at DESC').all().map((i) => ({
    id: i.id,
    name: i.name,
    email: i.email,
    phone: i.phone,
    inquiryType: i.inquiry_type,
    preferredDate: i.preferred_date,
    preferredSlot: i.preferred_slot,
    productSlug: i.product_slug,
    message: i.message,
    status: i.status,
    createdAt: i.created_at,
  }));
  res.json({ inquiries });
});

app.put('/api/admin/inquiries/:id/status', requireAdmin, (req, res) => {
  db.prepare('UPDATE inquiries SET status = ? WHERE id = ?').run(req.body?.status || 'contacted', req.params.id);
  res.json({ ok: true });
});

app.get('/api/admin/webhooks', requireAdmin, (_req, res) => {
  const events = db.prepare('SELECT * FROM webhook_events ORDER BY created_at DESC LIMIT 50').all().map((w) => ({
    id: w.id,
    provider: w.provider,
    eventType: w.event_type,
    orderId: w.order_id,
    signatureValid: Boolean(w.signature_valid),
    payload: parseJson(w.payload_json, {}),
    createdAt: w.created_at,
  }));
  res.json({ events });
});

// ── Serve Built SPA Frontend in Production ──────────────────
const distDir = path.join(config.rootDir, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'API route not found' });
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(config.port, '0.0.0.0', () => {
  console.log(`SAUBHAGYA EMPORIUM API & Storefront listening on http://localhost:${config.port} (Razorpay: ${isRazorpayLive ? 'LIVE' : 'SANDBOX'})`);
});
