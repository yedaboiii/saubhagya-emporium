import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Heart,
  MessageCircle,
  Pause,
  Play,
  Phone,
  Plus,
  ShieldCheck,
  Sparkles,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { HomeSkeleton } from '../components/Skeletons';
import { useStore } from '../context/StoreContext';
import {
  buildGeneralWhatsAppUrl,
  buildSingleProductWhatsAppUrl,
  buildTelUrl,
  getAvailabilityLabel,
  logAvailabilityClick,
} from '../lib/contact';
import { calculateClientBreakdown, formatINR } from '../lib/pricing';

const OCCASIONS = [
  { slug: 'bridal', title: 'Bridal', sub: 'Muhurtham Silks', image: '/images/occasion-bridal.jpg' },
  { slug: 'banarasi', title: 'Banarasi', sub: 'Katan & Brocade', image: '/images/occasion-banarasi.jpg' },
  { slug: 'daily', title: 'Everyday', sub: 'Linen & Cotton', image: '/images/occasion-daily.jpg' },
  { slug: 'festive', title: 'Festive', sub: 'Tissue & Zari', image: '/images/occasion-festive.jpg' },
  { slug: 'gifting', title: 'Trousseau', sub: 'Gift Trunks', image: '/images/occasion-gifting.jpg' },
  { slug: 'organza', title: 'Organza', sub: 'Hand-Painted', image: '/images/occasion-organza.jpg' },
];

const WEAVES = [
  { slug: 'kanjivaram', title: 'Kanjivaram', badge: 'Kanchipuram', copy: 'Three-shuttle korvai temple borders and rich antique zari pallus.', image: '/images/hero-velvet.jpg' },
  { slug: 'banarasi', title: 'Banarasi', badge: 'Varanasi', copy: 'Dense kadwa brocades, floral jaals, and gold-dipped silk tissue.', image: '/images/occasion-banarasi.jpg' },
  { slug: 'paithani', title: 'Paithani', badge: 'Yeola', copy: 'Oblique square lotus and peacock motifs woven in pure mulberry.', image: '/images/weave-paithani.jpg' },
  { slug: 'chanderi', title: 'Chanderi', badge: 'Madhya Pradesh', copy: 'Gossamer silk-cotton punctuated by floating gold coin butis.', image: '/images/weave-chanderi.jpg' },
  { slug: 'patola', title: 'Patola', badge: 'Patan, Gujarat', copy: 'Collector-grade double-ikat geometry dyed on both warp and weft.', image: '/images/weave-patola.jpg' },
  { slug: 'organza-silk', title: 'Tussar & Organza', badge: 'Bhagalpur', copy: 'Wild honey kantha tussars and watercolour hand-painted organzas.', image: '/images/weave-tussar.jpg' },
];

const LOOK_CONFIGS = [
  {
    id: 'look-crimson',
    label: 'Crimson Muhurtham',
    subtitle: 'Traditional korvai bridal Kanjivarams paired with silk heirloom drapes',
    portrait: '/images/occasion-bridal.jpg',
    slugs: ['maharani-crimson-kanjivaram-silk', 'devika-muhurtham-temple-silk', 'yeola-mor-peacock-paithani'],
  },
  {
    id: 'look-sangeet',
    label: 'Candlelit Sangeet',
    subtitle: 'Liquid gold tissue Banarasi balanced with hand-painted floral organza',
    portrait: '/images/occasion-festive.jpg',
    slugs: ['noor-gold-tissue-banarasi', 'awadh-emerald-border-banarasi', 'gulbahar-hand-painted-organza'],
  },
  {
    id: 'look-heirloom',
    label: 'Heirloom Trousseau',
    subtitle: 'Collector Yeola Paithani, Patan Patola, and champagne gift trunks',
    portrait: '/images/weave-paithani.jpg',
    slugs: ['yeola-mor-peacock-paithani', 'patan-double-ikat-patola', 'shagun-velvet-trousseau-hamper'],
  },
];

const THREE_FINISH_MODES = [
  { tone: 'Crimson', label: 'Crimson Bridal', purity: 'Pure Mulberry', filter: 'contrast(1.04) saturate(1.08)', focus: 'left center', note: 'Deep sindoori maroon korvai silk woven for the auspicious wedding vows.' },
  { tone: 'Gold', label: 'Antique Gold Tissue', purity: 'Handloom Tissue', filter: 'contrast(1.02) saturate(1.06)', focus: 'center center', note: 'Luminous champagne-gold zari tissue glowing under evening candlelight.' },
  { tone: 'Ivory', label: 'Pearl Ivory Silk', purity: 'Pure Mulberry', filter: 'brightness(1.04) contrast(1.02)', focus: 'right center', note: 'Serene cream-ivory silk framed with antique peacock zari borders.' },
];

export function HomePage() {
  const {
    storefront,
    loading,
    error,
    refreshStorefront,
    saveToWishlist,
    wishlistIds,
    rates,
    makingRules,
    showroomSettings,
    openAppointment,
  } = useStore();
  const [activeLookId, setActiveLookId] = useState(LOOK_CONFIGS[0].id);
  const [openPinKey, setOpenPinKey] = useState<string | null>(null);
  const [playingReelId, setPlayingReelId] = useState<string>('rel_01');
  const [mutedReels, setMutedReels] = useState(true);
  const [activeFinish, setActiveFinish] = useState(THREE_FINISH_MODES[0]);

  const allProducts = storefront?.allProducts || [];
  const productBySlug = useMemo(() => {
    const map: Record<string, (typeof allProducts)[number]> = {};
    allProducts.forEach((p) => {
      map[p.slug] = p;
    });
    return map;
  }, [allProducts]);

  const activeLook = LOOK_CONFIGS.find((l) => l.id === activeLookId) || LOOK_CONFIGS[0];
  const lookProducts = activeLook.slugs.map((s) => productBySlug[s]).filter(Boolean);

  const threeFinishProduct =
    productBySlug['saubhagya-signature-peacock-kanjivaram'] || storefront?.threeMetalProducts?.[0] || allProducts[0];

  const threeFinishBreakdown = useMemo(() => {
    if (!threeFinishProduct || !Object.keys(rates).length) return threeFinishProduct?.priceBreakdown;
    return calculateClientBreakdown(
      threeFinishProduct,
      activeFinish.purity,
      activeFinish.tone,
      threeFinishProduct.sizes[0] || '5.5m + Unstitched Blouse',
      rates,
      makingRules
    );
  }, [threeFinishProduct, activeFinish, rates, makingRules]);

  if (loading && !storefront) return <HomeSkeleton />;

  if (error && !storefront) {
    return (
      <div className="container section-pad" style={{ textAlign: 'center', maxWidth: 520 }}>
        <span className="eyebrow centered">Connection Issue</span>
        <h2 className="display-title" style={{ fontSize: 38, marginBottom: 12 }}>Unable to open the showroom</h2>
        <p style={{ color: 'var(--ink-muted)', marginBottom: 22 }}>{error}</p>
        <button className="btn btn-maroon" onClick={refreshStorefront}>Retry Loading</button>
      </div>
    );
  }

  const velvetBanner = storefront?.banners.find((b) => b.slot === 'hero_reveal');
  const showroomBanner = storefront?.banners.find((b) => b.slot === 'hero_showroom');
  const telUrl = buildTelUrl(showroomSettings);

  return (
    <div>
      {/* ── 1A. Full-Bleed Silk & Gold Curtain Reveal Hero ───────── */}
      <section className="hero-velvet-stage">
        <div className="hero-curtain-left" aria-hidden="true" />
        <div className="hero-curtain-right" aria-hidden="true" />
        <img
          src={velvetBanner?.imageUrl || '/images/hero-velvet.jpg'}
          alt="Deep maroon Kanjivaram silk saree with antique gold zari border"
          className="hero-bg-media"
        />
        <div className="hero-vignette" />
        <div className="container hero-content">
          <span className="eyebrow light">{velvetBanner?.eyebrow || 'EST. 1954 • KANCHIPURAM, VARANASI & MUMBAI'}</span>
          <h1>
            Silk, Woven in <em>Heritage</em>
          </h1>
          <p>
            Browse our digital showroom of Silk Mark certified handloom sarees. Shortlist your favourites to your wishlist and reach us on WhatsApp or call to confirm live availability.
          </p>
          <div className="hero-cta-row">
            <a href="#showroom-hero" className="btn btn-gold">
              Enter the Showroom <ArrowRight size={15} />
            </a>
            <Link to="/collections" className="btn btn-outline-light">
              View All Sarees
            </Link>
          </div>
        </div>
      </section>

      {/* ── 1B. Showroom Hero ("Draped for Generations") ─────────── */}
      <section id="showroom-hero" className="showroom-hero">
        <div className="showroom-media">
          <img
            src={showroomBanner?.imageUrl || '/images/hero-showroom.jpg'}
            alt="Saubhagya Emporium flagship handloom saree showroom"
          />
        </div>
        <div className="showroom-panel">
          <span className="eyebrow light">{showroomBanner?.eyebrow || 'HANDLOOM SHOWROOM EDITION'}</span>
          <h2>
            {showroomBanner?.title || 'Draped for Generations'}
          </h2>
          <p>
            Explore Kanjivaram bridal silks, Varanasi Katan brocades, Yeola Paithanis, Patan Patolas, and hand-painted organzas. No online checkout—simply shortlist your drapes and connect directly with our showroom.
          </p>
          <div className="hero-cta-row">
            <a
              href={buildGeneralWhatsAppUrl(showroomSettings)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
              onClick={() => logAvailabilityClick({ inquiryType: 'whatsapp_check', message: 'Hero WhatsApp button tapped' })}
            >
              <MessageCircle size={15} /> WhatsApp Showroom
            </a>
            <a
              href={telUrl}
              className="btn btn-outline-light"
              onClick={() => logAvailabilityClick({ inquiryType: 'phone_call', message: 'Hero Call Showroom button tapped' })}
            >
              <Phone size={14} /> Call Showroom
            </a>
          </div>
          <div className="catalog-jump-pills" aria-label="Quick catalog jumps">
            <Link to="/collections?craft=kanjivaram" className="jump-pill">Kanjivaram</Link>
            <Link to="/collections?craft=banarasi" className="jump-pill">Banarasi</Link>
            <Link to="/collections?craft=paithani" className="jump-pill">Paithani</Link>
            <Link to="/collections?occasion=organza" className="jump-pill">Organza</Link>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <div className="trust-strip">
        <div className="container" style={{ display: 'contents' }}>
          <div className="trust-item"><ShieldCheck size={16} /> 100% Silk Mark Certified</div>
          <div className="trust-item"><Award size={16} /> Authentic Master Handlooms</div>
          <div className="trust-item"><MessageCircle size={16} /> Instant WhatsApp Availability</div>
          <div className="trust-item"><Phone size={16} /> Direct Showroom Assistance</div>
        </div>
      </div>

      {/* ── 2. Editorial Occasion Grid ("Six Moods. Timeless Drape") */}
      <section className="section-pad">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow centered">Browse by Occasion</span>
            <h2>Six Moods. <em>Timeless Drape</em></h2>
            <p>From the ceremonial weight of a bridal muhurtham silk to airy Chanderi and linen drapes, discover six yards crafted for every moment.</p>
          </div>

          <div className="occasion-grid">
            {OCCASIONS.map((occ) => (
              <Link key={occ.slug} to={`/collections?occasion=${occ.slug}`} className="arch-card">
                <div className="arch-frame">
                  <div className="arch-img-wrap">
                    <img src={occ.image} alt={occ.title} loading="lazy" />
                  </div>
                </div>
                <span className="arch-label">{occ.title}</span>
                <span className="arch-sub">{occ.sub}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── 3. Interactive "Try the Drape" Section ────────────────── */}
      <section className="section-pad section-maroon">
        <div className="container">
          <div className="try-look-grid">
            <div className="try-look-portrait">
              <img key={activeLook.id} src={activeLook.portrait} alt={activeLook.label} />
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  padding: '28px 24px',
                  background: 'linear-gradient(180deg, transparent, rgba(24,4,8,0.88))',
                }}
              >
                <span className="eyebrow light">Curated Styling</span>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 32, margin: '6px 0 4px', fontWeight: 500 }}>
                  {activeLook.label}
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: 'rgba(250,246,240,0.82)' }}>{activeLook.subtitle}</p>
              </div>
            </div>

            <div>
              <div className="section-header left" style={{ marginBottom: 22 }}>
                <span className="eyebrow light">Interactive Styling</span>
                <h2 style={{ color: 'var(--ivory)' }}>
                  Try the <em>Drape</em>
                </h2>
                <p style={{ color: 'rgba(250,246,240,0.78)' }}>
                  Choose an editorial story to explore the matching weaves, shortlist them to your wishlist, or ask availability on WhatsApp.
                </p>
              </div>

              <div className="look-tabs" role="tablist">
                {LOOK_CONFIGS.map((look) => (
                  <button
                    key={look.id}
                    type="button"
                    role="tab"
                    aria-selected={activeLook.id === look.id}
                    className={`look-tab ${activeLook.id === look.id ? 'active' : ''}`}
                    onClick={() => setActiveLookId(look.id)}
                  >
                    {look.label}
                  </button>
                ))}
              </div>

              <div className="look-items-list">
                {lookProducts.map((item) => {
                  const saved = wishlistIds.includes(item.id);
                  const avail = getAvailabilityLabel(item.stock);
                  const waUrl = buildSingleProductWhatsAppUrl(showroomSettings, item, item.priceBreakdown);
                  return (
                    <div key={item.id} className="look-item-card">
                      <img src={item.images[0]} alt={item.name} className="look-item-thumb" />
                      <div>
                        <div style={{ fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--gold-light)' }}>
                          {item.defaultPurity} · {item.netWeight}m · {avail.label}
                        </div>
                        <Link
                          to={`/product/${item.slug}`}
                          style={{ fontFamily: 'var(--font-display)', fontSize: 21, color: 'var(--ivory)', display: 'block', marginTop: 2 }}
                        >
                          {item.name}
                        </Link>
                        <div className="tabular" style={{ fontSize: 13.5, color: 'var(--gold-light)', marginTop: 3 }}>
                          Est. {formatINR(item.priceBreakdown.total)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexDirection: 'column' }}>
                        <button
                          type="button"
                          className="btn btn-gold btn-sm"
                          style={{ padding: '7px 12px' }}
                          onClick={() => saveToWishlist(item)}
                        >
                          <Heart size={12} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save'}
                        </button>
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-whatsapp btn-sm"
                          style={{ padding: '7px 12px' }}
                          onClick={() =>
                            logAvailabilityClick({
                              inquiryType: 'whatsapp_check',
                              productSlug: item.slug,
                              message: `Try-the-Drape inquiry: ${item.name} (${item.sku})`,
                            })
                          }
                        >
                          <MessageCircle size={12} /> Ask
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={() => {
                    lookProducts.forEach((p, idx) =>
                      saveToWishlist(p, { openDrawer: idx === lookProducts.length - 1 })
                    );
                  }}
                >
                  <Sparkles size={14} /> Save Edit to Wishlist
                </button>
                <a
                  href={buildGeneralWhatsAppUrl(
                    showroomSettings,
                    `Namaste ${showroomSettings.showroomName}, please share availability for the "${activeLook.label}" saree edit:\n${lookProducts.map((p) => `• ${p.name} (${p.sku})`).join('\n')}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline-light"
                  onClick={() =>
                    logAvailabilityClick({
                      inquiryType: 'whatsapp_check',
                      productSlug: lookProducts[0]?.slug || '',
                      message: `Complete saree edit inquiry: ${activeLook.label}`,
                    })
                  }
                >
                  <MessageCircle size={14} /> Ask About Edit
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. Bold Vertical Weave Tiles ("Pick a Weave") ─────────── */}
      <section className="section-pad" style={{ background: 'var(--ivory-warm)' }}>
        <div className="container">
          <div className="section-header left" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <span className="eyebrow">Regional Handlooms</span>
              <h2 style={{ marginBottom: 4 }}>Pick a <em>Weave</em></h2>
              <p>Six historic Indian weaving clusters, curated inside our showroom.</p>
            </div>
            <Link to="/collections" className="btn btn-outline btn-sm">
              All Weaves <ArrowRight size={14} />
            </Link>
          </div>

          <div className="scroll-rail">
            {WEAVES.map((weave) => (
              <Link key={weave.slug} to={`/collections?craft=${weave.slug}`} className="craft-tile">
                <img src={weave.image} alt={weave.title} loading="lazy" />
                <span className="craft-tile-badge">{weave.badge}</span>
                <div className="craft-tile-overlay">
                  <h3>{weave.title}</h3>
                  <p>{weave.copy}</p>
                  <span className="craft-link">
                    Explore {weave.title} <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── 5. Product Rail ("Every Saree, Silk Mark Certified") ──── */}
      <section className="section-pad">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow centered">Showroom Catalogue</span>
            <h2>Every Saree, <em>Silk Mark</em></h2>
            <p>Toggle silk grade, colourway, and drape/blouse length to see transparent loom pricing. Save favourites and WhatsApp or call us to verify showroom availability.</p>
          </div>

          <div className="scroll-rail">
            {(storefront?.featuredProducts || allProducts.slice(0, 8)).map((product) => (
              <div key={product.id} className="product-rail-card">
                <ProductCard product={product} />
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: 28 }}>
            <Link to="/collections" className="btn btn-maroon">
              Explore Full Showroom ({allProducts.length} Sarees) <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── 6. Editorial Lookbook Grid ("Draped in Light") ────────── */}
      <section className="section-pad" style={{ background: 'var(--ivory-warm)' }}>
        <div className="container">
          <div className="section-header">
            <span className="eyebrow centered">Interactive Journal</span>
            <h2>Draped in <em>Light</em></h2>
            <p>Tap any glowing gold pin to inspect the weave, Silk Mark code, and instantly ask availability on WhatsApp.</p>
          </div>

          <div className="lookbook-grid">
            {(storefront?.lookbook || []).map((lb) => (
              <div key={lb.id} className="lookbook-card">
                <img src={lb.imageUrl} alt={lb.title} loading="lazy" />

                {lb.tags.map((tag, idx) => {
                  const key = `${lb.id}-${idx}`;
                  const isOpen = openPinKey === key;
                  const target = productBySlug[tag.productSlug];
                  return (
                    <div key={key}>
                      <button
                        type="button"
                        className={`hotspot-pin ${isOpen ? 'active' : ''}`}
                        style={{ left: `${tag.x}%`, top: `${tag.y}%` }}
                        aria-label={`Inspect ${tag.label}`}
                        onClick={() => setOpenPinKey(isOpen ? null : key)}
                      >
                        {isOpen ? <X size={13} /> : <Plus size={13} />}
                      </button>

                      {isOpen && target && (
                        <div className="pin-popover">
                          <img src={target.images[0]} alt={target.name} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 9.5, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--gold-dark)' }}>
                              {target.defaultPurity} · {getAvailabilityLabel(target.stock).label}
                            </div>
                            <Link
                              to={`/product/${target.slug}`}
                              style={{ fontFamily: 'var(--font-display)', fontSize: 17, color: 'var(--maroon)', display: 'block', lineHeight: 1.15 }}
                            >
                              {target.name}
                            </Link>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, gap: 6 }}>
                              <strong className="tabular" style={{ fontSize: 12.5 }}>{formatINR(target.priceBreakdown.total)}</strong>
                              <div style={{ display: 'flex', gap: 4 }}>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  style={{ padding: '4px 7px', fontSize: 10 }}
                                  onClick={() => saveToWishlist(target)}
                                  aria-label="Save to wishlist"
                                >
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
      </section>

      {/* ── 7. Vertical Video Stories Carousel ("Silk, in Motion") ── */}
      <section className="section-pad section-maroon">
        <div className="container">
          <div className="section-header left" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <span className="eyebrow light">Loom Room Stories</span>
              <h2 style={{ color: 'var(--ivory)', marginBottom: 4 }}>Silk, in <em>Motion</em></h2>
              <p style={{ color: 'rgba(250,246,240,0.78)' }}>Tap any reel to preview the fall and zari sheen, then jump straight to the saree.</p>
            </div>
            <button className="btn btn-outline-light btn-sm" onClick={() => setMutedReels((m) => !m)}>
              {mutedReels ? <VolumeX size={14} /> : <Volume2 size={14} />} {mutedReels ? 'Unmute Stories' : 'Sound On'}
            </button>
          </div>

          <div className="scroll-rail">
            {(storefront?.reels || []).map((reel) => {
              const isPlaying = playingReelId === reel.id;
              return (
                <div key={reel.id} className={`reel-card ${isPlaying ? 'playing' : ''}`}>
                  <div className="reel-progress">
                    <div className="reel-progress-bar" style={{ animationPlayState: isPlaying ? 'running' : 'paused' }} />
                  </div>

                  {reel.videoUrl ? (
                    <video
                      src={reel.videoUrl}
                      poster={reel.posterUrl}
                      className="reel-media"
                      muted={mutedReels}
                      loop
                      playsInline
                      autoPlay={isPlaying}
                    />
                  ) : (
                    <img src={reel.posterUrl} alt={reel.title} className="reel-media" loading="lazy" />
                  )}

                  <div className="reel-controls">
                    <button
                      type="button"
                      className="reel-ctrl-btn"
                      aria-label={isPlaying ? 'Pause story' : 'Play story'}
                      onClick={() => setPlayingReelId(isPlaying ? '' : reel.id)}
                    >
                      {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                    </button>
                    <button
                      type="button"
                      className="reel-ctrl-btn"
                      aria-label={mutedReels ? 'Unmute' : 'Mute'}
                      onClick={() => setMutedReels((m) => !m)}
                    >
                      {mutedReels ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    </button>
                  </div>

                  <div className="reel-overlay">
                    <span style={{ fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--gold-light)' }}>
                      {reel.durationLabel} · {reel.viewsLabel} views
                    </span>
                    <h4 style={{ fontFamily: 'var(--font-display)', fontSize: 22, margin: '4px 0', fontWeight: 500 }}>
                      {reel.title}
                    </h4>
                    <p style={{ fontSize: 12, color: 'rgba(250,246,240,0.8)', margin: '0 0 12px', lineHeight: 1.45 }}>
                      {reel.caption}
                    </p>
                    {reel.linkedProductSlug && (
                      <Link
                        to={`/product/${reel.linkedProductSlug}`}
                        className="btn btn-gold btn-sm"
                        style={{ width: '100%' }}
                      >
                        View Saree <ArrowRight size={12} />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 8. "Three Colourways, One Weave" & Visit Showroom Banner ─ */}
      <section className="section-pad">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow centered">Signature Loom Study</span>
            <h2>Three Colourways, <em>One Weave</em></h2>
            <p>Our iconic peacock-border Kanjivaram woven identically in Crimson Maroon, Antique Gold Tissue, and Pearl Ivory—select a shade to check availability.</p>
          </div>

          {threeFinishProduct && threeFinishBreakdown && (
            <div className="three-metals-card">
              <div className="three-metals-media">
                <img
                  src="/images/three-finishes.jpg"
                  alt="Three identical peacock-bordered Kanjivaram silk sarees in Crimson, Gold Tissue, and Pearl Ivory"
                  style={{ filter: activeFinish.filter, objectPosition: activeFinish.focus }}
                />
              </div>

              <div className="three-metals-body">
                <div>
                  <span className="eyebrow">{activeFinish.label}</span>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 36, color: 'var(--maroon)', margin: '8px 0 8px', fontWeight: 500, lineHeight: 1.06 }}>
                    {threeFinishProduct.name}
                  </h3>
                  <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', lineHeight: 1.65, margin: 0 }}>
                    {activeFinish.note}
                  </p>
                </div>

                <div className="metal-selector-cards">
                  {THREE_FINISH_MODES.map((m) => (
                    <button
                      key={m.tone}
                      type="button"
                      className={`metal-card-btn ${activeFinish.tone === m.tone ? 'active' : ''}`}
                      onClick={() => setActiveFinish(m)}
                    >
                      <span className={`tone-dot tone-${m.tone} ${activeFinish.tone === m.tone ? 'active' : ''}`} />
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--maroon)' }}>{m.tone}</span>
                      <span style={{ fontSize: 9.5, color: 'var(--ink-subtle)' }}>{m.purity.replace('Pure ', '').replace('Handloom ', '')}</span>
                    </button>
                  ))}
                </div>

                <div className="price-breakdown-box tabular">
                  <div className="pb-row">
                    <span>{threeFinishBreakdown.purity} ({threeFinishBreakdown.netWeight}m)</span>
                    <span>{formatINR(threeFinishBreakdown.metalValue)}</span>
                  </div>
                  <div className="pb-row">
                    <span>Antique Zari Korvai Border</span>
                    <span>{formatINR(threeFinishBreakdown.stoneValue)}</span>
                  </div>
                  <div className="pb-row">
                    <span>Loom Finishing &amp; Fall-Pico</span>
                    <span>{formatINR(threeFinishBreakdown.makingCharges)}</span>
                  </div>
                  <div className="pb-row">
                    <span>GST (5% Handloom)</span>
                    <span>{formatINR(threeFinishBreakdown.gst)}</span>
                  </div>
                  <div className="pb-row total">
                    <span>Estimated Showroom Value</span>
                    <span>{formatINR(threeFinishBreakdown.total)}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <a
                    href={buildSingleProductWhatsAppUrl(showroomSettings, threeFinishProduct, threeFinishBreakdown)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-whatsapp"
                    style={{ flex: 1 }}
                    onClick={() =>
                      logAvailabilityClick({
                        inquiryType: 'whatsapp_check',
                        productSlug: threeFinishProduct.slug,
                        message: `Three Colourways check: ${threeFinishProduct.name} (${activeFinish.tone})`,
                      })
                    }
                  >
                    <MessageCircle size={15} /> Ask {activeFinish.tone} Availability
                  </a>
                  <button
                    className="btn btn-outline"
                    onClick={() =>
                      saveToWishlist(threeFinishProduct, {
                        purity: activeFinish.purity,
                        metalTone: activeFinish.tone,
                        size: threeFinishProduct.sizes[0] || '5.5m + Unstitched Blouse',
                        openDrawer: true,
                      })
                    }
                  >
                    <Heart size={14} /> Wishlist
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 16, fontSize: 11.5, color: 'var(--ink-muted)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Check size={13} style={{ color: 'var(--success)' }} /> Silk Mark {threeFinishProduct.huidCode}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Check size={13} style={{ color: 'var(--success)' }} /> {getAvailabilityLabel(threeFinishProduct.stock).label}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Visit Showroom Banner */}
          <div
            style={{
              marginTop: 56,
              borderRadius: 8,
              overflow: 'hidden',
              background: 'var(--maroon-deep)',
              color: 'var(--ivory)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              border: '1px solid var(--gold-hairline)',
            }}
          >
            <div style={{ padding: 'clamp(32px, 5vw, 60px)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <span className="eyebrow light">Visit Our Saree Flagships</span>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(32px, 4vw, 48px)', margin: '10px 0 14px', fontWeight: 500, lineHeight: 1.06 }}>
                Feel Every Weave <em>in Person</em>
              </h3>
              <p style={{ fontSize: 14, color: 'rgba(250,246,240,0.8)', lineHeight: 1.7, margin: '0 0 16px' }}>
                {showroomSettings.primaryAddress} · <strong>{showroomSettings.businessHours}</strong>
              </p>
              <div className="hero-cta-row">
                <a
                  href={buildGeneralWhatsAppUrl(showroomSettings)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp"
                >
                  <MessageCircle size={15} /> WhatsApp Us
                </a>
                <a href={telUrl} className="btn btn-gold">
                  <Phone size={14} /> Call Now
                </a>
                <button
                  className="btn btn-outline-light"
                  onClick={() => openAppointment({ inquiryType: 'showroom' })}
                >
                  <Video size={14} /> Book Draping
                </button>
              </div>
            </div>
            <div style={{ minHeight: 300 }}>
              <img
                src="/images/occasion-bridal.jpg"
                alt="Royal Indian Bridal Kanjivaram Silk Saree"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
