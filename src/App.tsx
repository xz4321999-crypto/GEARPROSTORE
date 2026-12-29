/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { CartDrawer } from './components/CartDrawer';
import { CartToastItem, CartToastStack } from './components/CartToast';
import {
  ChristmasSnowBackground,
  ChristmasTopGarland,
} from './components/ChristmasSnowBackground';
import { Footer } from './components/Footer';
import { IntroSplash } from './components/IntroSplash';
import { Navbar } from './components/Navbar';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { ProductModal } from './components/ProductModal';
import {
  YOUTUBE_PLAYLIST,
  YouTubeMusicPlayer,
  YouTubeMusicPlayerHandle,
} from './components/YouTubeMusicPlayer';
import { CHRISTMAS_SNOW_THEME_ENABLED } from './config/seasonalTheme';
import { PRODUCTS } from './data/catalog';
import { AllBestsellersPage } from './pages/AllBestsellersPage';
import { CatalogPage } from './pages/CatalogPage';
import { CategoriesBrandsPage } from './pages/CategoriesBrandsPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { LimitedEditionPage } from './pages/LimitedEditionPage';
import { PromotionsPage } from './pages/PromotionsPage';
import { TrackingPage } from './pages/TrackingPage';
import {
  AdminSyncStatus,
  CartItem,
  CategoryId,
  CreateOrderPayload,
  OrderReceipt,
  PageId,
  Product,
} from './types';
import { SevenGroupId } from './utils/productTypes';

const CART_STORAGE_KEY = 'gear_pro_store_cart_v1';
const EPHEMERAL_ORDERS_STORAGE_KEY = 'gear_pro_ephemeral_history_v2';
const DEVICE_TOKEN_STORAGE_KEY = 'gear_pro_device_token_v1';

function readStoredDeviceToken(): string | null {
  try {
    return localStorage.getItem(DEVICE_TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

function writeStoredDeviceToken(token: string): void {
  try {
    localStorage.setItem(DEVICE_TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota errors
  }
}

interface ScopedEphemeralCache {
  clientIpMasked: string;
  orders: OrderReceipt[];
}

function readEphemeralOrderCache(expectedIpMasked: string): OrderReceipt[] {
  try {
    const raw = localStorage.getItem(EPHEMERAL_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ScopedEphemeralCache | null;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.clientIpMasked !== expectedIpMasked ||
      !Array.isArray(parsed.orders)
    ) {
      return [];
    }
    return parsed.orders;
  } catch {
    return [];
  }
}

function writeEphemeralOrderCache(clientIpMasked: string, orders: OrderReceipt[]): void {
  try {
    const payload: ScopedEphemeralCache = {
      clientIpMasked,
      orders: orders.slice(0, 50),
    };
    localStorage.setItem(EPHEMERAL_ORDERS_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>(PageId.Home);
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>(CategoryId.All);
  const [selectedBestsellerGroup, setSelectedBestsellerGroup] = useState<'ALL' | SevenGroupId>('ALL');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<OrderReceipt[]>([]);
  const [ordersLoading, setOrdersLoading] = useState<boolean>(true);
  const [clientIpMasked, setClientIpMasked] = useState<string | null>(null);
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [musicVolume, setMusicVolume] = useState(70);
  const [activeTrackIndex, setActiveTrackIndex] = useState(0);
  const [toasts, setToasts] = useState<CartToastItem[]>([]);
  const toastTimersRef = useRef<Record<string, number>>({});
  const musicPlayerRef = useRef<YouTubeMusicPlayerHandle>(null);
  const deviceTokenRef = useRef<string | null>(readStoredDeviceToken());
  const isEphemeralRef = useRef<boolean>(false);
  const ipMaskedRef = useRef<string | null>(null);

  const buildApiHeaders = useCallback((includeJson = false): Record<string, string> => {
    const headers: Record<string, string> = {
      'X-Requested-With': 'XMLHttpRequest',
    };
    if (deviceTokenRef.current) {
      headers.Authorization = `Bearer ${deviceTokenRef.current}`;
    }
    if (includeJson) {
      headers['Content-Type'] = 'application/json';
    }
    return headers;
  }, []);

  const safeReadJson = useCallback(async <T,>(response: Response): Promise<T | null> => {
    try {
      const text = await response.text();
      if (!text) return null;
      return JSON.parse(text) as T;
    } catch {
      return null;
    }
  }, []);

  const fetchOrders = useCallback(async (options?: { silent?: boolean }) => {
    const silent = Boolean(options?.silent);
    if (!silent) {
      setOrdersLoading(true);
    }
    try {
      const response = await fetch('/api/orders', {
        method: 'GET',
        credentials: 'include',
        headers: buildApiHeaders(false),
      });
      if (!response.ok) return;
      const data = await safeReadJson<{
        orders?: OrderReceipt[];
        deviceToken?: string;
        clientIpMasked?: string;
        ephemeral?: boolean;
      }>(response);
      if (!data) return;
      if (typeof data.deviceToken === 'string') {
        deviceTokenRef.current = data.deviceToken;
        writeStoredDeviceToken(data.deviceToken);
      }
      const resolvedIp = typeof data.clientIpMasked === 'string' ? data.clientIpMasked : null;
      if (resolvedIp) {
        ipMaskedRef.current = resolvedIp;
        setClientIpMasked(resolvedIp);
      }
      isEphemeralRef.current = Boolean(data.ephemeral);

      if (Array.isArray(data.orders)) {
        const incoming = data.orders;
        if (data.ephemeral && resolvedIp) {
          const cached = readEphemeralOrderCache(resolvedIp);
          setOrders((prev) => {
            const byId = new Map<string, OrderReceipt>();
            for (const o of incoming) byId.set(o.orderId, o);
            for (const o of prev) {
              if (!byId.has(o.orderId)) byId.set(o.orderId, o);
            }
            for (const o of cached) {
              if (!byId.has(o.orderId)) byId.set(o.orderId, o);
            }
            const merged = Array.from(byId.values());
            writeEphemeralOrderCache(resolvedIp, merged);
            return merged;
          });
        } else {
          setOrders(incoming);
        }
      }
    } catch {
      // Ignore transient network errors
    } finally {
      if (!silent) {
        setOrdersLoading(false);
      }
    }
  }, [buildApiHeaders, safeReadJson]);

  useEffect(() => {
    document.documentElement.classList.toggle(
      'theme-christmas-snow',
      CHRISTMAS_SNOW_THEME_ENABLED
    );
    return () => {
      document.documentElement.classList.remove('theme-christmas-snow');
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.removeItem('gear_pro_store_orders_v1');
    } catch {
      // Ignore storage errors
    }
    void fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (activePage !== PageId.Tracking) return;
    void fetchOrders();

    const interval = window.setInterval(() => {
      void fetchOrders({ silent: true });
    }, 5000);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void fetchOrders({ silent: true });
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [activePage, fetchOrders]);

  useEffect(() => {
    const CANCELLED_RETENTION_MS = 10_000;
    const now = Date.now();
    const customerCancelledOrders = orders.filter(
      (o) =>
        (o.status === 'cancelled' || o.shippingStage === 'cancelled') &&
        o.cancelledBy !== 'admin'
    );
    if (customerCancelledOrders.length === 0) return;

    const hasExpired = customerCancelledOrders.some(
      (o) => typeof o.cancelledAtMs !== 'number' || now - o.cancelledAtMs >= CANCELLED_RETENTION_MS
    );
    if (hasExpired) {
      setOrders((prev) => {
        const currentNow = Date.now();
        const next = prev.filter((o) => {
          const isCancelled = o.status === 'cancelled' || o.shippingStage === 'cancelled';
          if (!isCancelled || o.cancelledBy === 'admin') return true;
          return typeof o.cancelledAtMs === 'number' && currentNow - o.cancelledAtMs < CANCELLED_RETENTION_MS;
        });
        if (isEphemeralRef.current && ipMaskedRef.current) {
          writeEphemeralOrderCache(ipMaskedRef.current, next);
        }
        return next;
      });
      return;
    }

    const nextExpiryMs = customerCancelledOrders.reduce((minWait, o) => {
      const remaining = Math.max(50, (o.cancelledAtMs as number) + CANCELLED_RETENTION_MS - now);
      return Math.min(minWait, remaining);
    }, CANCELLED_RETENTION_MS);

    const timer = window.setTimeout(() => {
      setOrders((prev) => {
        const currentNow = Date.now();
        const next = prev.filter((o) => {
          const isCancelled = o.status === 'cancelled' || o.shippingStage === 'cancelled';
          if (!isCancelled || o.cancelledBy === 'admin') return true;
          return typeof o.cancelledAtMs === 'number' && currentNow - o.cancelledAtMs < CANCELLED_RETENTION_MS;
        });
        if (isEphemeralRef.current && ipMaskedRef.current) {
          writeEphemeralOrderCache(ipMaskedRef.current, next);
        }
        return next;
      });
    }, nextExpiryMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [orders]);

  const handleToggleMusic = useCallback(() => {
    if (isMusicPlaying) {
      musicPlayerRef.current?.pause();
      setIsMusicPlaying(false);
    } else {
      musicPlayerRef.current?.play(activeTrackIndex);
      setIsMusicPlaying(true);
    }
  }, [isMusicPlaying, activeTrackIndex]);

  const handleSelectTrack = useCallback((index: number) => {
    setActiveTrackIndex(index);
    setIsMusicPlaying(true);
    musicPlayerRef.current?.selectTrack(index);
  }, []);

  const handleNextTrack = useCallback(() => {
    const nextIndex = (activeTrackIndex + 1) % YOUTUBE_PLAYLIST.length;
    handleSelectTrack(nextIndex);
  }, [activeTrackIndex, handleSelectTrack]);

  const handleChangeMusicVolume = useCallback((delta: number) => {
    setMusicVolume((prev) => {
      const next = Math.max(0, Math.min(100, prev + delta));
      musicPlayerRef.current?.setVolume(next);
      return next;
    });
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current[id];
    if (timer !== undefined) {
      window.clearTimeout(timer);
      delete toastTimersRef.current[id];
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      Object.values(timers).forEach((timerId) => window.clearTimeout(timerId));
    };
  }, []);

  useEffect(() => {
    if (!showIntro) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [showIntro]);

  useEffect(() => {
    const clearPersistedCart = () => {
      try {
        localStorage.removeItem(CART_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    };

    const resetCartOnExit = () => {
      clearPersistedCart();
      setCart([]);
      setCartOpen(false);
      setToasts([]);
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        resetCartOnExit();
      }
    };

    clearPersistedCart();
    window.addEventListener('pagehide', resetCartOnExit);
    window.addEventListener('beforeunload', resetCartOnExit);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      window.removeEventListener('pagehide', resetCartOnExit);
      window.removeEventListener('beforeunload', resetCartOnExit);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);

  const handleAddToCart = (product: Product, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });

    const toastId = `${product.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => {
      const next = [...prev, { id: toastId, product, quantity }];
      if (next.length > 3) {
        const dropped = next.slice(0, next.length - 3);
        dropped.forEach((item) => {
          const t = toastTimersRef.current[item.id];
          if (t !== undefined) {
            window.clearTimeout(t);
            delete toastTimersRef.current[item.id];
          }
        });
        return next.slice(-3);
      }
      return next;
    });

    toastTimersRef.current[toastId] = window.setTimeout(() => {
      dismissToast(toastId);
    }, 3500);
  };

  const handleAddItemsToCart = (items: CartItem[]) => {
    items.forEach((item) => handleAddToCart(item.product, item.quantity));
    setCartOpen(true);
  };

  const handleAddBundle = () => {
    const mouse = PRODUCTS.find((p) => p.id === 'logitech-g-pro-x-superlight-2');
    const keyboard = PRODUCTS.find((p) => p.id === 'keychron-k2-max');
    if (mouse) handleAddToCart(mouse, 1);
    if (keyboard) handleAddToCart(keyboard, 1);
    setCartOpen(true);
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleBrowseCategory = (cat: CategoryId) => {
    setSelectedCategory(cat);
    setActivePage(PageId.Catalog);
    setTimeout(() => {
      const el = document.getElementById('catalog-browser');
      el?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  const handleSelectBestsellerGroup = (group: 'ALL' | SevenGroupId) => {
    setSelectedBestsellerGroup(group);
    setActivePage(PageId.Bestsellers);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitOrder = async (payload: CreateOrderPayload): Promise<OrderReceipt> => {
    const response = await fetch('/api/orders', {
      method: 'POST',
      credentials: 'include',
      headers: buildApiHeaders(true),
      body: JSON.stringify(payload),
    });

    const data = await safeReadJson<{
      order?: OrderReceipt;
      deviceToken?: string;
      clientIpMasked?: string;
      adminSync?: AdminSyncStatus;
      ephemeral?: boolean;
      error?: string;
    }>(response);

    if (!response.ok || !data?.order) {
      throw new Error(
        data?.error ||
          `ไม่สามารถบันทึกคำสั่งซื้อได้ (เซิร์ฟเวอร์ตอบกลับสถานะ ${response.status})`
      );
    }

    if (typeof data.deviceToken === 'string') {
      deviceTokenRef.current = data.deviceToken;
      writeStoredDeviceToken(data.deviceToken);
    }
    const resolvedIp =
      typeof data.clientIpMasked === 'string' ? data.clientIpMasked : ipMaskedRef.current;
    if (resolvedIp) {
      ipMaskedRef.current = resolvedIp;
      setClientIpMasked(resolvedIp);
    }
    if (typeof data.ephemeral === 'boolean') {
      isEphemeralRef.current = data.ephemeral;
    }

    const createdOrder: OrderReceipt = {
      ...data.order,
      ...(data.adminSync ? { adminSync: data.adminSync } : {}),
    };
    setOrders((prev) => {
      const next = [createdOrder, ...prev.filter((o) => o.orderId !== createdOrder.orderId)];
      if (isEphemeralRef.current && resolvedIp) {
        writeEphemeralOrderCache(resolvedIp, next);
      }
      return next;
    });
    setHighlightedOrderId(createdOrder.orderId);
    return createdOrder;
  };

  const handleRetryAdminSync = async (
    order: OrderReceipt,
    pdfAttachment?: { base64: string; fileName: string }
  ): Promise<AdminSyncStatus> => {
    const response = await fetch(
      `/api/orders/${encodeURIComponent(order.orderId)}/sync-admin`,
      {
        method: 'POST',
        credentials: 'include',
        headers: buildApiHeaders(true),
        body: JSON.stringify({
          order,
          ...(pdfAttachment
            ? {
                receiptPdfBase64: pdfAttachment.base64,
                receiptPdfFileName: pdfAttachment.fileName,
              }
            : {}),
        }),
      }
    );
    const data = await safeReadJson<{ adminSync?: AdminSyncStatus; error?: string }>(response);
    const syncResult: AdminSyncStatus = data?.adminSync || {
      attempted: true,
      synced: false,
      statusCode: response.status,
      error:
        data?.error ||
        `ไม่สามารถส่งข้อมูลเข้าเว็บแอดมินได้ (เซิร์ฟเวอร์ตอบกลับสถานะ ${response.status})`,
    };
    setOrders((prev) => {
      const next = prev.map((item) =>
        item.orderId === order.orderId ? { ...item, adminSync: syncResult } : item
      );
      if (isEphemeralRef.current && ipMaskedRef.current) {
        writeEphemeralOrderCache(ipMaskedRef.current, next);
      }
      return next;
    });
    return syncResult;
  };

  const handleCancelOrder = async (orderId: string, reason: string) => {
    const currentOrder = orders.find((o) => o.orderId === orderId);
    const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
      method: 'PATCH',
      credentials: 'include',
      headers: buildApiHeaders(true),
      body: JSON.stringify({ reason, ...(currentOrder ? { order: currentOrder } : {}) }),
    });
    const data = await safeReadJson<{ order?: OrderReceipt; error?: string }>(response);
    if (!response.ok || !data?.order) {
      throw new Error(
        data?.error ||
          `ไม่สามารถยกเลิกคำสั่งซื้อได้ (เซิร์ฟเวอร์ตอบกลับสถานะ ${response.status})`
      );
    }
    const updated: OrderReceipt = {
      ...data.order,
      cancelledBy: data.order.cancelledBy || 'customer',
      cancelledAtMs:
        typeof data.order.cancelledAtMs === 'number' ? data.order.cancelledAtMs : Date.now(),
    };
    setOrders((prev) => {
      const next = prev.map((order) => (order.orderId === orderId ? updated : order));
      if (isEphemeralRef.current && ipMaskedRef.current) {
        writeEphemeralOrderCache(ipMaskedRef.current, next);
      }
      return next;
    });
  };

  const handleAdvanceShippingStage = async (orderId: string) => {
    const currentOrder = orders.find((o) => o.orderId === orderId);
    const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}/advance`, {
      method: 'PATCH',
      credentials: 'include',
      headers: buildApiHeaders(true),
      body: JSON.stringify(currentOrder ? { order: currentOrder } : {}),
    });
    const data = await safeReadJson<{ order?: OrderReceipt; error?: string }>(response);
    if (!response.ok || !data?.order) {
      throw new Error(
        data?.error ||
          `ไม่สามารถอัปเดตสถานะการจัดส่งได้ (เซิร์ฟเวอร์ตอบกลับสถานะ ${response.status})`
      );
    }
    const updated = data.order;
    setOrders((prev) => {
      const next = prev.map((order) => (order.orderId === orderId ? updated : order));
      if (isEphemeralRef.current && ipMaskedRef.current) {
        writeEphemeralOrderCache(ipMaskedRef.current, next);
      }
      return next;
    });
  };

  const handleViewTracking = (orderId: string) => {
    setHighlightedOrderId(orderId);
    setActivePage(PageId.Tracking);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="relative flex min-h-screen flex-col bg-[var(--page-canvas-primary)] text-white">
      {CHRISTMAS_SNOW_THEME_ENABLED && <ChristmasSnowBackground />}

      <Navbar
        activePage={activePage}
        onNavigate={setActivePage}
        selectedBestsellerGroup={selectedBestsellerGroup}
        onSelectBestsellerGroup={handleSelectBestsellerGroup}
        cartCount={totalCartCount}
        onOpenCart={() => setCartOpen(true)}
        isMusicPlaying={isMusicPlaying}
        onToggleMusic={handleToggleMusic}
        musicVolume={musicVolume}
        onChangeMusicVolume={handleChangeMusicVolume}
        activeTrackIndex={activeTrackIndex}
        onSelectTrack={handleSelectTrack}
        onNextTrack={handleNextTrack}
      />

      <main className="relative z-10 flex-1">
        {CHRISTMAS_SNOW_THEME_ENABLED && <ChristmasTopGarland />}
        {activePage === PageId.Home && (
          <HomePage
            onNavigate={(page) => {
              setActivePage(page);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBrowseCategory={handleBrowseCategory}
            onSelectProduct={setModalProduct}
            onAddToCart={handleAddToCart}
            onAddItemsToCart={handleAddItemsToCart}
            onOpenPrivacyPolicy={() => setPrivacyOpen(true)}
          />
        )}

        {activePage === PageId.Catalog && (
          <CatalogPage
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            onAddToCart={handleAddToCart}
            onSelectProduct={setModalProduct}
            onNavigate={setActivePage}
          />
        )}

        {activePage === PageId.Bestsellers && (
          <AllBestsellersPage
            selectedGroup={selectedBestsellerGroup}
            onSelectGroup={setSelectedBestsellerGroup}
            onAddToCart={handleAddToCart}
            onSelectProduct={setModalProduct}
          />
        )}

        {activePage === PageId.LimitedEdition && (
          <LimitedEditionPage
            onAddToCart={handleAddToCart}
            onBuyNow={(product) => {
              handleAddToCart(product, 1);
              setActivePage(PageId.Checkout);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigate={(page) => {
              setActivePage(page);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activePage === PageId.CategoriesBrands && (
          <CategoriesBrandsPage
            initialCategory={
              selectedCategory === CategoryId.All
                ? CategoryId.MiceAndPads
                : selectedCategory
            }
            onAddToCart={handleAddToCart}
            onSelectProduct={setModalProduct}
            onNavigate={setActivePage}
          />
        )}

        {activePage === PageId.Promotions && (
          <PromotionsPage
            onAddBundle={handleAddBundle}
            onAddToCart={handleAddToCart}
            onBrowseCategory={handleBrowseCategory}
            onNavigate={setActivePage}
          />
        )}

        {activePage === PageId.Checkout && (
          <CheckoutPage
            cart={cart}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onAddToCart={handleAddToCart}
            onClearCart={handleClearCart}
            onNavigate={setActivePage}
            onSubmitOrder={handleSubmitOrder}
            onRetryAdminSync={handleRetryAdminSync}
            onCancelOrder={handleCancelOrder}
            onViewTracking={handleViewTracking}
          />
        )}

        {activePage === PageId.Tracking && (
          <TrackingPage
            orders={orders}
            isLoading={ordersLoading}
            clientIpMasked={clientIpMasked}
            highlightedOrderId={highlightedOrderId}
            onAdvanceShippingStage={handleAdvanceShippingStage}
            onCancelOrder={handleCancelOrder}
            onReorderItems={(items) => {
              handleAddItemsToCart(items);
            }}
            onNavigate={(page) => {
              setActivePage(page);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activePage === PageId.Contact && <ContactPage />}
      </main>

      <Footer
        onNavigate={setActivePage}
        onOpenPrivacyPolicy={() => setPrivacyOpen(true)}
      />

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onGoToCheckout={() => setActivePage(PageId.Checkout)}
        onNavigate={setActivePage}
      />

      <ProductModal
        product={modalProduct}
        onClose={() => setModalProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <PrivacyPolicyModal
        isOpen={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
      />

      <AnimatePresence>
        {showIntro && <IntroSplash onEnter={() => setShowIntro(false)} />}
      </AnimatePresence>

      <CartToastStack
        toasts={toasts}
        onDismiss={dismissToast}
        onOpenCart={() => setCartOpen(true)}
      />

      <YouTubeMusicPlayer
        ref={musicPlayerRef}
        activeTrackIndex={activeTrackIndex}
        volume={musicVolume}
        onTrackChange={setActiveTrackIndex}
      />
    </div>
  );
}
