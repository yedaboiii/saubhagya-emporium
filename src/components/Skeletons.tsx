export function ProductCardSkeleton() {
  return (
    <div className="product-card" aria-hidden="true">
      <div className="skeleton" style={{ aspectRatio: '4 / 4.4', borderRadius: 0 }} />
      <div className="product-body">
        <div className="skeleton" style={{ height: 10, width: '36%' }} />
        <div className="skeleton" style={{ height: 22, width: '82%' }} />
        <div className="skeleton" style={{ height: 14, width: '60%' }} />
        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
          <div className="skeleton" style={{ height: 24, width: 42 }} />
          <div className="skeleton" style={{ height: 24, width: 42 }} />
        </div>
        <div className="skeleton" style={{ height: 38, width: '100%', marginTop: 8 }} />
      </div>
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div>
      <div className="skeleton" style={{ height: '72vh', borderRadius: 0 }} />
      <div className="container section-pad">
        <div className="skeleton" style={{ height: 42, width: 320, margin: '0 auto 36px' }} />
        <div className="occasion-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ aspectRatio: '3 / 4', borderRadius: '999px 999px 6px 6px' }} />
          ))}
        </div>
      </div>
    </div>
  );
}
