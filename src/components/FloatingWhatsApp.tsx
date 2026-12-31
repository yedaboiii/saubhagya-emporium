import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildGeneralWhatsAppUrl, buildWishlistWhatsAppUrl, logAvailabilityClick } from '../lib/contact';

export function FloatingWhatsApp() {
  const { showroomSettings, wishlistItems } = useStore();
  const url =
    wishlistItems.length > 0
      ? buildWishlistWhatsAppUrl(showroomSettings, wishlistItems)
      : buildGeneralWhatsAppUrl(showroomSettings);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="floating-wa-btn"
      aria-label="Ask showroom availability on WhatsApp"
      onClick={() =>
        logAvailabilityClick({
          inquiryType: 'whatsapp_check',
          productSlug: wishlistItems[0]?.slug || '',
          message:
            wishlistItems.length > 0
              ? `Floating WhatsApp tap with ${wishlistItems.length} wishlist item(s)`
              : 'Floating WhatsApp concierge tap',
        })
      }
    >
      <MessageCircle size={20} strokeWidth={2} />
      <span>{wishlistItems.length > 0 ? `Ask (${wishlistItems.length})` : 'WhatsApp'}</span>
    </a>
  );
}
