import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type {
  Category,
  CustomerDetails,
  FestivalThemeId,
  NavItem,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  StoreState,
  ThemeConfig,
} from './types';
import {
  applyOrderStatusTransition,
  clampCartQuantity,
  filterProducts,
  generateOrderId,
} from './utils/commerce';
import { isAdminRoute } from './utils/security';
import { loadStoreState, resetStoreState, saveStoreState } from './services/storage';
import { getSupabaseClient, isSupabaseConfigured } from './services/supabase';
import {
  deleteRemoteCategory,
  deleteRemoteHeaderLink,
  deleteRemoteProduct,
  fetchRemoteOrders,
  fetchRemoteStorefront,
  insertRemoteOrder,
  saveRemoteSettings,
  syncRemoteCategories,
  syncRemoteHeaderLinks,
  transitionRemoteOrderStatus,
  upsertRemoteProduct,
} from './services/dataService';
import { StorefrontHeader } from './components/StorefrontHeader';
import { StorefrontHero } from './components/StorefrontHero';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { WishlistModal } from './components/WishlistModal';
import { CheckoutModal } from './components/CheckoutModal';
import { StorefrontFooter } from './components/StorefrontFooter';
import { ResilientImage } from './components/ResilientImage';
import { AdminPasscodeGate } from './components/AdminPasscodeGate';
import { AdminLayout, type AdminTabId } from './components/admin/AdminLayout';
import { DashboardTab } from './components/admin/DashboardTab';
import { OrdersTab } from './components/admin/OrdersTab';
import { ProductsTab } from './components/admin/ProductsTab';
import { ThemesTab } from './components/admin/ThemesTab';
import { NavigationCategoriesTab } from './components/admin/NavigationCategoriesTab';
import { SettingsTab } from './components/admin/SettingsTab';
import { IntegrationsTab } from './components/admin/IntegrationsTab';

export default function App() {
  const [store, setStore] = useState<StoreState>(() => loadStoreState());
  const [view, setView] = useState<'storefront' | 'admin'>(() =>
    typeof window !== 'undefined' && isAdminRoute(window.location.pathname, window.location.hash)
      ? 'admin'
      : 'storefront'
  );
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminTab, setAdminTab] = useState<AdminTabId>('dashboard');
  const [isSupabaseLive, setIsSupabaseLive] = useState<boolean>(() => isSupabaseConfigured());

  // Storefront UI state
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [priceRange, setPriceRange] = useState<'all' | 'under-1500' | '1500-2500' | 'above-2500'>('all');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [checkoutItems, setCheckoutItems] = useState<OrderItem[] | null>(null);
  const [checkoutFromCart, setCheckoutFromCart] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const collectionRef = useRef<HTMLElement | null>(null);

  const openHiddenAdmin = useCallback(() => {
    setView('admin');
    if (typeof window !== 'undefined' && !isAdminRoute(window.location.pathname, window.location.hash)) {
      window.location.hash = '#/admin';
    }
  }, []);

  const exitAdminToStorefront = useCallback(() => {
    setView('storefront');
    if (typeof window !== 'undefined') {
      if (window.location.pathname.toLowerCase().startsWith('/admin')) {
        window.history.pushState(null, '', '/');
      } else if (window.location.hash.toLowerCase().startsWith('#/admin')) {
        window.history.pushState(null, '', window.location.pathname + window.location.search);
      }
    }
  }, []);

  // Hidden Admin Access: URL routes (/admin & #/admin) + Ctrl/Cmd + Shift + A
  useEffect(() => {
    const syncFromUrl = () => {
      setView(isAdminRoute(window.location.pathname, window.location.hash) ? 'admin' : 'storefront');
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        openHiddenAdmin();
      }
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openHiddenAdmin]);

  // Dynamic white-label browser <title>
  useEffect(() => {
    const name = store.storeSettings.storeName.trim();
    const tagline = store.storeSettings.tagline.trim();
    document.title = tagline ? `${name} — ${tagline}` : name || 'Storefront';
  }, [store.storeSettings.storeName, store.storeSettings.tagline]);

  // Hydrate public storefront data from Supabase when configured
  const hydrateFromSupabase = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) {
      setIsSupabaseLive(false);
      return;
    }
    try {
      const snapshot = await fetchRemoteStorefront(loadStoreState());
      setIsSupabaseLive(true);
      if (snapshot) {
        setStore((prev) => ({
          ...prev,
          categories: snapshot.categories ?? prev.categories,
          products: snapshot.products ?? prev.products,
          navItems: snapshot.navItems ?? prev.navItems,
          storeSettings: snapshot.storeSettings ?? prev.storeSettings,
          paymentSettings: snapshot.paymentSettings ?? prev.paymentSettings,
          activeThemeId: snapshot.activeThemeId ?? prev.activeThemeId,
          themes: snapshot.themes ?? prev.themes,
        }));
      }
    } catch {
      setIsSupabaseLive(false);
    }
  }, []);

  useEffect(() => {
    void hydrateFromSupabase();
  }, [hydrateFromSupabase]);

  // Track persistent Supabase Auth session
  useEffect(() => {
    if (!isSupabaseLive) return;
    const client = getSupabaseClient();
    if (!client) return;

    client.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        setAdminUnlocked(true);
        setAdminEmail(data.session.user.email ?? '');
      }
    });

    const { data: authSub } = client.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setAdminUnlocked(true);
        setAdminEmail(session.user.email ?? '');
      } else {
        setAdminUnlocked(false);
        setAdminEmail('');
      }
    });

    return () => {
      authSub.subscription.unsubscribe();
    };
  }, [isSupabaseLive]);

  // Fetch orders once Admin is authenticated with Supabase
  useEffect(() => {
    if (!adminUnlocked || !isSupabaseLive) return;
    fetchRemoteOrders()
      .then((remoteOrders) => {
        setStore((prev) => ({ ...prev, orders: remoteOrders }));
      })
      .catch(() => {
        // Keep current orders if table is empty or unreachable
      });
  }, [adminUnlocked, isSupabaseLive]);

  // Persist to localStorage on every state update
  useEffect(() => {
    saveStoreState(store);
  }, [store]);

  // Apply active theme palette CSS custom properties
  const activeTheme = store.themes[store.activeThemeId] || store.themes.classic;
  useEffect(() => {
    const root = document.documentElement;
    const p = activeTheme.palette;
    root.style.setProperty('--tb-bg', p.bg);
    root.style.setProperty('--tb-surface', p.surface);
    root.style.setProperty('--tb-surface-alt', p.surfaceAlt);
    root.style.setProperty('--tb-primary', p.primary);
    root.style.setProperty('--tb-primary-hover', p.primaryHover);
    root.style.setProperty('--tb-primary-contrast', p.primaryContrast);
    root.style.setProperty('--tb-accent', p.accent);
    root.style.setProperty('--tb-accent-soft', p.accentSoft);
    root.style.setProperty('--tb-text', p.text);
    root.style.setProperty('--tb-text-muted', p.textMuted);
    root.style.setProperty('--tb-border', p.border);
    root.style.setProperty('--tb-banner-bg', p.bannerBg);
    root.style.setProperty('--tb-banner-text', p.bannerText);
    root.style.setProperty('--tb-badge-bg', p.badgeBg);
    root.style.setProperty('--tb-badge-text', p.badgeText);
  }, [activeTheme]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  };

  const categoryMap = useMemo(
    () => new Map(store.categories.map((c) => [c.id, c.name])),
    [store.categories]
  );

  const visibleCategories = useMemo(
    () => [...store.categories].filter((c) => c.visible).sort((a, b) => a.order - b.order),
    [store.categories]
  );

  const filteredProducts = useMemo(
    () =>
      filterProducts(store.products, {
        categoryId: selectedCategory,
        search: searchQuery,
        priceRange,
      }),
    [store.products, selectedCategory, searchQuery, priceRange]
  );

  const totalCartItems = store.cart.reduce((sum, item) => sum + item.quantity, 0);
  const pendingOrdersCount = store.orders.filter(
    (o) => o.status === 'Pending Confirmation'
  ).length;
  const lowStockCount = store.products.filter((p) => p.stock <= 5).length;

  const announcementText =
    store.activeThemeId === 'classic'
      ? store.storeSettings.defaultAnnouncementText || activeTheme.announcementText
      : activeTheme.announcementText;

  // Cart Handlers
  const addToCart = (product: Product, variant?: string, qty = 1) => {
    if (product.stock <= 0) return;
    const chosenVariant = variant || product.variants[0] || 'Standard';
    setStore((prev) => {
      const idx = prev.cart.findIndex(
        (item) => item.productId === product.id && item.variant === chosenVariant
      );
      if (idx >= 0) {
        const nextQty = clampCartQuantity(prev.cart[idx].quantity + qty, product.stock);
        const nextCart = [...prev.cart];
        nextCart[idx] = { ...nextCart[idx], quantity: nextQty };
        return { ...prev, cart: nextCart };
      }
      return {
        ...prev,
        cart: [
          ...prev.cart,
          {
            productId: product.id,
            variant: chosenVariant,
            quantity: clampCartQuantity(qty, product.stock),
          },
        ],
      };
    });
    showToast(`Added ${product.title} (${chosenVariant}) to bag`);
  };

  const updateCartQty = (productId: string, variant: string, nextQty: number) => {
    const product = store.products.find((p) => p.id === productId);
    if (!product) return;
    const clamped = clampCartQuantity(nextQty, product.stock);
    setStore((prev) => ({
      ...prev,
      cart: prev.cart.map((item) =>
        item.productId === productId && item.variant === variant
          ? { ...item, quantity: clamped }
          : item
      ),
    }));
  };

  const removeCartItem = (productId: string, variant: string) => {
    setStore((prev) => ({
      ...prev,
      cart: prev.cart.filter(
        (item) => !(item.productId === productId && item.variant === variant)
      ),
    }));
  };

  const toggleWishlist = (productId: string) => {
    setStore((prev) => {
      const exists = prev.wishlist.includes(productId);
      return {
        ...prev,
        wishlist: exists
          ? prev.wishlist.filter((id) => id !== productId)
          : [...prev.wishlist, productId],
      };
    });
  };

  const startBuyNow = (product: Product, variant?: string, quantity = 1) => {
    if (product.stock <= 0) return;
    setCheckoutFromCart(false);
    setCheckoutItems([
      {
        productId: product.id,
        title: product.title,
        categoryId: product.categoryId,
        variant: variant || product.variants[0] || 'Standard',
        quantity: clampCartQuantity(quantity, product.stock),
        price: product.price,
      },
    ]);
  };

  const startCartCheckout = () => {
    const items: OrderItem[] = store.cart
      .map((ci) => {
        const product = store.products.find((p) => p.id === ci.productId);
        if (!product) return null;
        return {
          productId: product.id,
          title: product.title,
          categoryId: product.categoryId,
          variant: ci.variant,
          quantity: ci.quantity,
          price: product.price,
        };
      })
      .filter((i): i is OrderItem => i !== null);

    if (items.length === 0) return;
    setCartOpen(false);
    setCheckoutFromCart(true);
    setCheckoutItems(items);
  };

  const handlePlaceOrder = async (
    customer: CustomerDetails,
    paymentMethod: PaymentMethod
  ): Promise<Order> => {
    const items = checkoutItems || [];
    const totalAmount = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const newOrder: Order = {
      id: generateOrderId(store.orders),
      createdAt: new Date().toISOString(),
      customer,
      items,
      totalAmount,
      status: 'Pending Confirmation',
      paymentMethod,
      paymentStatus: 'Pending',
      stockDeducted: false,
    };

    if (isSupabaseLive) {
      await insertRemoteOrder(newOrder);
    }

    setStore((prev) => ({
      ...prev,
      orders: [newOrder, ...prev.orders],
      cart: checkoutFromCart ? [] : prev.cart,
    }));

    return newOrder;
  };

  const handleMarkOrderPaid = (
    orderCode: string,
    razorpayOrderId: string,
    razorpayPaymentId: string
  ) => {
    setStore((prev) => {
      const target = prev.orders.find((o) => o.id === orderCode);
      if (!target) return prev;
      const result = applyOrderStatusTransition(target, 'Confirmed', prev.products);
      return {
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderCode
            ? {
                ...result.order,
                paymentStatus: 'Paid',
                razorpayOrderId,
                razorpayPaymentId,
              }
            : o
        ),
        products: result.products,
      };
    });
  };

  const scrollToCollection = () => {
    collectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleNavClick = (item: NavItem) => {
    if (item.target.startsWith('cat:')) {
      const catId = item.target.slice(4);
      setSelectedCategory(catId);
      scrollToCollection();
      return;
    }
    if (item.target === '#top') {
      setSelectedCategory('all');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.querySelector(item.target);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      scrollToCollection();
    }
  };

  // Admin Handlers
  const handleUpdateOrderStatus = (orderId: string, nextStatus: OrderStatus) => {
    const targetOrder = store.orders.find((o) => o.id === orderId);
    if (!targetOrder) return;

    if (isSupabaseLive && targetOrder.dbId) {
      transitionRemoteOrderStatus(targetOrder, nextStatus)
        .then((updated) => {
          if (updated) {
            void hydrateFromSupabase();
            void fetchRemoteOrders().then((list) =>
              setStore((prev) => ({ ...prev, orders: list }))
            );
            showToast(`Order ${orderId} updated to ${nextStatus}`);
          }
        })
        .catch((err) => {
          showToast(err instanceof Error ? err.message : 'Failed to update order status');
        });
      return;
    }

    setStore((prev) => {
      const target = prev.orders.find((o) => o.id === orderId);
      if (!target) return prev;
      const result = applyOrderStatusTransition(target, nextStatus, prev.products);
      const changedCount = Object.keys(result.stockChangedBy).length;
      if (changedCount > 0) {
        showToast(
          nextStatus === 'Cancelled'
            ? `Order ${orderId} cancelled · stock restored`
            : `Order ${orderId} set to ${nextStatus} · stock updated`
        );
      } else {
        showToast(`Order ${orderId} updated to ${nextStatus}`);
      }
      return {
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? result.order : o)),
        products: result.products,
      };
    });
  };

  const handleSaveProduct = (product: Product) => {
    setStore((prev) => {
      const exists = prev.products.some((p) => p.id === product.id);
      return {
        ...prev,
        products: exists
          ? prev.products.map((p) => (p.id === product.id ? product : p))
          : [product, ...prev.products],
      };
    });
    if (isSupabaseLive) {
      upsertRemoteProduct(product).catch((err) =>
        showToast(err instanceof Error ? err.message : 'Failed to sync product')
      );
    }
    showToast(`Saved "${product.title}"`);
  };

  const handleDeleteProduct = (productId: string) => {
    setStore((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== productId),
      cart: prev.cart.filter((c) => c.productId !== productId),
      wishlist: prev.wishlist.filter((id) => id !== productId),
    }));
    if (isSupabaseLive) {
      deleteRemoteProduct(productId).catch((err) =>
        showToast(err instanceof Error ? err.message : 'Failed to delete product')
      );
    }
    showToast('Product removed');
  };

  const handleAdjustStock = (productId: string, delta: number) => {
    let updatedProduct: Product | null = null;
    setStore((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        if (p.id !== productId) return p;
        updatedProduct = { ...p, stock: Math.max(0, p.stock + delta) };
        return updatedProduct;
      }),
    }));
    if (isSupabaseLive && updatedProduct) {
      upsertRemoteProduct(updatedProduct).catch(() => {});
    }
  };

  const persistSettingsRemote = (nextState: StoreState) => {
    if (!isSupabaseLive) return;
    saveRemoteSettings(
      nextState.storeSettings,
      nextState.paymentSettings,
      nextState.activeThemeId,
      nextState.themes
    ).catch(() => {});
  };

  const handleSelectTheme = (id: FestivalThemeId) => {
    setStore((prev) => {
      const next = { ...prev, activeThemeId: id };
      persistSettingsRemote(next);
      return next;
    });
    showToast(`Switched storefront theme to ${store.themes[id].name}`);
  };

  const handleUpdateTheme = (id: FestivalThemeId, patch: Partial<ThemeConfig>) => {
    setStore((prev) => {
      const next = {
        ...prev,
        themes: {
          ...prev.themes,
          [id]: { ...prev.themes[id], ...patch },
        },
      };
      persistSettingsRemote(next);
      return next;
    });
  };

  const handleSaveNavItems = (items: NavItem[]) => {
    const removed = store.navItems.filter((oldItem) => !items.some((n) => n.id === oldItem.id));
    setStore((prev) => ({ ...prev, navItems: items }));
    if (isSupabaseLive) {
      if (items.length > 0) syncRemoteHeaderLinks(items).catch(() => {});
      for (const r of removed) deleteRemoteHeaderLink(r.id).catch(() => {});
    }
  };

  const handleSaveCategories = (items: Category[]) => {
    const removed = store.categories.filter((oldItem) => !items.some((c) => c.id === oldItem.id));
    setStore((prev) => ({ ...prev, categories: items }));
    if (isSupabaseLive) {
      if (items.length > 0) syncRemoteCategories(items).catch(() => {});
      for (const r of removed) deleteRemoteCategory(r.id).catch(() => {});
    }
  };

  const handleResetDemoData = () => {
    const fresh = resetStoreState();
    setStore(fresh);
    setSelectedCategory('all');
    setSearchQuery('');
    setPriceRange('all');
    showToast('Sample data restored to defaults');
  };

  const handleAdminLogout = async () => {
    if (isSupabaseLive) {
      const client = getSupabaseClient();
      if (client) {
        await client.auth.signOut().catch(() => {});
      }
    }
    setAdminUnlocked(false);
    setAdminEmail('');
  };

  // Admin View
  if (view === 'admin') {
    if (!adminUnlocked) {
      return (
        <AdminPasscodeGate
          storeName={store.storeSettings.storeName}
          isSupabaseLive={isSupabaseLive}
          onSuccess={(email) => {
            setAdminEmail(email);
            setAdminUnlocked(true);
          }}
          onBack={exitAdminToStorefront}
        />
      );
    }

    return (
      <>
        <AdminLayout
          storeName={store.storeSettings.storeName}
          activeTab={adminTab}
          pendingOrdersCount={pendingOrdersCount}
          lowStockCount={lowStockCount}
          isSupabaseLive={isSupabaseLive}
          adminEmail={adminEmail}
          onSelectTab={setAdminTab}
          onBackToStore={exitAdminToStorefront}
          onLogout={handleAdminLogout}
        >
          {adminTab === 'dashboard' && (
            <DashboardTab
              orders={store.orders}
              products={store.products}
              categories={store.categories}
              onNavigateTab={(t) => setAdminTab(t)}
            />
          )}
          {adminTab === 'orders' && (
            <OrdersTab
              orders={store.orders}
              storeName={store.storeSettings.storeName}
              onUpdateStatus={handleUpdateOrderStatus}
            />
          )}
          {adminTab === 'products' && (
            <ProductsTab
              products={store.products}
              categories={store.categories}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
              onAdjustStock={handleAdjustStock}
            />
          )}
          {adminTab === 'themes' && (
            <ThemesTab
              activeThemeId={store.activeThemeId}
              themes={store.themes}
              onSelectTheme={handleSelectTheme}
              onUpdateTheme={handleUpdateTheme}
            />
          )}
          {adminTab === 'navigation' && (
            <NavigationCategoriesTab
              navItems={store.navItems}
              categories={store.categories}
              onSaveNavItems={handleSaveNavItems}
              onSaveCategories={handleSaveCategories}
            />
          )}
          {adminTab === 'settings' && (
            <SettingsTab
              storeSettings={store.storeSettings}
              isSupabaseLive={isSupabaseLive}
              onUpdateStoreSettings={(patch) =>
                setStore((prev) => {
                  const next = {
                    ...prev,
                    storeSettings: { ...prev.storeSettings, ...patch },
                  };
                  persistSettingsRemote(next);
                  return next;
                })
              }
              onOpenIntegrations={() => setAdminTab('integrations')}
              onResetDemoData={handleResetDemoData}
            />
          )}
          {adminTab === 'integrations' && (
            <IntegrationsTab
              paymentSettings={store.paymentSettings}
              isSupabaseLive={isSupabaseLive}
              onUpdatePaymentSettings={(patch) =>
                setStore((prev) => {
                  const next = {
                    ...prev,
                    paymentSettings: { ...prev.paymentSettings, ...patch },
                  };
                  persistSettingsRemote(next);
                  return next;
                })
              }
              onConnectionChanged={(connected) => {
                setIsSupabaseLive(connected);
                if (connected) {
                  void hydrateFromSupabase();
                }
              }}
            />
          )}
        </AdminLayout>

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 px-4 py-2.5 text-xs font-medium rounded-sm bg-[#1F1F1F] text-white shadow-lg"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  // Customer Storefront View
  return (
    <div
      className="min-h-screen flex flex-col theme-surface"
      style={{
        backgroundColor: 'var(--tb-bg)',
        color: 'var(--tb-text)',
      }}
      data-theme={store.activeThemeId}
    >
      <StorefrontHeader
        storeName={store.storeSettings.storeName}
        logoUrl={store.storeSettings.logoUrl}
        announcementText={announcementText}
        activeThemeId={store.activeThemeId}
        navItems={store.navItems}
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (q.trim()) scrollToCollection();
        }}
        wishlistCount={store.wishlist.length}
        cartCount={totalCartItems}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onNavClick={handleNavClick}
        onLogoClick={() => {
          setSelectedCategory('all');
          setSearchQuery('');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <main className="flex-1">
        <StorefrontHero theme={activeTheme} onExploreClick={scrollToCollection} />

        {/* Shop by Category */}
        <section
          id="categories"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20"
        >
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <p
                className="text-xs tracking-[0.14em] uppercase"
                style={{ color: 'var(--tb-text-muted)' }}
              >
                Curated Textiles
              </p>
              <h2
                className="mt-1 font-serif-display text-2xl sm:text-3xl font-medium"
                style={{ color: 'var(--tb-text)' }}
              >
                Shop by Category
              </h2>
            </div>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="text-xs font-medium underline underline-offset-4 cursor-pointer"
                style={{ color: 'var(--tb-primary)' }}
              >
                Show All
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
            {visibleCategories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(active ? 'all' : cat.id);
                    scrollToCollection();
                  }}
                  className="group text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <div
                    className={`aspect-[4/4.6] rounded-sm overflow-hidden border transition-all ${
                      active ? 'ring-2 ring-offset-2' : ''
                    }`}
                    style={{
                      borderColor: active ? 'var(--tb-primary)' : 'var(--tb-border)',
                      backgroundColor: 'var(--tb-surface-alt)',
                    }}
                  >
                    <ResilientImage
                      src={cat.imageUrl}
                      alt={cat.name}
                      fallbackTitle={cat.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <p
                    className="mt-2.5 font-serif-display text-[15px] font-medium"
                    style={{
                      color: active ? 'var(--tb-primary)' : 'var(--tb-text)',
                    }}
                  >
                    {cat.name}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Product Catalog */}
        <section
          id="collection"
          ref={collectionRef}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20 scroll-mt-24"
        >
          <div
            className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-8 border-b"
            style={{ borderColor: 'var(--tb-border)' }}
          >
            <div>
              <p
                className="text-xs tracking-[0.14em] uppercase"
                style={{ color: 'var(--tb-text-muted)' }}
              >
                {selectedCategory === 'all'
                  ? 'Small-Batch Collection'
                  : categoryMap.get(selectedCategory) || 'Collection'}
              </p>
              <h2
                className="mt-1 font-serif-display text-2xl sm:text-3xl font-medium"
                style={{ color: 'var(--tb-text)' }}
              >
                {searchQuery.trim()
                  ? `Search: "${searchQuery.trim()}"`
                  : selectedCategory === 'all'
                  ? 'All Hand-Block Prints'
                  : categoryMap.get(selectedCategory)}
              </h2>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--tb-text-muted)' }}>
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <label htmlFor="price-filter" className="sr-only">
                  Filter by price
                </label>
                <select
                  id="price-filter"
                  value={priceRange}
                  onChange={(e) =>
                    setPriceRange(
                      e.target.value as 'all' | 'under-1500' | '1500-2500' | 'above-2500'
                    )
                  }
                  className="px-3 py-2 text-xs font-medium rounded-sm border focus:outline-none cursor-pointer"
                  style={{
                    backgroundColor: 'var(--tb-surface)',
                    borderColor: 'var(--tb-border)',
                    color: 'var(--tb-text)',
                  }}
                >
                  <option value="all">All Prices</option>
                  <option value="under-1500">Under ₹1,500</option>
                  <option value="1500-2500">₹1,500 – ₹2,500</option>
                  <option value="above-2500">Above ₹2,500</option>
                </select>
              </div>

              {(selectedCategory !== 'all' || priceRange !== 'all' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setPriceRange('all');
                    setSearchQuery('');
                  }}
                  className="text-xs font-medium underline underline-offset-4 cursor-pointer"
                  style={{ color: 'var(--tb-primary)' }}
                >
                  Clear filters
                </button>
              )}

              <span
                className="text-xs tabular-nums"
                style={{ color: 'var(--tb-text-muted)' }}
              >
                {filteredProducts.length} pieces
              </span>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div
              className="py-16 text-center rounded-sm border"
              style={{
                backgroundColor: 'var(--tb-surface)',
                borderColor: 'var(--tb-border)',
              }}
            >
              <p className="font-serif-display text-xl" style={{ color: 'var(--tb-text)' }}>
                No matching pieces found
              </p>
              <p className="mt-1.5 text-sm" style={{ color: 'var(--tb-text-muted)' }}>
                Try clearing your category or price filter to view the full collection.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setPriceRange('all');
                  setSearchQuery('');
                }}
                className="mt-5 px-5 py-2.5 text-xs font-medium rounded-sm cursor-pointer"
                style={{
                  backgroundColor: 'var(--tb-primary)',
                  color: 'var(--tb-primary-contrast)',
                }}
              >
                View All Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  categoryName={categoryMap.get(product.categoryId) || 'Artisanal'}
                  isWishlisted={store.wishlist.includes(product.id)}
                  onToggleWishlist={toggleWishlist}
                  onOpenDetail={(p) => setActiveProduct(p)}
                  onQuickAdd={(p) => addToCart(p, p.variants[0], 1)}
                  onBuyNow={(p) => startBuyNow(p, p.variants[0], 1)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Craft Story Section */}
        <section
          id="craft"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24 scroll-mt-24"
        >
          <div
            className="grid grid-cols-1 lg:grid-cols-12 rounded-sm overflow-hidden border items-stretch"
            style={{
              backgroundColor: 'var(--tb-surface)',
              borderColor: 'var(--tb-border)',
            }}
          >
            <div className="lg:col-span-6 min-h-[280px] lg:min-h-[380px] bg-[#F2EDE6]">
              <ResilientImage
                src={store.themes.classic.heroImageUrl}
                alt="Hand-block printed bedding in sunlit Jaipur interior"
                objectPosition="38% 58%"
                fallbackTitle="The Jaipur Print Atelier"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-6 p-8 sm:p-12 lg:p-14 flex flex-col justify-center">
              <p
                className="text-xs tracking-[0.16em] uppercase"
                style={{ color: 'var(--tb-accent)' }}
              >
                The Jaipur Atelier
              </p>
              <h2
                className="mt-2 font-serif-display text-2xl sm:text-3xl font-medium text-balance leading-snug"
                style={{ color: 'var(--tb-text)' }}
              >
                Slow-printed on breathable cotton, meant to soften with every season.
              </h2>
              <p
                className="mt-4 text-sm sm:text-[15px] leading-relaxed"
                style={{ color: 'var(--tb-text-muted)' }}
              >
                Every {store.storeSettings.storeName} bedsheet, dohar, and table runner passes through
                carved sheesham and teak wood blocks dipped in small-batch pigment
                trays. Subtle variations in impression are the quiet signature of
                real human hands at work in Sanganer and Bagru.
              </p>
              <div
                className="mt-6 pt-6 border-t grid grid-cols-3 gap-4 text-xs"
                style={{ borderColor: 'var(--tb-border)' }}
              >
                <div>
                  <span className="block font-serif-display text-xl font-medium tabular-nums" style={{ color: 'var(--tb-primary)' }}>
                    220 TC
                  </span>
                  <span style={{ color: 'var(--tb-text-muted)' }}>Long-staple cotton</span>
                </div>
                <div>
                  <span className="block font-serif-display text-xl font-medium tabular-nums" style={{ color: 'var(--tb-primary)' }}>
                    100%
                  </span>
                  <span style={{ color: 'var(--tb-text-muted)' }}>Hand-block printed</span>
                </div>
                <div>
                  <span className="block font-serif-display text-xl font-medium" style={{ color: 'var(--tb-primary)' }}>
                    Jaipur
                  </span>
                  <span style={{ color: 'var(--tb-text-muted)' }}>Direct from studio</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <StorefrontFooter
        storeSettings={store.storeSettings}
        categories={store.categories}
        onSelectCategory={(catId) => {
          setSelectedCategory(catId);
          scrollToCollection();
        }}
        onSecretAdminTrigger={openHiddenAdmin}
      />

      {/* Modals & Drawers */}
      <ProductDetailModal
        product={activeProduct}
        categoryName={activeProduct ? categoryMap.get(activeProduct.categoryId) || 'Artisanal' : ''}
        isWishlisted={activeProduct ? store.wishlist.includes(activeProduct.id) : false}
        onClose={() => setActiveProduct(null)}
        onToggleWishlist={toggleWishlist}
        onAddToCart={(p, variant, qty) => addToCart(p, variant, qty)}
        onBuyNow={(p, variant, qty) => startBuyNow(p, variant, qty)}
      />

      <CartDrawer
        open={cartOpen}
        cart={store.cart}
        products={store.products}
        freeShippingThreshold={store.storeSettings.freeShippingThreshold}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onProceedToCheckout={startCartCheckout}
      />

      <WishlistModal
        open={wishlistOpen}
        wishlistIds={store.wishlist}
        products={store.products}
        onClose={() => setWishlistOpen(false)}
        onRemove={toggleWishlist}
        onMoveToCart={(p) => {
          addToCart(p, p.variants[0], 1);
          setWishlistOpen(false);
          setCartOpen(true);
        }}
        onOpenDetail={(p) => setActiveProduct(p)}
      />

      <CheckoutModal
        open={checkoutItems !== null}
        items={checkoutItems || []}
        storeSettings={store.storeSettings}
        paymentSettings={store.paymentSettings}
        onClose={() => setCheckoutItems(null)}
        onPlaceOrder={handlePlaceOrder}
        onMarkOrderPaid={handleMarkOrderPaid}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 text-xs font-medium rounded-sm shadow-lg"
          style={{
            backgroundColor: 'var(--tb-primary)',
            color: 'var(--tb-primary-contrast)',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
