import type { MakingRule, MetalRate, PriceBreakdown, Product } from '../types';

// 5% Indian GST for handloom & silk sarees
export const GST_RATE = 0.05;

const FABRIC_GRADE_MULT: Record<string, number> = {
  'Pure Mulberry': 1.0,
  'Katan Silk': 1.08,
  'Handloom Tissue': 1.18,
  'Pure Organza': 0.92,
  'Silk Cotton': 0.72,
  'Soft Linen': 0.65,
};

const TONE_EXTRA_FINISHING: Record<string, number> = {
  Crimson: 0,
  Gold: 1200,
  Emerald: 400,
  Ivory: 0,
  Peacock: 600,
  Rose: 400,
};

function getLengthMultiplier(sizeLabel = ''): number {
  const s = String(sizeLabel).toLowerCase();
  if (s.includes('9-yard') || s.includes('nauvari') || s.includes('9 yd')) return 1.42;
  if (s.includes('6.2m') || s.includes('brocade blouse')) return 1.12;
  if (s.includes('6.3m') || s.includes('contrast blouse')) return 1.1;
  return 1.0;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount || 0));
}

export function calculateClientBreakdown(
  product: Product,
  purity: string,
  metalTone: string,
  size: string,
  rates: Record<string, MetalRate>,
  makingRules: MakingRule[]
): PriceBreakdown {
  const selectedPurity = product.purityOptions.includes(purity) ? purity : product.defaultPurity;
  const selectedTone = metalTone || product.metalTones[0] || 'Crimson';
  const selectedSize = size || product.sizes[0] || '5.5m + Unstitched Blouse';

  const rateObj =
    rates[selectedPurity] || rates['Pure Mulberry'] || Object.values(rates)[0] || { ratePerGram: 3250 };
  const baseMult = FABRIC_GRADE_MULT[product.defaultPurity] || 1;
  const targetMult = FABRIC_GRADE_MULT[selectedPurity] || 1;
  const lengthMult = getLengthMultiplier(selectedSize);

  const metres = Number((product.netWeight * lengthMult).toFixed(2));
  const fabricWeightGrams = Math.round(product.grossWeight * lengthMult);
  const metalValue = Math.round(metres * rateObj.ratePerGram * (targetMult / baseMult));

  let rule = {
    name: 'Handloom Finishing & Fall-Pico',
    ruleType: 'percent' as 'percent' | 'per_gram',
    value: 12,
    minCharge: 950,
  };
  if (product.makingOverrideType && product.makingOverrideValue != null) {
    rule = {
      name: 'Atelier Custom Weaving Rule',
      ruleType: product.makingOverrideType === 'per_gram' ? 'per_gram' : 'percent',
      value: Number(product.makingOverrideValue),
      minCharge: 0,
    };
  } else {
    const matched =
      makingRules.find((r) => r.id === product.makingRuleId) ||
      makingRules.find((r) => r.craftSlug === product.craft);
    if (matched) rule = matched;
  }

  let makingCharges =
    rule.ruleType === 'percent'
      ? Math.round(metalValue * (rule.value / 100))
      : Math.round(metres * rule.value);

  makingCharges = Math.max(makingCharges, Math.round(rule.minCharge || 0));
  if (TONE_EXTRA_FINISHING[selectedTone]) {
    makingCharges += TONE_EXTRA_FINISHING[selectedTone];
  }

  const stoneValue = Math.round((product.stoneValue || 0) * lengthMult);
  const subTotal = metalValue + stoneValue + makingCharges;
  const gst = Math.round(subTotal * GST_RATE);
  const total = subTotal + gst;

  return {
    purity: selectedPurity,
    metalTone: selectedTone,
    size: selectedSize,
    ratePerGram: rateObj.ratePerGram,
    grossWeight: fabricWeightGrams,
    netWeight: metres,
    stoneWeight: product.stoneWeight,
    metalValue,
    stoneValue,
    makingRule: {
      name: rule.name,
      ruleType: rule.ruleType,
      value: rule.value,
    },
    makingCharges,
    subTotal,
    gstRate: GST_RATE,
    gst,
    total,
  };
}
