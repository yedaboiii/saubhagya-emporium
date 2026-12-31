import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Camera, Heart, MessageCircle, Phone, ShieldCheck, Video } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import { capturePhotoOrReceipt, isNativeApp } from '../lib/capacitor';
import {
  buildSingleProductWhatsAppUrl,
  buildTelUrl,
  getAvailabilityLabel,
  logAvailabilityClick,
} from '../lib/contact';
import { calculateClientBreakdown, formatINR } from '../lib/pricing';
import type { Product } from '../types';

export function ProductDetailPage() {
  const { slug } = useParams();
  const {
    rates,
    makingRules,
    showroomSettings,
    wishlistIds,
    toggleWishlist,
    openAppointment,
    toast,
  } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [purity, setPurity] = useState('Pure Mulberry');
  const [metalTone, setMetalTone] = useState('Crimson');
  const [size, setSize] = useState('5.5m + Unstitched Blouse');
  const [tryOnPreview, setTryOnPreview] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setTryOnPreview(null);
    apiFetch<{ product: Product; related: Product[] }>(`/api/products/${slug}`)
      .then((res) => {
        setProduct(res.product);
        setRelated(res.related);
        setPurity(res.product.defaultPurity);
        setMetalTone(res.product.metalTones[0] || 'Crimson');
        setSize(res.product.sizes[0] || '5.5m + Unstitched Blouse');
        setActiveImg(0);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const breakdown = useMemo(() => {
    if (!product) return null;
    if (!Object.keys(rates).length) return product.priceBreakdown;
    return calculateClientBreakdown(product, purity, metalTone, size, rates, makingRules);
  }, [product, purity, metalTone, size, rates, makingRules]);

  const handleTryOn = async () => {
    if (isNativeApp) {
      const dataUrl = await capturePhotoOrReceipt();
      if (dataUrl) {
        setTryOnPreview(dataUrl);
        toast('Photo captured for colourway preview');
        return;
      }
    }
    toast('Use Upload Photo on web or native Camera inside the Android APK to preview drape tones.');
  };

  if (loading) {
    return (
      <div className="container section-pad">
        <div className="pdp-grid">
          <div className="skeleton" style={{ aspectRatio: '4 / 4.5' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="skeleton" style={{ height: 14, width: '35%' }} />
            <div className="skeleton" style={{ height: 48, width: '80%' }} />
            <div className="skeleton" style={{ height: 180 }} />
          </div>
        </div>
      </div>
    );
  }

  if (!product || !breakdown) {
    return (
      <div className="container section-pad" style={{ textAlign: 'center' }}>
        <h2 className="display-title" style={{ fontSize: 38 }}>Saree Not Found</h2>
        <Link to="/collections" className="btn btn-maroon" style={{ marginTop: 16 }}>Return to Showroom</Link>
      </div>
    );
  }

  const saved = wishlistIds.includes(product.id);
  const avail = getAvailabilityLabel(product.stock);
  const waUrl = buildSingleProductWhatsAppUrl(showroomSettings, product, breakdown);
  const telUrl = buildTelUrl(showroomSettings);

  return (
    <div className="container section-pad" style={{ paddingTop: 32 }}>
      <Link to="/collections" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--ink-muted)', marginBottom: 22 }}>
        <ArrowLeft size={14} /> Back to Showroom
      </Link>

      <div className="pdp-grid">
        <div>
          <div style={{ position: 'relative', aspectRatio: '4 / 4.5', borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--ivory-warm)' }}>
            <img
              src={tryOnPreview || product.images[activeImg] || product.images[0]}
              alt={product.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            {tryOnPreview && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'rgba(59,10,20,0.12)',
                }}
              >
                <img
                  src={product.images[0]}
                  alt="Drape overlay preview"
                  style={{ width: '56%', opacity: 0.72, borderRadius: 8, mixBlendMode: 'multiply' }}
                />
              </div>
            )}
            <span className="huid-chip">
              <ShieldCheck size={13} /> Silk Mark · {product.huidCode}
            </span>
            <span className={`avail-badge-overlay ${avail.tone}`}>{avail.label}</span>
          </div>

          {product.images.length > 1 && (
            <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
              {product.images.map((img, i) => (
                <button
                  key={img}
                  onClick={() => {
                    setTryOnPreview(null);
                    setActiveImg(i);
                  }}
                  style={{
                    width: 78,
                    height: 88,
                    padding: 0,
                    border: i === activeImg ? '2px solid var(--maroon)' : '1px solid var(--border)',
                    borderRadius: 4,
                    overflow: 'hidden',
                    cursor: 'pointer',
                  }}
                >
                  <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </button>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
            <button className="btn btn-outline btn-sm" onClick={handleTryOn}>
              <Camera size={14} /> Preview on Camera
            </button>
            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
              Upload Selfie Preview
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = () => setTryOnPreview(String(reader.result));
                    reader.readAsDataURL(file);
                  }
                }}
              />
            </label>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <span className="eyebrow">SKU {product.sku} · {product.craft.replace('-', ' ')}</span>
            <h1 className="display-title" style={{ fontSize: 'clamp(32px, 4vw, 48px)' }}>{product.name}</h1>
            <p style={{ fontSize: 14, color: 'var(--gold-dark)', margin: '6px 0 0', fontWeight: 500 }}>{product.subtitle}</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
            <span className="tabular" style={{ fontSize: 32, fontWeight: 600, color: 'var(--maroon)' }}>
              {formatINR(breakdown.total)}
            </span>
            <span className={`avail-pill ${avail.tone}`}>{avail.label}</span>
            <span style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>Showroom estimate incl. 5% GST</span>
          </div>

          <p style={{ fontSize: 14.5, lineHeight: 1.72, color: 'var(--ink-muted)', margin: 0 }}>{product.description}</p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: 16 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 8, color: 'var(--maroon)' }}>
                Silk Grade
              </div>
              <div className="swatch-row">
                {product.purityOptions.map((opt) => (
                  <button
                    key={opt}
                    className={`purity-pill ${purity === opt ? 'active' : ''}`}
                    style={{ padding: '7px 12px', fontSize: 11.5 }}
                    onClick={() => setPurity(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 8, color: 'var(--maroon)' }}>
                Colourway ({metalTone})
              </div>
              <div className="swatch-row">
                {product.metalTones.map((tone) => (
                  <button
                    key={tone}
                    className={`tone-dot tone-${tone} ${metalTone === tone ? 'active' : ''}`}
                    style={{ width: 26, height: 26 }}
                    onClick={() => setMetalTone(tone)}
                    aria-label={tone}
                  />
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 8, color: 'var(--maroon)' }}>
                Length &amp; Blouse
              </div>
              <select className="select" value={size} onChange={(e) => setSize(e.target.value)} style={{ padding: '8px 10px' }}>
                {product.sizes.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="price-breakdown-box tabular" style={{ padding: 18 }}>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--maroon)', marginBottom: 6 }}>
              Transparent Handloom Estimate
            </div>
            <div className="pb-row">
              <span>Drape Length / Approx. Fabric Weight</span>
              <span>{breakdown.netWeight}m / ~{breakdown.grossWeight}g</span>
            </div>
            <div className="pb-row">
              <span>{breakdown.purity} ({breakdown.netWeight}m × {formatINR(breakdown.ratePerGram)}/m)</span>
              <span>{formatINR(breakdown.metalValue)}</span>
            </div>
            {breakdown.stoneValue > 0 && (
              <div className="pb-row">
                <span>Pure Zari, Brocade &amp; Handwork</span>
                <span>{formatINR(breakdown.stoneValue)}</span>
              </div>
            )}
            <div className="pb-row">
              <span>
                {breakdown.makingRule.name} ({breakdown.makingRule.ruleType === 'percent' ? `${breakdown.makingRule.value}%` : `${formatINR(breakdown.makingRule.value)}/m`})
              </span>
              <span>{formatINR(breakdown.makingCharges)}</span>
            </div>
            <div className="pb-row">
              <span>GST (5% Indian Handloom Textile)</span>
              <span>{formatINR(breakdown.gst)}</span>
            </div>
            <div className="pb-row total">
              <span>Estimated Showroom Price</span>
              <span>{formatINR(breakdown.total)}</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
              style={{ flex: 1, minWidth: 210 }}
              onClick={() =>
                logAvailabilityClick({
                  inquiryType: 'whatsapp_check',
                  productSlug: product.slug,
                  message: `PDP saree check: ${product.name} (${product.sku}, ${purity} ${metalTone} ${size})`,
                })
              }
            >
              <MessageCircle size={16} /> Check Availability on WhatsApp
            </a>
            <a
              href={telUrl}
              className="btn btn-gold"
              onClick={() =>
                logAvailabilityClick({
                  inquiryType: 'phone_call',
                  productSlug: product.slug,
                  message: `PDP Call Showroom: ${product.name} (${product.sku})`,
                })
              }
            >
              <Phone size={15} /> Call Showroom
            </a>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              className="btn btn-outline"
              style={{ flex: 1 }}
              onClick={() => toggleWishlist(product, { purity, metalTone, size, openDrawer: true })}
            >
              <Heart size={15} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved in Wishlist' : 'Save to Wishlist'}
            </button>
            <button
              className="btn btn-maroon"
              style={{ flex: 1 }}
              onClick={() => openAppointment({ inquiryType: 'video_call', productSlug: product.slug })}
            >
              <Video size={15} /> View on Video Call
            </button>
          </div>

          <p style={{ fontSize: 12, color: 'var(--ink-muted)', margin: 0, lineHeight: 1.55, background: 'var(--ivory-warm)', padding: '12px 14px', borderRadius: 4, border: '1px solid var(--border)' }}>
            <strong>Showroom Viewing Only:</strong> We do not process online orders here. Contact us on WhatsApp ({showroomSettings.whatsappNumber}) or call <strong>{showroomSettings.phoneNumber}</strong> ({showroomSettings.businessHours}) to confirm live availability.
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <section style={{ marginTop: 72 }}>
          <h2 className="display-title" style={{ fontSize: 36, marginBottom: 22 }}>Similar Weaves</h2>
          <div className="catalog-grid">
            {related.map((r) => <ProductCard key={r.id} product={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
