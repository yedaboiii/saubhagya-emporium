import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/pricing';

export function SearchOverlay() {
  const { searchOpen, setSearchOpen, storefront } = useStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const results = useMemo(() => {
    const all = storefront?.allProducts || [];
    const term = query.trim().toLowerCase();
    if (!term) return all.slice(0, 6);
    return all
      .filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.craft.toLowerCase().includes(term) ||
          p.occasion.toLowerCase().includes(term) ||
          p.sku.toLowerCase().includes(term) ||
          p.category.toLowerCase().includes(term)
      )
      .slice(0, 8);
  }, [query, storefront]);

  if (!searchOpen) return null;

  return (
    <div className="overlay-backdrop center" onClick={() => setSearchOpen(false)}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
          <Search size={18} style={{ color: 'var(--gold-dark)' }} />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Kanjivaram, Banarasi, Paithani, Patola, organza, SKU..."
            style={{ flex: 1, border: 'none', background: 'transparent', fontSize: 15, outline: 'none', color: 'var(--ink)' }}
          />
          <button className="btn-icon" onClick={() => setSearchOpen(false)} aria-label="Close search">
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: 18, maxHeight: '62vh', overflowY: 'auto' }}>
          <div style={{ fontSize: 10.5, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--ink-subtle)', marginBottom: 12 }}>
            {query ? `Matching Sarees (${results.length})` : 'Curated Handlooms'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10 }}>
            {results.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setSearchOpen(false);
                  navigate(`/product/${p.slug}`);
                }}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '56px 1fr auto',
                  gap: 14,
                  alignItems: 'center',
                  textAlign: 'left',
                  padding: 8,
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: '#fff',
                  cursor: 'pointer',
                }}
              >
                <img src={p.images[0]} alt={p.name} style={{ width: 56, height: 64, objectFit: 'cover', borderRadius: 3 }} />
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, color: 'var(--maroon)' }}>{p.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                    {p.defaultPurity} · {p.netWeight}m · {p.craft.replace('-', ' ')}
                  </div>
                </div>
                <strong className="tabular" style={{ fontSize: 14, color: 'var(--maroon)' }}>
                  {formatINR(p.priceBreakdown.total)}
                </strong>
              </button>
            ))}
            {results.length === 0 && (
              <p style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: '24px 0' }}>
                No sarees matched &ldquo;{query}&rdquo;. Try &ldquo;Kanjivaram&rdquo;, &ldquo;Paithani&rdquo;, or &ldquo;Organza&rdquo;.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
