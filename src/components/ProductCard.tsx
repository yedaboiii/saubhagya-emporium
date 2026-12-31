import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Heart, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import {
  buildSingleProductWhatsAppUrl,
  buildTelUrl,
  getAvailabilityLabel,
  logAvailabilityClick,
} from '../lib/contact';
import { calculateClientBreakdown, formatINR } from '../lib/pricing';
import type { Product } from '../types';

export function ProductCard({ product }: { product: Product }) {
  const { rates, makingRules, showroomSettings, wishlistIds, toggleWishlist } = useStore();
  const [purity, setPurity] = useState(product.defaultPurity);
  const [metalTone, setMetalTone] = useState(product.metalTones[0] || 'Crimson');
  const [size, setSize] = useState(product.sizes[0] || '5.5m + Unstitched Blouse');
  const [showBreakdown, setShowBreakdown] = useState(false);

  const breakdown = useMemo(() => {
    if (!Object.keys(rates).length) return product.priceBreakdown;
    return calculateClientBreakdown(product, purity, metalTone, size, rates, makingRules);
  }, [product, purity, metalTone, size, rates, makingRules]);

  const saved = wishlistIds.includes(product.id);
  const avail = getAvailabilityLabel(product.stock);
  const waUrl = buildSingleProductWhatsAppUrl(showroomSettings, product, breakdown);
  const telUrl = buildTelUrl(showroomSettings);

  return (
    <article className="product-card">
      <div className="product-media">
        <Link to={`/product/${product.slug}`} aria-label={product.name}>
          <img src={product.images[0]} alt={product.name} loading="lazy" />
        </Link>
        <span className="huid-chip" title="Silk Mark Certified Handloom">
          <ShieldCheck size={12} /> Silk Mark · {product.huidCode}
        </span>
        <button
          className={`wish-btn ${saved ? 'active' : ''}`}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          onClick={() => toggleWishlist(product, { purity, metalTone, size })}
        >
          <Heart size={15} fill={saved ? 'currentColor' : 'none'} />
        </button>
        <span className={`avail-badge-overlay ${avail.tone}`}>{avail.label}</span>
      </div>

      <div className="product-body">
        <span className="product-cat">
          {product.craft.replace('-', ' ')} · {product.category}
        </span>
        <Link to={`/product/${product.slug}`}>
          <h3 className="product-title">{product.name}</h3>
        </Link>
        <div className="product-meta tabular">
          Length: <strong>{breakdown.netWeight}m</strong> · Fabric Wt: ~{breakdown.grossWeight}g
        </div>

        {/* Fabric Grade Swatches */}
        {product.purityOptions.length > 0 && (
          <div className="swatch-row" role="group" aria-label="Silk Grade">
            {product.purityOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                className={`purity-pill ${purity === opt ? 'active' : ''}`}
                onClick={() => setPurity(opt)}
              >
                {opt}
              </button>
            ))}
          </div>
        )}

        {/* Colourway + Length/Blouse */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div className="swatch-row" role="group" aria-label="Colourway">
            {product.metalTones.map((tone) => (
              <button
                key={tone}
                type="button"
                title={`${tone} colourway`}
                aria-label={`${tone} colourway`}
                className={`tone-dot tone-${tone} ${metalTone === tone ? 'active' : ''}`}
                onClick={() => setMetalTone(tone)}
              />
            ))}
            <span style={{ fontSize: 11, color: 'var(--ink-subtle)', marginLeft: 4 }}>{metalTone}</span>
          </div>

          {product.sizes.length > 1 && (
            <select
              aria-label="Select drape length"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              style={{
                padding: '3px 6px',
                fontSize: 10.5,
                maxWidth: 126,
                border: '1px solid var(--border)',
                borderRadius: 2,
                background: '#fff',
                color: 'var(--ink)',
              }}
            >
              {product.sizes.map((s) => (
                <option key={s} value={s}>
                  {s.replace(' + Unstitched Blouse', '').replace(' + Brocade Blouse', ' (Brocade)')}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="price-row">
          <div>
            <div className="price-main tabular">{formatINR(breakdown.total)}</div>
            <span style={{ fontSize: 10, color: 'var(--ink-subtle)' }}>Est. Value · Incl. 5% GST</span>
          </div>
          <button
            type="button"
            className="breakdown-toggle"
            onClick={() => setShowBreakdown((v) => !v)}
          >
            Weave Breakup {showBreakdown ? <ChevronUp size={11} style={{ verticalAlign: 'middle' }} /> : <ChevronDown size={11} style={{ verticalAlign: 'middle' }} />}
          </button>
        </div>

        {showBreakdown && (
          <div className="price-breakdown-box tabular">
            <div className="pb-row">
              <span>{breakdown.purity} ({breakdown.netWeight}m × {formatINR(breakdown.ratePerGram)}/m)</span>
              <span>{formatINR(breakdown.metalValue)}</span>
            </div>
            {breakdown.stoneValue > 0 && (
              <div className="pb-row">
                <span>Pure Zari &amp; Handwork</span>
                <span>{formatINR(breakdown.stoneValue)}</span>
              </div>
            )}
            <div className="pb-row">
              <span>
                Loom Finishing ({breakdown.makingRule.ruleType === 'percent' ? `${breakdown.makingRule.value}%` : `${formatINR(breakdown.makingRule.value)}/m`})
              </span>
              <span>{formatINR(breakdown.makingCharges)}</span>
            </div>
            <div className="pb-row">
              <span>GST (5% Handloom)</span>
              <span>{formatINR(breakdown.gst)}</span>
            </div>
            <div className="pb-row total">
              <span>Showroom Estimate</span>
              <span>{formatINR(breakdown.total)}</span>
            </div>
          </div>
        )}

        <div className="card-action-grid">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-sm"
            style={{ flex: 1, padding: '9px 10px' }}
            onClick={() =>
              logAvailabilityClick({
                inquiryType: 'whatsapp_check',
                productSlug: product.slug,
                message: `Checked saree availability: ${product.name} (${product.sku}, ${purity} ${metalTone} ${size})`,
              })
            }
          >
            <MessageCircle size={13} /> Ask Availability
          </a>
          <a
            href={telUrl}
            className="btn btn-outline btn-sm"
            aria-label={`Call showroom about ${product.name}`}
            title="Call Showroom"
            style={{ padding: '9px 11px' }}
            onClick={() =>
              logAvailabilityClick({
                inquiryType: 'phone_call',
                productSlug: product.slug,
                message: `Called showroom about ${product.name} (${product.sku})`,
              })
            }
          >
            <Phone size={13} />
          </a>
        </div>
      </div>
    </article>
  );
}
