import { createSeedState } from '../data/seed';
import type { StoreState } from '../types';

const STORAGE_KEY = 'touch_block_store_v1';

/**
 * Modular localStorage repository adapter.
 * Designed so Firestore or Supabase can replace these three methods later
 * without changing UI components.
 */
export function loadStoreState(): StoreState {
  const fallback = createSeedState();
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoreState>;

    const parsedPayment = (parsed.paymentSettings ?? {}) as Record<string, unknown>;
    const razorpayKeyId =
      typeof parsedPayment.razorpayKeyId === 'string'
        ? parsedPayment.razorpayKeyId
        : typeof parsedPayment.apiKeyId === 'string'
        ? parsedPayment.apiKeyId
        : fallback.paymentSettings.razorpayKeyId;

    // Merge defensively against fallback seed so newly added fields remain intact
    return {
      ...fallback,
      ...parsed,
      themes: {
        ...fallback.themes,
        ...(parsed.themes ?? {}),
      },
      storeSettings: {
        ...fallback.storeSettings,
        ...(parsed.storeSettings ?? {}),
      },
      paymentSettings: {
        whatsappOrderEnabled:
          typeof parsedPayment.whatsappOrderEnabled === 'boolean'
            ? parsedPayment.whatsappOrderEnabled
            : fallback.paymentSettings.whatsappOrderEnabled,
        onlinePaymentEnabled:
          typeof parsedPayment.onlinePaymentEnabled === 'boolean'
            ? parsedPayment.onlinePaymentEnabled
            : fallback.paymentSettings.onlinePaymentEnabled,
        providerName:
          typeof parsedPayment.providerName === 'string'
            ? parsedPayment.providerName
            : fallback.paymentSettings.providerName,
        razorpayKeyId,
        upiId:
          typeof parsedPayment.upiId === 'string'
            ? parsedPayment.upiId
            : fallback.paymentSettings.upiId,
      },
      products: Array.isArray(parsed.products) ? parsed.products : fallback.products,
      categories: Array.isArray(parsed.categories) ? parsed.categories : fallback.categories,
      navItems: Array.isArray(parsed.navItems) ? parsed.navItems : fallback.navItems,
      orders: Array.isArray(parsed.orders) ? parsed.orders : fallback.orders,
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : fallback.wishlist,
      cart: Array.isArray(parsed.cart) ? parsed.cart : fallback.cart,
    };
  } catch {
    return fallback;
  }
}

export function saveStoreState(state: StoreState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetStoreState(): StoreState {
  const fresh = createSeedState();
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage quota errors
    }
  }
  return fresh;
}
