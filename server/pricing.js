import { db, hydrateProduct } from './db.js';

// 5% GST on Indian handloom & silk sarees
export const GST_RATE = 0.05;

// Relative fabric grade multiplier when a patron switches silk/weave variant on a saree card
const FABRIC_GRADE_MULT = {
  'Pure Mulberry': 1.0,
  'Katan Silk': 1.08,
  'Handloom Tissue': 1.18,
  'Pure Organza': 0.92,
  'Silk Cotton': 0.72,
  'Soft Linen': 0.65,
};

// Optional extra zari / finishing charge per colourway finish
const TONE_EXTRA_FINISHING = {
  Crimson: 0,
  Gold: 1200,
  Emerald: 400,
  Ivory: 0,
  Peacock: 600,
  Rose: 400,
};

// Drape length multiplier (5.5m standard, 6.2m w/ brocade blouse, 9-Yard Nauvari)
function getLengthMultiplier(sizeLabel = '') {
  const s = String(sizeLabel).toLowerCase();
  if (s.includes('9-yard') || s.includes('nauvari') || s.includes('9 yd')) return 1.42;
  if (s.includes('6.2m') || s.includes('brocade blouse')) return 1.12;
  if (s.includes('6.3m') || s.includes('contrast blouse')) return 1.1;
  return 1.0;
}

export function getRatesMap() {
  const rows = db.prepare('SELECT * FROM metal_rates').all();
  const map = {};
  for (const r of rows) {
    map[r.purity] = {
      purity: r.purity,
      label: r.label,
      ratePerGram: Number(r.rate_per_gram),
      change24h: Number(r.change_24h),
      updatedAt: r.updated_at,
    };
  }
  return map;
}

export function getMakingRulesMap() {
  const rows = db.prepare('SELECT * FROM making_rules').all();
  const byId = {};
  const byCraft = {};
  for (const r of rows) {
    const obj = {
      id: r.id,
      name: r.name,
      craftSlug: r.craft_slug,
      ruleType: r.rule_type,
      value: Number(r.value),
      minCharge: Number(r.min_charge),
      updatedAt: r.updated_at,
    };
    byId[obj.id] = obj;
    if (obj.craftSlug) byCraft[obj.craftSlug] = obj;
  }
  return { byId, byCraft };
}

/**
 * Reuses existing DB column names cleanly:
 * - purity -> fabric grade ('Pure Mulberry', 'Katan Silk', etc.)
 * - metalTone -> drape colourway ('Crimson', 'Gold', 'Emerald', 'Ivory', 'Peacock', 'Rose')
 * - size -> drape length ('5.5m + Unstitched Blouse', '6.2m + Brocade Blouse', '9-Yard Nauvari')
 * - netWeight -> silk drape length in metres (e.g. 5.5, 6.2, 9.0)
 * - grossWeight -> fabric weight in grams (e.g. 680g)
 * - stoneValue -> pure zari / hand-work / meenakari value (INR)
 * - makingCharges -> artisan weaving / fall-pico / tassel finishing charge
 */
export function computePriceBreakdown({
  product,
  purity,
  metalTone = 'Crimson',
  size,
  ratesMap,
  rulesMaps,
}) {
  const p = product.purityOptions ? product : hydrateProduct(product);
  const selectedPurity = purity && p.purityOptions.includes(purity) ? purity : p.defaultPurity;
  const selectedTone = metalTone || p.metalTones[0] || 'Crimson';
  const selectedSize = size || p.sizes[0] || '5.5m + Unstitched Blouse';

  const rates = ratesMap || getRatesMap();
  const { byId, byCraft } = rulesMaps || getMakingRulesMap();

  const rateObj = rates[selectedPurity] || rates['Pure Mulberry'] || Object.values(rates)[0] || { ratePerGram: 2800 };
  const baseMult = FABRIC_GRADE_MULT[p.defaultPurity] || 1;
  const targetMult = FABRIC_GRADE_MULT[selectedPurity] || 1;
  const lengthMult = getLengthMultiplier(selectedSize);

  const metres = Number((p.netWeight * lengthMult).toFixed(2));
  const fabricWeightGrams = Math.round(p.grossWeight * lengthMult);
  const metalValue = Math.round(metres * rateObj.ratePerGram * (targetMult / baseMult));

  let rule = { name: 'Handloom Finishing & Fall-Pico', ruleType: 'percent', value: 12, minCharge: 950 };
  if (p.makingOverrideType && p.makingOverrideValue != null) {
    rule = {
      name: 'Atelier Custom Weaving Rule',
      ruleType: p.makingOverrideType,
      value: Number(p.makingOverrideValue),
      minCharge: 0,
    };
  } else if (p.makingRuleId && byId[p.makingRuleId]) {
    rule = byId[p.makingRuleId];
  } else if (byCraft[p.craft]) {
    rule = byCraft[p.craft];
  }

  let makingCharges =
    rule.ruleType === 'percent'
      ? Math.round(metalValue * (rule.value / 100))
      : Math.round(metres * rule.value);

  makingCharges = Math.max(makingCharges, Math.round(rule.minCharge || 0));
  if (TONE_EXTRA_FINISHING[selectedTone]) {
    makingCharges += TONE_EXTRA_FINISHING[selectedTone];
  }

  const stoneValue = Math.round((p.stoneValue || 0) * lengthMult);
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
    stoneWeight: p.stoneWeight,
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
