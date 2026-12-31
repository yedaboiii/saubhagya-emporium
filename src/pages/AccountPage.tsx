import React, { useState } from 'react';
import { Heart, LogOut, MessageCircle, Phone, Shield, Smartphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import { buildTelUrl, buildWishlistWhatsAppUrl, logAvailabilityClick } from '../lib/contact';

export function AccountPage() {
  const {
    user,
    loginWithToken,
    logout,
    wishlistItems,
    wishlistIds,
    storefront,
    showroomSettings,
    toast,
  } = useStore();
  const [authTab, setAuthTab] = useState<'otp' | 'email' | 'register'>('otp');

  // OTP state
  const [phone, setPhone] = useState('+919820055432');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState('');
  const [otpCode, setOtpCode] = useState('');

  // Email auth state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

  const requestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ devOtp?: string }>('/api/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      });
      setOtpSent(true);
      setDevOtpHint(res.devOtp || '');
      toast('OTP generated for verification');
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ token: string; user: any }>('/api/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ phone, code: otpCode }),
      });
      loginWithToken(res.token, res.user);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const emailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ token: string; user: any }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      loginWithToken(res.token, res.user);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const register = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ token: string; user: any }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name: fullName, email, phone, password }),
      });
      loginWithToken(res.token, res.user);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const wishlistProducts = (storefront?.allProducts || []).filter((p) => wishlistIds.includes(p.id));
  const fullWaUrl = buildWishlistWhatsAppUrl(showroomSettings, wishlistItems);
  const telUrl = buildTelUrl(showroomSettings);

  if (!user) {
    return (
      <div className="container section-pad" style={{ maxWidth: 520, paddingTop: 48 }}>
        <div className="section-header" style={{ marginBottom: 24 }}>
          <span className="eyebrow centered">Patron Sign-In</span>
          <h1 className="display-title" style={{ fontSize: 42 }}>Your Showroom Account</h1>
          <p>Sign in to sync your shortlisted saree wishlist across desktop and Android APK.</p>
        </div>

        <div className="card-surface">
          <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
            <button className={`purity-pill ${authTab === 'otp' ? 'active' : ''}`} style={{ flex: 1, padding: 9 }} onClick={() => setAuthTab('otp')}>
              <Smartphone size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Phone OTP
            </button>
            <button className={`purity-pill ${authTab === 'email' ? 'active' : ''}`} style={{ flex: 1, padding: 9 }} onClick={() => setAuthTab('email')}>
              Email Login
            </button>
            <button className={`purity-pill ${authTab === 'register' ? 'active' : ''}`} style={{ flex: 1, padding: 9 }} onClick={() => setAuthTab('register')}>
              Create Account
            </button>
          </div>

          {authTab === 'otp' && (
            <form onSubmit={otpSent ? verifyOtp : requestOtp}>
              <div className="field">
                <label>Mobile Number</label>
                <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={otpSent} required />
              </div>
              {otpSent && (
                <>
                  {devOtpHint && (
                    <div style={{ padding: '9px 12px', background: 'var(--ivory-warm)', border: '1px solid var(--gold-hairline)', borderRadius: 4, fontSize: 12, marginBottom: 12 }}>
                      Dev Preview OTP: <strong className="tabular">{devOtpHint}</strong>
                    </div>
                  )}
                  <div className="field">
                    <label>6-Digit OTP</label>
                    <input className="input tabular" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} maxLength={6} required placeholder="Enter 6-digit code" />
                  </div>
                </>
              )}
              <button type="submit" className="btn btn-gold" style={{ width: '100%' }}>
                {otpSent ? 'Verify & Sign In' : 'Send One-Time Password'}
              </button>
            </form>
          )}

          {authTab === 'email' && (
            <form onSubmit={emailLogin}>
              <div className="field"><label>Email Address</label><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="meera@example.com" /></div>
              <div className="field"><label>Password</label><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
              <button type="submit" className="btn btn-gold" style={{ width: '100%' }}>Sign In</button>
            </form>
          )}

          {authTab === 'register' && (
            <form onSubmit={register}>
              <div className="field"><label>Full Name</label><input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required /></div>
              <div className="field"><label>Email</label><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
              <div className="field"><label>Phone</label><input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
              <div className="field"><label>Password (6+ chars)</label><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
              <button type="submit" className="btn btn-gold" style={{ width: '100%' }}>Create Patron Account</button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="container section-pad" style={{ paddingTop: 40 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 24 }}>
        <div>
          <span className="eyebrow">Welcome Back</span>
          <h1 className="display-title" style={{ fontSize: 42 }}>{user.name}</h1>
          <span style={{ fontSize: 13, color: 'var(--ink-muted)' }}>{user.email || user.phone}</span>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {wishlistItems.length > 0 && (
            <a
              href={fullWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp btn-sm"
              onClick={() => logAvailabilityClick({ inquiryType: 'whatsapp_check', message: `Account page wishlist inquiry (${wishlistItems.length})` })}
            >
              <MessageCircle size={13} /> Send Wishlist ({wishlistItems.length})
            </a>
          )}
          <a href={telUrl} className="btn btn-outline btn-sm"><Phone size={13} /> Call Showroom</a>
          {user.role === 'admin' && (
            <Link to="/admin" className="btn btn-gold btn-sm"><Shield size={13} /> Admin Console</Link>
          )}
          <button className="btn btn-outline btn-sm" onClick={logout}><LogOut size={13} /> Sign Out</button>
        </div>
      </div>

      <h2 className="display-title" style={{ fontSize: 32, marginBottom: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
        <Heart size={22} style={{ color: 'var(--gold-dark)' }} /> Your Saved Wishlist ({wishlistProducts.length})
      </h2>

      {wishlistProducts.length > 0 ? (
        <div className="catalog-grid">
          {wishlistProducts.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      ) : (
        <div className="card-surface" style={{ textAlign: 'center', padding: 48 }}>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 18 }}>Your showroom shortlist is empty. Browse collections and tap the heart on pieces you love.</p>
          <Link to="/collections" className="btn btn-maroon btn-sm">Browse Showroom</Link>
        </div>
      )}
    </div>
  );
}
