import { INITIAL_THEMES } from '../data/seed';
import type {
  Category,
  FestivalThemeId,
  NavItem,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentSettings,
  PaymentStatus,
  Product,
  StoreSettings,
  StoreState,
  ThemeConfig,
} from '../types';
import { sanitizeImageUrl, validateImageFile } from '../utils/security';
import { getSupabaseClient } from './supabase';

// ---------------------------------------------------------------------------
// Row Mappers (Supabase snake_case <-> Frontend camelCase)
// ---------------------------------------------------------------------------

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  description: string | null;
  sort_order: number;
  is_visible: boolean;
}

interface ProductRow {
  id: string;
  title: string;
  category_id: string | null;
  price: number;
  mrp: number;
  image_url: string | null;
  image_position: string | null;
  image_filter: string | null;
  image_scale: number | null;
  description: string | null;
  fabric_care: string | null;
  variants: string[] | null;
  stock: number;
  is_active: boolean;
  created_at: string;
}

interface HeaderLinkRow {
  id: string;
  label: string;
  url_or_action: string;
  sort_order: number;
  is_visible: boolean;
}

interface OrderRow {
  id: string;
  order_code: string;
  customer_name: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  note: string | null;
  items: OrderItem[] | null;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  order_status: string;
  stock_deducted: boolean;
  created_at: string;
}

interface StoreSettingsRow {
  id: number;
  store_name: string;
  tagline: string;
  logo_url: string | null;
  whatsapp_number: string;
  support_email: string;
  store_address: string;
  footer_text: string;
  announcement_text: string;
  free_shipping_threshold: number;
  active_theme: string;
  theme_config: Record<string, ThemeConfig> | null;
  whatsapp_orders_enabled: boolean;
  razorpay_enabled: boolean;
  razorpay_key_id: string | null;
}

export function mapCategoryFromRow(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    imageUrl: sanitizeImageUrl(row.image_url ?? ''),
    description: row.description ?? '',
    visible: row.is_visible,
    order: row.sort_order,
  };
}

export function mapProductFromRow(row: ProductRow): Product {
  return {
    id: row.id,
    title: row.title,
    categoryId: row.category_id ?? '',
    price: Number(row.price) || 0,
    mrp: Number(row.mrp) || 0,
    imageUrl: sanitizeImageUrl(row.image_url ?? ''),
    imagePosition: row.image_position ?? undefined,
    imageFilter: row.image_filter ?? undefined,
    imageScale: row.image_scale ? Number(row.image_scale) : undefined,
    description: row.description ?? '',
    fabricCare: row.fabric_care ?? '',
    variants: Array.isArray(row.variants) && row.variants.length > 0 ? row.variants : ['Standard'],
    stock: Number(row.stock) || 0,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}

export function mapNavFromRow(row: HeaderLinkRow): NavItem {
  return {
    id: row.id,
    label: row.label,
    target: row.url_or_action,
    order: row.sort_order,
    visible: row.is_visible,
  };
}

export function mapOrderFromRow(row: OrderRow): Order {
  const validMethod: PaymentMethod =
    row.payment_method === 'razorpay' || row.payment_method === 'online'
      ? row.payment_method
      : 'whatsapp';
  const validPaymentStatus: PaymentStatus =
    row.payment_status === 'Paid' ||
    row.payment_status === 'Failed' ||
    row.payment_status === 'Refunded'
      ? row.payment_status
      : 'Pending';

  return {
    id: row.order_code,
    dbId: row.id,
    createdAt: row.created_at,
    customer: {
      name: row.customer_name,
      phone: row.phone,
      address: row.address,
      city: row.city,
      pincode: row.pincode,
      note: row.note ?? undefined,
    },
    items: Array.isArray(row.items) ? row.items : [],
    totalAmount: Number(row.total_amount) || 0,
    status: row.order_status as OrderStatus,
    paymentMethod: validMethod,
    paymentStatus: validPaymentStatus,
    razorpayOrderId: row.razorpay_order_id ?? undefined,
    razorpayPaymentId: row.razorpay_payment_id ?? undefined,
    stockDeducted: Boolean(row.stock_deducted),
  };
}

export interface RemoteStorefrontSnapshot {
  categories?: Category[];
  products?: Product[];
  navItems?: NavItem[];
  storeSettings?: StoreSettings;
  paymentSettings?: PaymentSettings;
  activeThemeId?: FestivalThemeId;
  themes?: Record<FestivalThemeId, ThemeConfig>;
}

export async function fetchRemoteStorefront(
  fallback: StoreState
): Promise<RemoteStorefrontSnapshot | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const [catRes, prodRes, navRes, settingsRes] = await Promise.all([
    client.from('categories').select('*').order('sort_order', { ascending: true }),
    client.from('products').select('*').order('created_at', { ascending: false }),
    client.from('header_links').select('*').order('sort_order', { ascending: true }),
    client.from('store_settings').select('*').eq('id', 1).maybeSingle(),
  ]);

  if (catRes.error && prodRes.error && navRes.error && settingsRes.error) {
    throw new Error(settingsRes.error.message || prodRes.error.message);
  }

  const snapshot: RemoteStorefrontSnapshot = {};

  if (!catRes.error && Array.isArray(catRes.data) && catRes.data.length > 0) {
    snapshot.categories = (catRes.data as CategoryRow[]).map(mapCategoryFromRow);
  }

  if (!prodRes.error && Array.isArray(prodRes.data) && prodRes.data.length > 0) {
    snapshot.products = (prodRes.data as ProductRow[]).map(mapProductFromRow);
  }

  if (!navRes.error && Array.isArray(navRes.data) && navRes.data.length > 0) {
    snapshot.navItems = (navRes.data as HeaderLinkRow[]).map(mapNavFromRow);
  }

  if (!settingsRes.error && settingsRes.data) {
    const row = settingsRes.data as StoreSettingsRow;
    const isSeedPlaceholder = row.store_name === 'YOUR STORE' && !row.whatsapp_number;
    if (!isSeedPlaceholder) {
      snapshot.storeSettings = {
        storeName: row.store_name || fallback.storeSettings.storeName,
        tagline: row.tagline || fallback.storeSettings.tagline,
        logoUrl: sanitizeImageUrl(row.logo_url ?? ''),
        whatsappNumber: row.whatsapp_number || fallback.storeSettings.whatsappNumber,
        supportEmail: row.support_email || fallback.storeSettings.supportEmail,
        defaultAnnouncementText:
          row.announcement_text || fallback.storeSettings.defaultAnnouncementText,
        freeShippingThreshold:
          Number(row.free_shipping_threshold) || fallback.storeSettings.freeShippingThreshold,
        cityLocation: row.store_address || fallback.storeSettings.cityLocation,
        footerText: row.footer_text || fallback.storeSettings.footerText,
      };
      snapshot.paymentSettings = {
        whatsappOrderEnabled: row.whatsapp_orders_enabled,
        onlinePaymentEnabled: row.razorpay_enabled,
        providerName: 'Razorpay',
        razorpayKeyId: row.razorpay_key_id ?? '',
        upiId: fallback.paymentSettings.upiId,
      };
      if (row.active_theme && row.active_theme in INITIAL_THEMES) {
        snapshot.activeThemeId = row.active_theme as FestivalThemeId;
      }
      if (row.theme_config && typeof row.theme_config === 'object') {
        snapshot.themes = {
          ...fallback.themes,
          ...(row.theme_config as Partial<Record<FestivalThemeId, ThemeConfig>>),
        };
      }
    }
  }

  return snapshot;
}

export async function fetchRemoteOrders(): Promise<Order[]> {
  const client = getSupabaseClient();
  if (!client) return [];

  const { data, error } = await client
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return ((data ?? []) as OrderRow[]).map(mapOrderFromRow);
}

// ---------------------------------------------------------------------------
// Remote CRUD Operations (no-op gracefully when Supabase is disconnected)
// ---------------------------------------------------------------------------

export async function upsertRemoteProduct(product: Product): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const { error } = await client.from('products').upsert({
    id: product.id,
    title: product.title,
    category_id: product.categoryId || null,
    price: Math.round(product.price),
    mrp: Math.round(product.mrp),
    image_url: sanitizeImageUrl(product.imageUrl),
    image_position: product.imagePosition ?? null,
    image_filter: product.imageFilter ?? null,
    image_scale: product.imageScale ?? null,
    description: product.description,
    fabric_care: product.fabricCare,
    variants: product.variants,
    stock: Math.max(0, Math.round(product.stock)),
    is_active: product.isActive ?? true,
  });
  if (error) throw error;
}

export async function deleteRemoteProduct(productId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const { error } = await client.from('products').delete().eq('id', productId);
  if (error) throw error;
}

export async function syncRemoteCategories(categories: Category[]): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const rows = categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    image_url: sanitizeImageUrl(cat.imageUrl),
    description: cat.description,
    sort_order: cat.order,
    is_visible: cat.visible,
  }));

  const { error } = await client.from('categories').upsert(rows);
  if (error) throw error;
}

export async function deleteRemoteCategory(categoryId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const { error } = await client.from('categories').delete().eq('id', categoryId);
  if (error) throw error;
}

export async function syncRemoteHeaderLinks(navItems: NavItem[]): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const rows = navItems.map((nav) => ({
    id: nav.id,
    label: nav.label,
    url_or_action: nav.target,
    sort_order: nav.order,
    is_visible: nav.visible,
  }));

  const { error } = await client.from('header_links').upsert(rows);
  if (error) throw error;
}

export async function deleteRemoteHeaderLink(navId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const { error } = await client.from('header_links').delete().eq('id', navId);
  if (error) throw error;
}

export async function saveRemoteSettings(
  storeSettings: StoreSettings,
  paymentSettings: PaymentSettings,
  activeThemeId: FestivalThemeId,
  themes: Record<FestivalThemeId, ThemeConfig>
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const { error } = await client.from('store_settings').upsert({
    id: 1,
    store_name: storeSettings.storeName,
    tagline: storeSettings.tagline,
    logo_url: sanitizeImageUrl(storeSettings.logoUrl),
    whatsapp_number: storeSettings.whatsappNumber,
    support_email: storeSettings.supportEmail,
    store_address: storeSettings.cityLocation,
    footer_text: storeSettings.footerText,
    announcement_text: storeSettings.defaultAnnouncementText,
    free_shipping_threshold: Math.round(storeSettings.freeShippingThreshold),
    active_theme: activeThemeId,
    theme_config: themes,
    whatsapp_orders_enabled: paymentSettings.whatsappOrderEnabled,
    razorpay_enabled: paymentSettings.onlinePaymentEnabled,
    razorpay_key_id: paymentSettings.razorpayKeyId,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

/**
 * Public order insert. Note: does NOT call .select() because anon RLS intentionally
 * forbids reading orders back.
 */
export async function insertRemoteOrder(order: Order): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const { error } = await client.from('orders').insert({
    order_code: order.id,
    customer_name: order.customer.name,
    phone: order.customer.phone,
    address: order.customer.address,
    city: order.customer.city,
    pincode: order.customer.pincode,
    note: order.customer.note ?? '',
    items: order.items,
    total_amount: Math.round(order.totalAmount),
    payment_method: order.paymentMethod,
    payment_status: 'Pending',
    order_status: 'Pending Confirmation',
    stock_deducted: false,
  });

  if (error) throw error;
}

export async function transitionRemoteOrderStatus(
  order: Order,
  nextStatus: OrderStatus
): Promise<Order | null> {
  const client = getSupabaseClient();
  if (!client || !order.dbId) return null;

  if (nextStatus === 'Confirmed' && !order.stockDeducted) {
    const { data, error } = await client.rpc('confirm_order_and_deduct_stock', {
      p_order_id: order.dbId,
    });
    if (error) throw error;
    return data ? mapOrderFromRow(data as OrderRow) : null;
  }

  if (nextStatus === 'Cancelled' && order.stockDeducted) {
    const { data, error } = await client.rpc('cancel_order_and_restore_stock', {
      p_order_id: order.dbId,
    });
    if (error) throw error;
    return data ? mapOrderFromRow(data as OrderRow) : null;
  }

  const { data, error } = await client
    .from('orders')
    .update({ order_status: nextStatus })
    .eq('id', order.dbId)
    .select()
    .single();
  if (error) throw error;
  return data ? mapOrderFromRow(data as OrderRow) : null;
}

// ---------------------------------------------------------------------------
// Direct Image Upload (Supabase Storage bucket `store-assets` OR local base64)
// ---------------------------------------------------------------------------

function compressImageToDataUrl(file: File, maxWidth = 1200, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Unexpected file reader result.'));
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputType, quality));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadStoreImage(
  file: File,
  folder: 'products' | 'categories' | 'branding'
): Promise<{ url: string; mode: 'supabase' | 'local' }> {
  const validation = validateImageFile(file);
  if (!validation.ok) {
    throw new Error(validation.error || 'Invalid image file.');
  }

  const client = getSupabaseClient();
  if (client) {
    const extRaw = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
    const safeExt = /^(jpe?g|png|webp|gif)$/.test(extRaw) ? extRaw : 'jpg';
    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
    const objectPath = `${folder}/${uniqueName}`;

    const { error: uploadError } = await client.storage
      .from('store-assets')
      .upload(objectPath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      throw new Error(`Upload failed: ${uploadError.message}`);
    }

    const { data } = client.storage.from('store-assets').getPublicUrl(objectPath);
    if (!data?.publicUrl) {
      throw new Error('Could not retrieve public URL for uploaded image.');
    }

    return { url: data.publicUrl, mode: 'supabase' };
  }

  const compressedUrl = await compressImageToDataUrl(file);
  return { url: compressedUrl, mode: 'local' };
}
