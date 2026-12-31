import React, { useEffect, useState } from 'react';
import { BarChart3, Coins, Film, Image as ImageIcon, MessageSquare, PhoneCall, Plus, Shield, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import { formatINR } from '../lib/pricing';
import type { Banner, MakingRule, MetalRate, Product, ReelItem, ShowroomSettings } from '../types';

type AdminTab = 'overview' | 'contact' | 'rates' | 'products' | 'banners' | 'reels' | 'inquiries';

export function AdminPage() {
  const { user, loginWithToken, refreshStorefront, toast } = useStore();
  const [email, setEmail] = useState('admin@saubhagyaemporium.in');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState<AdminTab>('overview');

  const [overview, setOverview] = useState<any>(null);
  const [settings, setSettings] = useState<ShowroomSettings>({
    showroomName: 'SAUBHAGYA EMPORIUM Handloom Sarees',
    whatsappNumber: '919820019540',
    phoneNumber: '+912248901954',
    email: 'concierge@saubhagyaemporium.in',
    businessHours: 'Mon – Sun · 11:00 AM – 8:00 PM IST',
    primaryAddress: 'Kala Ghoda, Fort, Mumbai 400001 | Johari Bazaar, Jaipur',
    welcomeNote: 'Namaste SAUBHAGYA EMPORIUM Saree Showroom, I would like to check availability for:',
  });
  const [rates, setRates] = useState<MetalRate[]>([]);
  const [rules, setRules] = useState<MakingRule[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [reels, setReels] = useState<ReelItem[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);

  const [newSku, setNewSku] = useState({
    sku: '',
    name: '',
    subtitle: '',
    description: '',
    occasion: 'bridal',
    craft: 'kanjivaram',
    category: 'Bridal Silk',
    defaultPurity: 'Pure Mulberry',
    grossWeight: '750',
    netWeight: '5.5',
    stoneWeight: '16',
    stoneValue: '15000',
    huidCode: 'SMK9X1',
    stock: '4',
    image: '/images/occasion-banarasi.jpg',
  });

  const [newReel, setNewReel] = useState({
    title: '',
    caption: '',
    posterUrl: '/images/weave-paithani.jpg',
    videoUrl: '',
    linkedProductSlug: 'yeola-mor-peacock-paithani',
    durationLabel: '0:20',
  });

  const loadAll = async () => {
    try {
      const [ov, pr, bn, rl, iq] = await Promise.all([
        apiFetch('/api/admin/overview'),
        apiFetch<{ products: Product[] }>('/api/admin/products'),
        apiFetch<{ banners: Banner[] }>('/api/admin/banners'),
        apiFetch<{ reels: ReelItem[] }>('/api/admin/reels'),
        apiFetch<{ inquiries: any[] }>('/api/admin/inquiries'),
      ]);
      setOverview(ov);
      if (ov.showroomSettings) setSettings(ov.showroomSettings);
      setRates(Object.values(ov.rates));
      setRules(ov.makingRules);
      setProducts(pr.products);
      setBanners(bn.banners);
      setReels(rl.reels);
      setInquiries(iq.inquiries);
    } catch (err: any) {
      toast(err.message || 'Failed loading admin data', 'error');
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') loadAll();
  }, [user]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ token: string; user: any }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (res.user.role !== 'admin') throw new Error('This account does not have admin privileges.');
      loginWithToken(res.token, res.user);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="container section-pad" style={{ maxWidth: 460, paddingTop: 54 }}>
        <div className="card-surface">
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <Shield size={32} style={{ color: 'var(--gold-dark)', marginBottom: 8 }} />
            <h1 className="display-title" style={{ fontSize: 36 }}>Saree Showroom Admin</h1>
            <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>Manage sarees, stock availability, silk/zari rates, WhatsApp &amp; phone details, and inquiries.</p>
          </div>
          <form onSubmit={handleAdminLogin}>
            <div className="field"><label>Admin Email</label><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
            <div className="field"><label>Admin Password</label><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Enter ADMIN_PASSWORD" /></div>
            <button type="submit" className="btn btn-gold" style={{ width: '100%' }}>Enter Console</button>
          </form>
        </div>
      </div>
    );
  }

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify(settings) });
    await refreshStorefront();
    toast('WhatsApp, phone & showroom contact details updated live!');
  };

  const saveRates = async () => {
    await apiFetch('/api/admin/rates', { method: 'PUT', body: JSON.stringify({ rates }) });
    await refreshStorefront();
    toast('Silk & loom rates updated across showroom & APK!');
  };

  const saveRule = async (r: MakingRule) => {
    await apiFetch(`/api/admin/making-rules/${r.id}`, { method: 'PUT', body: JSON.stringify(r) });
    await refreshStorefront();
    toast(`Updated loom rule: ${r.name}`);
  };

  const updateStock = async (p: Product, stock: number) => {
    await apiFetch(`/api/admin/products/${p.id}`, { method: 'PUT', body: JSON.stringify({ stock }) });
    await loadAll();
    await refreshStorefront();
    toast(`Availability updated for ${p.name}`);
  };

  const createProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          ...newSku,
          grossWeight: Number(newSku.grossWeight),
          netWeight: Number(newSku.netWeight),
          stoneWeight: Number(newSku.stoneWeight),
          stoneValue: Number(newSku.stoneValue),
          stock: Number(newSku.stock),
          purityOptions: [newSku.defaultPurity],
          metalTones: ['Crimson', 'Gold', 'Ivory'],
          sizes: ['5.5m + Unstitched Blouse', '6.2m + Brocade Blouse'],
          images: [newSku.image],
          featuredRail: true,
        }),
      });
      toast('New saree added to showroom!');
      setNewSku({ ...newSku, sku: '', name: '', subtitle: '', description: '' });
      await loadAll();
      await refreshStorefront();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const deleteProduct = async (id: string) => {
    await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    toast('Saree removed');
    await loadAll();
    await refreshStorefront();
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: any }> = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'contact', label: 'WhatsApp & Call', icon: PhoneCall },
    { id: 'rates', label: 'Silk Rates & Loom', icon: Coins },
    { id: 'products', label: `Sarees (${products.length})`, icon: Plus },
    { id: 'banners', label: 'Banners CMS', icon: ImageIcon },
    { id: 'reels', label: `Reels (${reels.length})`, icon: Film },
    { id: 'inquiries', label: `Inquiries (${inquiries.length})`, icon: MessageSquare },
  ];

  return (
    <div className="container section-pad" style={{ paddingTop: 36 }}>
      <div style={{ marginBottom: 24 }}>
        <span className="eyebrow">Saree Showroom Management</span>
        <h1 className="display-title" style={{ fontSize: 42 }}>Saubhagya Emporium Admin Dashboard</h1>
      </div>

      <div className="admin-shell">
        <aside className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 6, alignSelf: 'start' }}>
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`btn btn-sm ${tab === item.id ? 'btn-maroon' : 'btn-outline'}`}
              style={{ justifyContent: 'flex-start', borderColor: tab === item.id ? 'var(--maroon)' : 'transparent' }}
              onClick={() => setTab(item.id)}
            >
              <item.icon size={14} /> {item.label}
            </button>
          ))}
        </aside>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          {tab === 'overview' && overview && (
            <>
              <div className="kpi-grid">
                <div className="kpi-card"><div className="label">Active Sarees</div><div className="value tabular">{overview.metrics.totalProducts}</div></div>
                <div className="kpi-card"><div className="label">WhatsApp Checks</div><div className="value tabular">{overview.metrics.whatsappChecks}</div></div>
                <div className="kpi-card"><div className="label">Call Taps</div><div className="value tabular">{overview.metrics.phoneCalls}</div></div>
                <div className="kpi-card"><div className="label">New Inquiries</div><div className="value tabular">{overview.metrics.pendingInquiries}</div></div>
              </div>
              <div className="admin-card">
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 24, margin: '0 0 12px', color: 'var(--maroon)' }}>Recent Availability Inquiries</h3>
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead><tr><th>Type</th><th>Visitor</th><th>Saree</th><th>Message</th><th>Status</th></tr></thead>
                    <tbody>
                      {overview.recentInquiries.map((inq: any) => (
                        <tr key={inq.id}>
                          <td><span className="status-pill hallmarking">{inq.inquiryType.replace('_', ' ')}</span></td>
                          <td><strong>{inq.name}</strong></td>
                          <td>{inq.productSlug || '—'}</td>
                          <td style={{ maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis' }}>{inq.message}</td>
                          <td><span className={`status-pill ${inq.status}`}>{inq.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {tab === 'contact' && (
            <form onSubmit={saveSettings} className="admin-card">
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 6px', color: 'var(--maroon)' }}>
                WhatsApp &amp; Phone Showroom Settings
              </h3>
              <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 0, marginBottom: 18 }}>
                Updates every WhatsApp &ldquo;Ask Availability&rdquo; button, Wishlist share link, and &ldquo;Call Showroom&rdquo; button across the website and Android APK immediately.
              </p>
              <div className="form-grid-2">
                <div className="field"><label>Showroom Name</label><input className="input" value={settings.showroomName} onChange={(e) => setSettings({ ...settings, showroomName: e.target.value })} /></div>
                <div className="field"><label>WhatsApp Number (digits with country code)</label><input className="input tabular" value={settings.whatsappNumber} onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })} placeholder="919820019540" /></div>
                <div className="field"><label>Showroom Call Number</label><input className="input tabular" value={settings.phoneNumber} onChange={(e) => setSettings({ ...settings, phoneNumber: e.target.value })} placeholder="+912248901954" /></div>
                <div className="field"><label>Concierge Email</label><input className="input" value={settings.email} onChange={(e) => setSettings({ ...settings, email: e.target.value })} /></div>
              </div>
              <div className="field"><label>Opening Hours</label><input className="input" value={settings.businessHours} onChange={(e) => setSettings({ ...settings, businessHours: e.target.value })} /></div>
              <div className="field"><label>Showroom Address</label><input className="input" value={settings.primaryAddress} onChange={(e) => setSettings({ ...settings, primaryAddress: e.target.value })} /></div>
              <div className="field"><label>Default WhatsApp Greeting</label><textarea className="textarea" rows={2} value={settings.welcomeNote} onChange={(e) => setSettings({ ...settings, welcomeNote: e.target.value })} /></div>
              <button type="submit" className="btn btn-gold">Save Showroom Contact Details</button>
            </form>
          )}

          {tab === 'rates' && (
            <>
              <div className="admin-card">
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 14px', color: 'var(--maroon)' }}>Base Silk &amp; Handloom Rates (INR / metre)</h3>
                <div className="form-grid-2">
                  {rates.map((r, i) => (
                    <div key={r.purity} style={{ padding: 12, background: 'var(--ivory)', borderRadius: 4, border: '1px solid var(--border)' }}>
                      <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--maroon)' }}>{r.label}</label>
                      <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                        <input
                          className="input tabular"
                          type="number"
                          value={r.ratePerGram}
                          onChange={(e) => {
                            const copy = [...rates];
                            copy[i] = { ...r, ratePerGram: Number(e.target.value) };
                            setRates(copy);
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <button className="btn btn-gold" style={{ marginTop: 16 }} onClick={saveRates}>
                  Publish Silk Rates
                </button>
              </div>

              <div className="admin-card">
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 14px', color: 'var(--maroon)' }}>Loom &amp; Finishing Rules (% or ₹/metre)</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {rules.map((r, i) => (
                    <div key={r.id} style={{ display: 'grid', gridTemplateColumns: '1.2fr 130px 100px 110px auto', gap: 10, alignItems: 'center' }}>
                      <strong style={{ fontSize: 13 }}>{r.name}</strong>
                      <select
                        className="select"
                        value={r.ruleType}
                        onChange={(e) => {
                          const c = [...rules];
                          c[i] = { ...r, ruleType: e.target.value as any };
                          setRules(c);
                        }}
                      >
                        <option value="percent">% of Silk</option>
                        <option value="per_gram">₹ / metre</option>
                      </select>
                      <input
                        className="input tabular"
                        type="number"
                        value={r.value}
                        onChange={(e) => {
                          const c = [...rules];
                          c[i] = { ...r, value: Number(e.target.value) };
                          setRules(c);
                        }}
                      />
                      <input
                        className="input tabular"
                        type="number"
                        value={r.minCharge}
                        onChange={(e) => {
                          const c = [...rules];
                          c[i] = { ...r, minCharge: Number(e.target.value) };
                          setRules(c);
                        }}
                        placeholder="Min ₹"
                      />
                      <button className="btn btn-maroon btn-sm" onClick={() => saveRule(r)}>Save</button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'products' && (
            <>
              <form onSubmit={createProduct} className="admin-card">
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 14px', color: 'var(--maroon)' }}>Add New Saree</h3>
                <div className="form-grid-2">
                  <div className="field"><label>SKU Code *</label><input className="input" required value={newSku.sku} onChange={(e) => setNewSku({ ...newSku, sku: e.target.value })} placeholder="KVR-SAR-019" /></div>
                  <div className="field"><label>Saree Name *</label><input className="input" required value={newSku.name} onChange={(e) => setNewSku({ ...newSku, name: e.target.value })} placeholder="Surya Banarasi Katan" /></div>
                  <div className="field"><label>Occasion</label><select className="select" value={newSku.occasion} onChange={(e) => setNewSku({ ...newSku, occasion: e.target.value })}><option>bridal</option><option>banarasi</option><option>daily</option><option>festive</option><option>gifting</option><option>organza</option></select></div>
                  <div className="field"><label>Weave</label><select className="select" value={newSku.craft} onChange={(e) => setNewSku({ ...newSku, craft: e.target.value })}><option>kanjivaram</option><option>banarasi</option><option>paithani</option><option>chanderi</option><option>patola</option><option>organza-silk</option></select></div>
                  <div className="field"><label>Silk Grade</label><select className="select" value={newSku.defaultPurity} onChange={(e) => setNewSku({ ...newSku, defaultPurity: e.target.value })}><option>Pure Mulberry</option><option>Katan Silk</option><option>Handloom Tissue</option><option>Pure Organza</option><option>Silk Cotton</option><option>Soft Linen</option></select></div>
                  <div className="field"><label>Silk Mark ID</label><input className="input" value={newSku.huidCode} onChange={(e) => setNewSku({ ...newSku, huidCode: e.target.value })} /></div>
                  <div className="field"><label>Approx Fabric Wt (g)</label><input className="input tabular" type="number" value={newSku.grossWeight} onChange={(e) => setNewSku({ ...newSku, grossWeight: e.target.value })} /></div>
                  <div className="field"><label>Drape Length (m)</label><input className="input tabular" type="number" step="0.1" value={newSku.netWeight} onChange={(e) => setNewSku({ ...newSku, netWeight: e.target.value })} /></div>
                  <div className="field"><label>Zari &amp; Handwork Value (₹)</label><input className="input tabular" type="number" value={newSku.stoneValue} onChange={(e) => setNewSku({ ...newSku, stoneValue: e.target.value })} /></div>
                  <div className="field"><label>Showroom Stock (0 = Woven on Order)</label><input className="input tabular" type="number" value={newSku.stock} onChange={(e) => setNewSku({ ...newSku, stock: e.target.value })} /></div>
                </div>
                <div className="field"><label>Image URL</label><input className="input" value={newSku.image} onChange={(e) => setNewSku({ ...newSku, image: e.target.value })} /></div>
                <div className="field"><label>Description</label><textarea className="textarea" rows={2} value={newSku.description} onChange={(e) => setNewSku({ ...newSku, description: e.target.value })} /></div>
                <button type="submit" className="btn btn-gold"><Plus size={14} /> Add Saree</button>
              </form>

              <div className="admin-card">
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead><tr><th>SKU</th><th>Saree</th><th>Fabric</th><th>Length</th><th>Silk Mark</th><th>Est. Price</th><th>Stock (Qty)</th><th></th></tr></thead>
                    <tbody>
                      {products.map((p) => (
                        <tr key={p.id}>
                          <td className="tabular">{p.sku}</td>
                          <td><strong>{p.name}</strong></td>
                          <td>{p.defaultPurity}</td>
                          <td className="tabular">{p.netWeight}m</td>
                          <td className="tabular">{p.huidCode}</td>
                          <td className="tabular">{formatINR(p.priceBreakdown.total)}</td>
                          <td>
                            <input
                              type="number"
                              min={0}
                              className="input tabular"
                              style={{ width: 68, padding: '4px 6px', fontSize: 12 }}
                              defaultValue={p.stock}
                              onBlur={(e) => {
                                const val = Number(e.target.value);
                                if (val !== p.stock) updateStock(p, val);
                              }}
                            />
                          </td>
                          <td><button className="btn-icon" onClick={() => deleteProduct(p.id)} aria-label="Delete SKU"><Trash2 size={14} /></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {tab === 'banners' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {banners.map((b, i) => (
                <div key={b.id} className="admin-card">
                  <div style={{ fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--gold-dark)', marginBottom: 8 }}>
                    Slot: {b.slot}
                  </div>
                  <div className="form-grid-2">
                    <div className="field"><label>Title</label><input className="input" value={b.title} onChange={(e) => { const c = [...banners]; c[i] = { ...b, title: e.target.value }; setBanners(c); }} /></div>
                    <div className="field"><label>Eyebrow</label><input className="input" value={b.eyebrow} onChange={(e) => { const c = [...banners]; c[i] = { ...b, eyebrow: e.target.value }; setBanners(c); }} /></div>
                  </div>
                  <div className="field"><label>Subtitle</label><input className="input" value={b.subtitle} onChange={(e) => { const c = [...banners]; c[i] = { ...b, subtitle: e.target.value }; setBanners(c); }} /></div>
                  <button
                    className="btn btn-maroon btn-sm"
                    onClick={async () => {
                      await apiFetch(`/api/admin/banners/${b.id}`, { method: 'PUT', body: JSON.stringify(b) });
                      await refreshStorefront();
                      toast(`Banner "${b.slot}" updated!`);
                    }}
                  >
                    Save Banner
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'reels' && (
            <>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/api/admin/reels', { method: 'POST', body: JSON.stringify(newReel) });
                  setNewReel({ ...newReel, title: '', caption: '', videoUrl: '' });
                  await loadAll();
                  await refreshStorefront();
                  toast('Story reel published!');
                }}
                className="admin-card"
              >
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 24, margin: '0 0 12px', color: 'var(--maroon)' }}>Add Story Reel</h3>
                <div className="form-grid-2">
                  <div className="field"><label>Title *</label><input className="input" required value={newReel.title} onChange={(e) => setNewReel({ ...newReel, title: e.target.value })} /></div>
                  <div className="field"><label>Linked Saree Slug</label><input className="input" value={newReel.linkedProductSlug} onChange={(e) => setNewReel({ ...newReel, linkedProductSlug: e.target.value })} /></div>
                  <div className="field"><label>Poster Image URL</label><input className="input" value={newReel.posterUrl} onChange={(e) => setNewReel({ ...newReel, posterUrl: e.target.value })} /></div>
                  <div className="field"><label>MP4 Video URL (optional)</label><input className="input" value={newReel.videoUrl} onChange={(e) => setNewReel({ ...newReel, videoUrl: e.target.value })} placeholder="https://.../reel.mp4" /></div>
                </div>
                <div className="field"><label>Caption</label><input className="input" value={newReel.caption} onChange={(e) => setNewReel({ ...newReel, caption: e.target.value })} /></div>
                <button className="btn btn-gold btn-sm" type="submit">Publish Reel</button>
              </form>

              <div className="admin-card">
                {reels.map((r) => (
                  <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <img src={r.posterUrl} alt="" style={{ width: 42, height: 60, objectFit: 'cover', borderRadius: 4 }} />
                      <div>
                        <strong>{r.title}</strong>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{r.linkedProductSlug} · {r.durationLabel}</div>
                      </div>
                    </div>
                    <button
                      className="btn-icon"
                      onClick={async () => {
                        await apiFetch(`/api/admin/reels/${r.id}`, { method: 'DELETE' });
                        await loadAll();
                        await refreshStorefront();
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'inquiries' && (
            <div className="admin-card">
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 14px', color: 'var(--maroon)' }}>Availability Checks &amp; Appointments</h3>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead><tr><th>Name</th><th>Phone</th><th>Type</th><th>Saree</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {inquiries.map((inq) => (
                      <tr key={inq.id}>
                        <td><strong>{inq.name}</strong><div style={{ fontSize: 11, color: 'var(--ink-subtle)', maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis' }}>{inq.message}</div></td>
                        <td>{inq.phone}</td>
                        <td><span className="status-pill hallmarking">{inq.inquiryType.replace('_', ' ')}</span></td>
                        <td>{inq.productSlug || '—'}</td>
                        <td><span className={`status-pill ${inq.status}`}>{inq.status}</span></td>
                        <td>
                          <select
                            className="select"
                            style={{ padding: '5px 8px', fontSize: 12 }}
                            value={inq.status}
                            onChange={async (e) => {
                              await apiFetch(`/api/admin/inquiries/${inq.id}/status`, { method: 'PUT', body: JSON.stringify({ status: e.target.value }) });
                              loadAll();
                            }}
                          >
                            <option value="new">New</option>
                            <option value="scheduled">Scheduled</option>
                            <option value="contacted">Contacted</option>
                            <option value="closed">Closed</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
