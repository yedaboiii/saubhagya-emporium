import { apiFetch } from './api';
import { formatINR } from './pricing';
import type { PriceBreakdown, Product, ShowroomSettings, WishlistSelection } from '../types';

export const DEFAULT_SHOWROOM_SETTINGS: ShowroomSettings = {
  showroomName: 'SAUBHAGYA EMPORIUM Handloom Sarees',
  whatsappNumber: '919820019540',
  phoneNumber: '+912248901954',
  email: 'concierge@saubhagyaemporium.in',
  businessHours: 'Mon – Sun · 11:00 AM – 8:00 PM IST',
  primaryAddress: 'Kala Ghoda, Fort, Mumbai 400001 | Johari Bazaar, Jaipur',
  welcomeNote: 'Namaste SAUBHAGYA EMPORIUM Saree Showroom, I would like to check availability for:',
};

export function cleanDigits(num: string): string {
  return String(num || '').replace(/[^\d]/g, '');
}

export function buildSingleProductWhatsAppUrl(
  settings: ShowroomSettings,
  product: Pick<Product, 'name' | 'sku' | 'slug' | 'huidCode'>,
  breakdown: Pick<PriceBreakdown, 'purity' | 'metalTone' | 'size' | 'netWeight' | 'total'>
): string {
  const number = cleanDigits(settings.whatsappNumber) || '919820019540';
  const msg = [
    settings.welcomeNote || DEFAULT_SHOWROOM_SETTINGS.welcomeNote,
    '',
    `• ${product.name}`,
    `  SKU: ${product.sku} | Silk Mark: ${product.huidCode}`,
    `  Fabric: ${breakdown.purity} · Colourway: ${breakdown.metalTone}`,
    `  Drape: ${breakdown.size} | Est. Value: ${formatINR(breakdown.total)}`,
    '',
    'Could you please confirm if this saree is available at the showroom?',
  ].join('\n');

  return `https://wa.me/${number}?text=${encodeURIComponent(msg)}`;
}

export function buildWishlistWhatsAppUrl(
  settings: ShowroomSettings,
  items: WishlistSelection[]
): string {
  const number = cleanDigits(settings.whatsappNumber) || '919820019540';
  const lines = [
    settings.welcomeNote || DEFAULT_SHOWROOM_SETTINGS.welcomeNote,
    '',
    ...items.map(
      (item, idx) =>
        `${idx + 1}. ${item.name} (${item.sku})\n   ${item.purity} · ${item.metalTone} · ${item.size} · Est. ${formatINR(item.breakdown.total)}`
    ),
    '',
    'Please let me know which of these shortlisted sarees are currently available to view at the showroom.',
  ];
  return `https://wa.me/${number}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildGeneralWhatsAppUrl(settings: ShowroomSettings, customText?: string): string {
  const number = cleanDigits(settings.whatsappNumber) || '919820019540';
  const text =
    customText ||
    `Namaste ${settings.showroomName}, I would like to inquire about saree availability and showroom viewing hours.`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function buildTelUrl(settings: ShowroomSettings): string {
  const phone = String(settings.phoneNumber || '+912248901954').replace(/[^\d+]/g, '');
  return `tel:${phone}`;
}

export function logAvailabilityClick(params: {
  inquiryType: 'whatsapp_check' | 'phone_call';
  productSlug?: string;
  message: string;
}) {
  apiFetch('/api/inquiries', {
    method: 'POST',
    body: JSON.stringify({
      name: params.inquiryType === 'whatsapp_check' ? 'WhatsApp Visitor' : 'Phone Call Visitor',
      phone: 'direct-tap',
      inquiryType: params.inquiryType,
      productSlug: params.productSlug || '',
      message: params.message.slice(0, 800),
    }),
  }).catch(() => {});
}

export function getAvailabilityLabel(stock: number): { label: string; tone: 'available' | 'limited' | 'order' } {
  if (stock > 3) return { label: 'In Showroom', tone: 'available' };
  if (stock > 0) return { label: `Limited (${stock} left)`, tone: 'limited' };
  return { label: 'Woven on Order', tone: 'order' };
}
