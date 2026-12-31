import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, getToken, setToken } from '../lib/api';
import { DEFAULT_SHOWROOM_SETTINGS } from '../lib/contact';
import { calculateClientBreakdown } from '../lib/pricing';
import type {
  MakingRule,
  MetalRate,
  Product,
  ShowroomSettings,
  StorefrontPayload,
  User,
  WishlistSelection,
} from '../types';

interface ToastMessage {
  id: string;
  text: string;
  tone?: 'gold' | 'error' | 'maroon';
}

interface AppointmentModalState {
  open: boolean;
  productSlug?: string;
  inquiryType?: 'video_call' | 'showroom' | 'bridal' | 'custom';
}

interface StoreContextValue {
  storefront: StorefrontPayload | null;
  loading: boolean;
  error: string | null;
  refreshStorefront: () => Promise<void>;
  rates: Record<string, MetalRate>;
  makingRules: MakingRule[];
  showroomSettings: ShowroomSettings;
  wishlistItems: WishlistSelection[];
  wishlistIds: string[];
  wishlistOpen: boolean;
  setWishlistOpen: (v: boolean) => void;
  saveToWishlist: (
    product: Product,
    opts?: { purity?: string; metalTone?: string; size?: string; openDrawer?: boolean }
  ) => void;
  removeFromWishlist: (keyOrProductId: string) => void;
  toggleWishlist: (product: Product, opts?: { purity?: string; metalTone?: string; size?: string; openDrawer?: boolean }) => Promise<void>;
  clearWishlist: () => void;
  wishlistCount: number;
  user: User | null;
  authReady: boolean;
  loginWithToken: (token: string, user: User) => void;
  logout: () => void;
  appointment: AppointmentModalState;
  openAppointment: (opts?: { productSlug?: string; inquiryType?: 'video_call' | 'showroom' | 'bridal' | 'custom' }) => void;
  closeAppointment: () => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  toast: (text: string, tone?: 'gold' | 'error' | 'maroon') => void;
  toasts: ToastMessage[];
}

const StoreContext = createContext<StoreContextValue | null>(null);
const WISH_KEY = 'saubhagya_showroom_wishlist_v2';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [storefront, setStorefront] = useState<StorefrontPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [wishlistItems, setWishlistItems] = useState<WishlistSelection[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(WISH_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [wishlistOpen, setWishlistOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [appointment, setAppointment] = useState<AppointmentModalState>({ open: false });
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((text: string, tone: 'gold' | 'error' | 'maroon' = 'gold') => {
    const id = `${Date.now()}_${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const refreshStorefront = useCallback(async () => {
    try {
      setError(null);
      const data = await apiFetch<StorefrontPayload>('/api/storefront');
      setStorefront(data);
    } catch (err: any) {
      setError(err.message || 'Unable to load showroom catalog');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStorefront();
  }, [refreshStorefront]);

  // Restore auth session
  useEffect(() => {
    const token = getToken();
    if (!token) {
      setAuthReady(true);
      return;
    }
    apiFetch<{ user: User }>('/api/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {
        setToken(null);
        setUser(null);
      })
      .finally(() => setAuthReady(true));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(WISH_KEY, JSON.stringify(wishlistItems));
    } catch {
      // ignore storage errors
    }
  }, [wishlistItems]);

  const rates = storefront?.rates || {};
  const makingRules = storefront?.makingRules || [];
  const showroomSettings = storefront?.showroomSettings || DEFAULT_SHOWROOM_SETTINGS;

  const wishlistIds = Array.from(new Set(wishlistItems.map((w) => w.productId)));

  const buildSelection = useCallback(
    (product: Product, opts?: { purity?: string; metalTone?: string; size?: string }): WishlistSelection => {
      const purity = opts?.purity || product.defaultPurity;
      const metalTone = opts?.metalTone || product.metalTones[0] || 'Yellow';
      const size = opts?.size || product.sizes[0] || 'Standard';
      const key = `${product.id}|${purity}|${metalTone}|${size}`;
      const breakdown =
        Object.keys(rates).length > 0
          ? calculateClientBreakdown(product, purity, metalTone, size, rates, makingRules)
          : product.priceBreakdown;

      return {
        key,
        productId: product.id,
        slug: product.slug,
        sku: product.sku,
        name: product.name,
        image: product.images[0] || '/images/hero-velvet.jpg',
        purity,
        metalTone,
        size,
        huidCode: product.huidCode,
        stock: product.stock,
        breakdown,
      };
    },
    [rates, makingRules]
  );

  const saveToWishlist = useCallback(
    (
      product: Product,
      opts?: { purity?: string; metalTone?: string; size?: string; openDrawer?: boolean }
    ) => {
      const selection = buildSelection(product, opts);
      setWishlistItems((prev) => {
        const exists = prev.some((i) => i.key === selection.key);
        if (exists) return prev;
        return [selection, ...prev];
      });
      if (user) {
        apiFetch('/api/wishlist/toggle', {
          method: 'POST',
          body: JSON.stringify({ productId: product.id }),
        }).catch(() => {});
      }
      toast(`Saved "${product.name}" to your Wishlist`);
      if (opts?.openDrawer) setWishlistOpen(true);
    },
    [buildSelection, user, toast]
  );

  const removeFromWishlist = useCallback((keyOrProductId: string) => {
    setWishlistItems((prev) =>
      prev.filter((i) => i.key !== keyOrProductId && i.productId !== keyOrProductId)
    );
    toast('Removed from Wishlist', 'maroon');
  }, [toast]);

  const toggleWishlist = useCallback(
    async (
      product: Product,
      opts?: { purity?: string; metalTone?: string; size?: string; openDrawer?: boolean }
    ) => {
      const isSaved = wishlistItems.some((i) => i.productId === product.id);
      if (isSaved) {
        setWishlistItems((prev) => prev.filter((i) => i.productId !== product.id));
        if (user) {
          apiFetch('/api/wishlist/toggle', {
            method: 'POST',
            body: JSON.stringify({ productId: product.id }),
          }).catch(() => {});
        }
        toast('Removed from Wishlist', 'maroon');
      } else {
        saveToWishlist(product, opts);
      }
    },
    [wishlistItems, user, saveToWishlist, toast]
  );

  const clearWishlist = useCallback(() => setWishlistItems([]), []);

  const loginWithToken = useCallback(
    (token: string, u: User) => {
      setToken(token);
      setUser(u);
      toast(`Welcome, ${u.name.split(' ')[0]}`);
    },
    [toast]
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    toast('Signed out securely', 'maroon');
  }, [toast]);

  return (
    <StoreContext.Provider
      value={{
        storefront,
        loading,
        error,
        refreshStorefront,
        rates,
        makingRules,
        showroomSettings,
        wishlistItems,
        wishlistIds,
        wishlistOpen,
        setWishlistOpen,
        saveToWishlist,
        removeFromWishlist,
        toggleWishlist,
        clearWishlist,
        wishlistCount: wishlistItems.length,
        user,
        authReady,
        loginWithToken,
        logout,
        appointment,
        openAppointment: (opts) => setAppointment({ open: true, ...opts }),
        closeAppointment: () => setAppointment({ open: false }),
        searchOpen,
        setSearchOpen,
        toast,
        toasts,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
