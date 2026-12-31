import { Heart, MessageCircle, Phone, ShieldCheck, Trash2, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import {
  buildSingleProductWhatsAppUrl,
  buildTelUrl,
  buildWishlistWhatsAppUrl,
  getAvailabilityLabel,
  logAvailabilityClick,
} from '../lib/contact';
import { formatINR } from '../lib/pricing';

export function WishlistDrawer() {
  const {
    wishlistItems,
    wishlistOpen,
    setWishlistOpen,
    removeFromWishlist,
    clearWishlist,
    showroomSettings,
  } = useStore();
  const navigate = useNavigate();

  if (!wishlistOpen) return null;

  const fullListUrl = buildWishlistWhatsAppUrl(showroomSettings, wishlistItems);
  const telUrl = buildTelUrl(showroomSettings);

  return (
    <div className="overlay-backdrop" onClick={() => setWishlistOpen(false)}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()} aria-label="Saree Wishlist">
        <div className="drawer-head">
          <h3>Your Saree Wishlist</h3>
          <button className="btn-icon" aria-label="Close wishlist" onClick={() => setWishlistOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <div className="drawer-body">
          {wishlistItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '56px 16px', color: 'var(--ink-muted)' }}>
              <Heart size={40} strokeWidth={1.2} style={{ color: 'var(--gold)', marginBottom: 14 }} />
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 8px', color: 'var(--maroon)' }}>
                Your shortlist is empty
              </h4>
              <p style={{ fontSize: 13.5, lineHeight: 1.6, marginBottom: 22 }}>
                Tap the heart on any saree to shortlist it, then send your entire selection on WhatsApp or call our showroom to confirm live availability.
              </p>
              <button
                className="btn btn-maroon btn-sm"
                onClick={() => {
                  setWishlistOpen(false);
                  navigate('/collections');
                }}
              >
                Explore Sarees
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {wishlistItems.map((item) => {
                const avail = getAvailabilityLabel(item.stock);
                const waUrl = buildSingleProductWhatsAppUrl(showroomSettings, item, item.breakdown);
                return (
                  <div
                    key={item.key}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '76px 1fr',
                      gap: 12,
                      paddingBottom: 14,
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <Link to={`/product/${item.slug}`} onClick={() => setWishlistOpen(false)}>
                      <img
                        src={item.image}
                        alt={item.name}
                        style={{ width: 76, height: 92, objectFit: 'cover', borderRadius: 4 }}
                      />
                    </Link>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <Link
                          to={`/product/${item.slug}`}
                          onClick={() => setWishlistOpen(false)}
                          style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--maroon)', lineHeight: 1.15, fontWeight: 600 }}
                        >
                          {item.name}
                        </Link>
                        <button
                          onClick={() => removeFromWishlist(item.key)}
                          aria-label="Remove from wishlist"
                          style={{ background: 'none', border: 'none', color: 'var(--ink-subtle)', cursor: 'pointer', padding: 2 }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                        {item.purity} · {item.metalTone} · {item.size}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 10, color: 'var(--gold-dark)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <ShieldCheck size={11} /> Silk Mark · {item.huidCode}
                        </span>
                        <span className={`avail-pill ${avail.tone}`}>{avail.label}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, gap: 8 }}>
                        <strong className="tabular" style={{ fontSize: 14, color: 'var(--maroon)' }}>
                          Est. {formatINR(item.breakdown.total)}
                        </strong>
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-wa-mini"
                          onClick={() =>
                            logAvailabilityClick({
                              inquiryType: 'whatsapp_check',
                              productSlug: item.slug,
                              message: `Wishlist saree check: ${item.name} (${item.sku}, ${item.purity} ${item.metalTone})`,
                            })
                          }
                        >
                          <MessageCircle size={12} /> Ask on WhatsApp
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={clearWishlist}
                style={{
                  alignSelf: 'flex-end',
                  background: 'none',
                  border: 'none',
                  fontSize: 11.5,
                  color: 'var(--ink-subtle)',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                }}
              >
                Clear Shortlist
              </button>
            </div>
          )}
        </div>

        {wishlistItems.length > 0 && (
          <div className="drawer-foot">
            <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 12, lineHeight: 1.5 }}>
              <strong>{wishlistItems.length} saree{wishlistItems.length > 1 ? 's' : ''}</strong> shortlisted. Send your list directly to our showroom to confirm live availability and reserve a drape viewing.
            </div>
            <a
              href={fullListUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
              style={{ width: '100%', marginBottom: 10 }}
              onClick={() =>
                logAvailabilityClick({
                  inquiryType: 'whatsapp_check',
                  productSlug: wishlistItems[0]?.slug || '',
                  message: `Full saree wishlist (${wishlistItems.length} items): ${wishlistItems.map((i) => i.sku).join(', ')}`,
                })
              }
            >
              <MessageCircle size={16} /> Send Shortlist on WhatsApp
            </a>
            <a
              href={telUrl}
              className="btn btn-outline"
              style={{ width: '100%' }}
              onClick={() =>
                logAvailabilityClick({
                  inquiryType: 'phone_call',
                  productSlug: wishlistItems[0]?.slug || '',
                  message: `Called showroom from wishlist (${wishlistItems.length} shortlisted sarees)`,
                })
              }
            >
              <Phone size={15} /> Call Showroom · {showroomSettings.phoneNumber}
            </a>
            <p style={{ fontSize: 10.5, color: 'var(--ink-subtle)', textAlign: 'center', margin: '10px 0 0' }}>
              Showroom Display Only · No Online Payment Required
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
