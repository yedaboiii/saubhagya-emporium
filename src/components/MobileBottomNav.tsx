import { Compass, Heart, Home, MessageCircle, Sparkles } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { buildGeneralWhatsAppUrl, logAvailabilityClick } from '../lib/contact';

export function MobileBottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { wishlistCount, setWishlistOpen, showroomSettings } = useStore();
  const waUrl = buildGeneralWhatsAppUrl(showroomSettings);

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      <button className={`mbn-item ${pathname === '/' ? 'active' : ''}`} onClick={() => navigate('/')}>
        <Home size={19} strokeWidth={1.6} />
        <span>Home</span>
      </button>
      <button
        className={`mbn-item ${pathname.startsWith('/collections') ? 'active' : ''}`}
        onClick={() => navigate('/collections')}
      >
        <Sparkles size={19} strokeWidth={1.6} />
        <span>Showroom</span>
      </button>
      <button
        className={`mbn-item ${pathname.startsWith('/lookbook') ? 'active' : ''}`}
        onClick={() => navigate('/lookbook')}
      >
        <Compass size={19} strokeWidth={1.6} />
        <span>Lookbook</span>
      </button>
      <button className="mbn-item" onClick={() => setWishlistOpen(true)}>
        <Heart size={19} strokeWidth={1.6} />
        <span>Wishlist</span>
        {wishlistCount > 0 && (
          <span
            className="badge-count"
            style={{ top: 4, right: 'calc(50% - 18px)', minWidth: 15, height: 15, fontSize: 9 }}
          >
            {wishlistCount}
          </span>
        )}
      </button>
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mbn-item"
        style={{ color: '#8AE2B0' }}
        onClick={() => logAvailabilityClick({ inquiryType: 'whatsapp_check', message: 'WhatsApp tapped from mobile bottom nav' })}
      >
        <MessageCircle size={19} strokeWidth={1.7} />
        <span>WhatsApp</span>
      </a>
    </nav>
  );
}
