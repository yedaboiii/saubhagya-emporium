import { useMemo, useState } from 'react';
import { Heart, MessageCircle, Plus, Video, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { buildGeneralWhatsAppUrl, buildSingleProductWhatsAppUrl, logAvailabilityClick } from '../lib/contact';
import { formatINR } from '../lib/pricing';

export function LookbookPage() {
  const { storefront, saveToWishlist, showroomSettings } = useStore();
  const [openKey, setOpenKey] = useState<string | null>(null);

  const bySlug = useMemo(() => {
    const m: Record<string, any> = {};
    storefront?.allProducts.forEach((p) => { m[p.slug] = p; });
    return m;
  }, [storefront]);

  return (
    <div className="container section-pad" style={{ paddingTop: 44 }}>
      <div className="section-header">
        <span className="eyebrow centered">Interactive Editorial</span>
        <h1 className="display-title" style={{ fontSize: 'clamp(36px, 5vw, 56px)' }}>Draped in <em>Light</em></h1>
        <p>Tap any glowing antique-gold hotspot to inspect the weave, shortlist to your wishlist, or ask showroom availability on WhatsApp.</p>
      </div>
      <div className="lookbook-grid">
        {(storefront?.lookbook || []).map((lb) => (
          <div key={lb.id} className="lookbook-card">
            <img src={lb.imageUrl} alt={lb.title} />
            {lb.tags.map((tag, i) => {
              const key = `${lb.id}-${i}`;
              const isOpen = openKey === key;
              const target = bySlug[tag.productSlug];
              return (
                <div key={key}>
                  <button
                    className={`hotspot-pin ${isOpen ? 'active' : ''}`}
                    style={{ left: `${tag.x}%`, top: `${tag.y}%` }}
                    onClick={() => setOpenKey(isOpen ? null : key)}
                  >
                    {isOpen ? <X size={13} /> : <Plus size={13} />}
                  </button>
                  {isOpen && target && (
                    <div className="pin-popover">
                      <img src={target.images[0]} alt={target.name} />
                      <div style={{ flex: 1 }}>
                        <Link to={`/product/${target.slug}`} style={{ fontFamily: 'var(--font-display)', fontSize: 17, color: 'var(--maroon)' }}>
                          {target.name}
                        </Link>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, gap: 6 }}>
                          <strong className="tabular" style={{ fontSize: 13 }}>{formatINR(target.priceBreakdown.total)}</strong>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button className="btn btn-outline btn-sm" style={{ padding: '4px 7px', fontSize: 10 }} onClick={() => saveToWishlist(target)}>
                              <Heart size={11} />
                            </button>
                            <a
                              href={buildSingleProductWhatsAppUrl(showroomSettings, target, target.priceBreakdown)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-whatsapp btn-sm"
                              style={{ padding: '4px 8px', fontSize: 10 }}
                            >
                              Ask
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <div className="lookbook-caption">
              <h3>{lb.title}</h3>
              <p>{lb.subtitle}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BridalPage() {
  const { storefront, openAppointment, showroomSettings } = useStore();
  const bridal = storefront?.bridalProducts || [];

  return (
    <div>
      <section className="showroom-hero">
        <div className="showroom-media">
          <img src="/images/occasion-bridal.jpg" alt="Saubhagya Emporium Bridal Silk Saree Edit" />
        </div>
        <div className="showroom-panel">
          <span className="eyebrow light">The Bridal Trousseau</span>
          <h2>Six Yards for the Seven Vows</h2>
          <p>Shortlist your muhurtham Kanjivarams, Varanasi Katan brocades, and Yeola Paithanis, then contact our Mumbai &amp; Jaipur curators on WhatsApp or call for a private draping suite.</p>
          <div className="hero-cta-row">
            <a
              href={buildGeneralWhatsAppUrl(showroomSettings, 'Namaste, I would like to inquire about bridal saree availability and a private draping appointment.')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
              onClick={() => logAvailabilityClick({ inquiryType: 'whatsapp_check', message: 'Bridal saree WhatsApp inquiry' })}
            >
              <MessageCircle size={15} /> WhatsApp Bridal Desk
            </a>
            <button className="btn btn-gold" onClick={() => openAppointment({ inquiryType: 'bridal' })}>
              <Video size={14} /> Book Draping Suite
            </button>
          </div>
        </div>
      </section>

      <div className="container section-pad">
        <div className="section-header">
          <span className="eyebrow centered">Signature Bridal Weaves</span>
          <h2>Trousseau <em>Edit</em></h2>
        </div>
        <div className="catalog-grid">
          {bridal.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </div>
    </div>
  );
}
