export interface MetalRate {
  purity: string;
  label: string;
  ratePerGram: number;
  change24h: number;
  updatedAt: string;
}

export interface MakingRule {
  id: string;
  name: string;
  craftSlug: string;
  ruleType: 'percent' | 'per_gram';
  value: number;
  minCharge: number;
  updatedAt?: string;
}

export interface PriceBreakdown {
  purity: string;
  metalTone: string;
  size: string;
  ratePerGram: number;
  grossWeight: number;
  netWeight: number;
  stoneWeight: number;
  metalValue: number;
  stoneValue: number;
  makingRule: {
    name: string;
    ruleType: 'percent' | 'per_gram';
    value: number;
  };
  makingCharges: number;
  subTotal: number;
  gstRate: number;
  gst: number;
  total: number;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  occasion: string;
  craft: string;
  category: string;
  purityOptions: string[];
  defaultPurity: string;
  metalTones: string[];
  sizes: string[];
  grossWeight: number;
  netWeight: number;
  stoneWeight: number;
  stoneValue: number;
  makingRuleId: string | null;
  makingOverrideType: string | null;
  makingOverrideValue: number | null;
  huidCode: string;
  stock: number;
  images: string[];
  featuredRail: boolean;
  featuredBridal: boolean;
  isThreeMetals: boolean;
  isActive: boolean;
  priceBreakdown: PriceBreakdown;
}

export interface Banner {
  id: string;
  slot: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaLink: string;
  imageUrl: string;
  sortOrder: number;
  isActive?: boolean;
}

export interface LookbookTag {
  x: number;
  y: number;
  productSlug: string;
  label: string;
}

export interface LookbookItem {
  id: string;
  title: string;
  subtitle: string;
  occasion: string;
  imageUrl: string;
  tags: LookbookTag[];
}

export interface ReelItem {
  id: string;
  title: string;
  caption: string;
  posterUrl: string;
  videoUrl: string;
  linkedProductSlug: string;
  durationLabel: string;
  viewsLabel: string;
  isActive?: boolean;
}

export interface WishlistSelection {
  key: string;
  productId: string;
  slug: string;
  sku: string;
  name: string;
  image: string;
  purity: string;
  metalTone: string;
  size: string;
  huidCode: string;
  stock: number;
  breakdown: PriceBreakdown;
}

export interface ShowroomSettings {
  showroomName: string;
  whatsappNumber: string;
  phoneNumber: string;
  email: string;
  businessHours: string;
  primaryAddress: string;
  welcomeNote: string;
  updatedAt?: string;
}

export interface User {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: 'customer' | 'admin';
  created_at?: string;
}

export interface StorefrontPayload {
  rates: Record<string, MetalRate>;
  makingRules: MakingRule[];
  banners: Banner[];
  featuredProducts: Product[];
  bridalProducts: Product[];
  threeMetalProducts: Product[];
  allProducts: Product[];
  lookbook: LookbookItem[];
  reels: ReelItem[];
  showroomSettings: ShowroomSettings;
}
