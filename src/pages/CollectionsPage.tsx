import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { ProductCardSkeleton } from '../components/Skeletons';
import { useStore } from '../context/StoreContext';

const OCCASIONS = ['all', 'bridal', 'banarasi', 'daily', 'festive', 'gifting', 'organza'];
const WEAVES = ['all', 'kanjivaram', 'banarasi', 'paithani', 'chanderi', 'patola', 'organza-silk'];
const SILK_GRADES = ['all', 'Pure Mulberry', 'Katan Silk', 'Handloom Tissue', 'Pure Organza', 'Silk Cotton', 'Soft Linen'];

export function CollectionsPage() {
  const { storefront, loading } = useStore();
  const [params, setParams] = useSearchParams();
  const [sort, setSort] = useState('featured');

  const occasion = params.get('occasion') || 'all';
  const craft = params.get('craft') || 'all';
  const purity = params.get('purity') || 'all';

  const setFilter = (key: string, val: string) => {
    const next = new URLSearchParams(params);
    if (val === 'all') next.delete(key);
    else next.set(key, val);
    setParams(next);
  };

  const filtered = useMemo(() => {
    let list = [...(storefront?.allProducts || [])];
    if (occasion !== 'all') list = list.filter((p) => p.occasion === occasion);
    if (craft !== 'all') list = list.filter((p) => p.craft === craft);
    if (purity !== 'all') list = list.filter((p) => p.purityOptions.includes(purity));

    if (sort === 'price_asc') list.sort((a, b) => a.priceBreakdown.total - b.priceBreakdown.total);
    if (sort === 'price_desc') list.sort((a, b) => b.priceBreakdown.total - a.priceBreakdown.total);
    return list;
  }, [storefront, occasion, craft, purity, sort]);

  return (
    <div className="container section-pad" style={{ paddingTop: 44 }}>
      <div className="section-header" style={{ marginBottom: 32 }}>
        <span className="eyebrow centered">Silk Mark Certified Showroom</span>
        <h1 className="display-title" style={{ fontSize: 'clamp(36px, 5vw, 58px)' }}>
          {occasion !== 'all'
            ? `${occasion.charAt(0).toUpperCase() + occasion.slice(1)} Sarees`
            : craft !== 'all'
            ? `${craft.replace('-', ' ').replace(/\b\w/g, (m) => m.toUpperCase())} Weaves`
            : 'All Handloom Sarees'}
        </h1>
        <p>Shortlist your favourites to your wishlist and tap WhatsApp or Call on any saree to check live showroom availability.</p>
      </div>

      <div className="card-surface" style={{ marginBottom: 28, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14 }}>
        <div className="field" style={{ margin: 0 }}>
          <label>Occasion</label>
          <select className="select" value={occasion} onChange={(e) => setFilter('occasion', e.target.value)}>
            {OCCASIONS.map((o) => (
              <option key={o} value={o}>{o === 'all' ? 'All Occasions' : o.charAt(0).toUpperCase() + o.slice(1)}</option>
            ))}
          </select>
        </div>
        <div className="field" style={{ margin: 0 }}>
          <label>Weave</label>
          <select className="select" value={craft} onChange={(e) => setFilter('craft', e.target.value)}>
            {WEAVES.map((c) => (
              <option key={c} value={c}>{c === 'all' ? 'All Weaves' : c.replace('-', ' ').replace(/\b\w/g, (m) => m.toUpperCase())}</option>
            ))}
          </select>
        </div>
        <div className="field" style={{ margin: 0 }}>
          <label>Silk Grade</label>
          <select className="select" value={purity} onChange={(e) => setFilter('purity', e.target.value)}>
            {SILK_GRADES.map((p) => (
              <option key={p} value={p}>{p === 'all' ? 'All Fabrics' : p}</option>
            ))}
          </select>
        </div>
        <div className="field" style={{ margin: 0 }}>
          <label>Sort By</label>
          <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="featured">Curated Order</option>
            <option value="price_asc">Estimate: Low to High</option>
            <option value="price_desc">Estimate: High to Low</option>
          </select>
        </div>
      </div>

      <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 16 }}>
        Showing <strong>{filtered.length}</strong> Silk Mark certified sarees
      </div>

      {loading && !storefront ? (
        <div className="catalog-grid">
          {Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-surface" style={{ textAlign: 'center', padding: 56 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 28, color: 'var(--maroon)', margin: '0 0 8px' }}>
            No sarees match these filters
          </h3>
          <button className="btn btn-maroon btn-sm" onClick={() => setParams({})}>Clear Filters</button>
        </div>
      ) : (
        <div className="catalog-grid">
          {filtered.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
