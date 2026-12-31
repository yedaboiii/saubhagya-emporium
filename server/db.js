import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });

export const db = new DatabaseSync(config.dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    phone TEXT UNIQUE,
    password_hash TEXT,
    role TEXT NOT NULL DEFAULT 'customer',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS otp_codes (
    id TEXT PRIMARY KEY,
    phone TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    verified INTEGER NOT NULL DEFAULT 0,
    attempts INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS addresses (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    label TEXT NOT NULL DEFAULT 'Home',
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    line1 TEXT NOT NULL,
    line2 TEXT DEFAULT '',
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    pincode TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS metal_rates (
    purity TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    rate_per_gram REAL NOT NULL,
    change_24h REAL NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS making_rules (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    craft_slug TEXT UNIQUE,
    rule_type TEXT NOT NULL CHECK(rule_type IN ('percent', 'per_gram')),
    value REAL NOT NULL,
    min_charge REAL NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    sku TEXT UNIQUE NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    subtitle TEXT DEFAULT '',
    description TEXT NOT NULL,
    occasion TEXT NOT NULL,
    craft TEXT NOT NULL,
    category TEXT NOT NULL,
    purity_options TEXT NOT NULL,
    default_purity TEXT NOT NULL,
    metal_tones TEXT NOT NULL,
    sizes TEXT NOT NULL,
    gross_weight REAL NOT NULL,
    net_weight REAL NOT NULL,
    stone_weight REAL NOT NULL DEFAULT 0,
    stone_value REAL NOT NULL DEFAULT 0,
    making_rule_id TEXT,
    making_override_type TEXT,
    making_override_value REAL,
    huid_code TEXT NOT NULL,
    stock INTEGER NOT NULL DEFAULT 5,
    images TEXT NOT NULL,
    featured_rail INTEGER NOT NULL DEFAULT 0,
    featured_bridal INTEGER NOT NULL DEFAULT 0,
    is_three_metals INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (making_rule_id) REFERENCES making_rules(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS wishlist (
    user_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, product_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS banners (
    id TEXT PRIMARY KEY,
    slot TEXT NOT NULL,
    eyebrow TEXT DEFAULT '',
    title TEXT NOT NULL,
    subtitle TEXT DEFAULT '',
    cta_label TEXT DEFAULT '',
    cta_link TEXT DEFAULT '/collections',
    image_url TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS lookbook_items (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    subtitle TEXT DEFAULT '',
    occasion TEXT DEFAULT 'bridal',
    image_url TEXT NOT NULL,
    tags_json TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS reels (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    caption TEXT DEFAULT '',
    poster_url TEXT NOT NULL,
    video_url TEXT DEFAULT '',
    linked_product_slug TEXT DEFAULT '',
    duration_label TEXT DEFAULT '0:18',
    views_label TEXT DEFAULT '12.4K',
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_number TEXT UNIQUE NOT NULL,
    user_id TEXT,
    customer_name TEXT NOT NULL,
    customer_email TEXT DEFAULT '',
    customer_phone TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_payment',
    payment_method TEXT NOT NULL,
    payment_status TEXT NOT NULL DEFAULT 'pending',
    fulfillment_type TEXT NOT NULL DEFAULT 'delivery',
    store_location TEXT DEFAULT '',
    items_json TEXT NOT NULL,
    address_json TEXT,
    metal_total REAL NOT NULL DEFAULT 0,
    stone_total REAL NOT NULL DEFAULT 0,
    making_total REAL NOT NULL DEFAULT 0,
    subtotal REAL NOT NULL DEFAULT 0,
    gst_total REAL NOT NULL DEFAULT 0,
    grand_total REAL NOT NULL DEFAULT 0,
    razorpay_order_id TEXT,
    razorpay_payment_id TEXT,
    razorpay_signature TEXT,
    receipt_note TEXT DEFAULT '',
    tracking_events_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS webhook_events (
    id TEXT PRIMARY KEY,
    provider TEXT NOT NULL,
    event_type TEXT NOT NULL,
    order_id TEXT,
    signature_valid INTEGER NOT NULL DEFAULT 0,
    payload_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS inquiries (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    name TEXT NOT NULL,
    email TEXT DEFAULT '',
    phone TEXT NOT NULL,
    inquiry_type TEXT NOT NULL DEFAULT 'video_call',
    preferred_date TEXT DEFAULT '',
    preferred_slot TEXT DEFAULT '',
    product_slug TEXT DEFAULT '',
    message TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS gold_schemes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    plan_name TEXT NOT NULL,
    monthly_amount REAL NOT NULL,
    months_total INTEGER NOT NULL DEFAULT 11,
    months_paid INTEGER NOT NULL DEFAULT 0,
    total_deposited REAL NOT NULL DEFAULT 0,
    bonus_amount REAL NOT NULL DEFAULT 0,
    maturity_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    installments_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS showroom_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    showroom_name TEXT NOT NULL,
    whatsapp_number TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    email TEXT NOT NULL,
    business_hours TEXT NOT NULL,
    primary_address TEXT NOT NULL,
    welcome_note TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

export function parseJson(str, fallback = null) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch {
    return fallback;
  }
}

export function hydrateProduct(row) {
  if (!row) return null;
  return {
    id: row.id,
    sku: row.sku,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle,
    description: row.description,
    occasion: row.occasion,
    craft: row.craft,
    category: row.category,
    purityOptions: parseJson(row.purity_options, [row.default_purity]),
    defaultPurity: row.default_purity,
    metalTones: parseJson(row.metal_tones, ['Yellow']),
    sizes: parseJson(row.sizes, ['Standard']),
    grossWeight: Number(row.gross_weight),
    netWeight: Number(row.net_weight),
    stoneWeight: Number(row.stone_weight),
    stoneValue: Number(row.stone_value),
    makingRuleId: row.making_rule_id,
    makingOverrideType: row.making_override_type,
    makingOverrideValue: row.making_override_value != null ? Number(row.making_override_value) : null,
    huidCode: row.huid_code,
    stock: Number(row.stock),
    images: parseJson(row.images, []),
    featuredRail: Boolean(row.featured_rail),
    featuredBridal: Boolean(row.featured_bridal),
    isThreeMetals: Boolean(row.is_three_metals),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
