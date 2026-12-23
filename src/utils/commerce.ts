import type {
  Category,
  CustomerDetails,
  Order,
  OrderStatus,
  Product,
} from '../types';

export const REVENUE_STATUSES: ReadonlySet<OrderStatus> = new Set<OrderStatus>([
  'Confirmed',
  'Shipped',
  'Delivered',
]);

export const STOCK_DEDUCT_STATUSES: ReadonlySet<OrderStatus> = new Set<OrderStatus>([
  'Confirmed',
  'Shipped',
  'Delivered',
]);

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function calculateDiscountPercent(price: number, mrp: number): number {
  if (!Number.isFinite(price) || !Number.isFinite(mrp) || mrp <= 0 || price >= mrp) {
    return 0;
  }
  return Math.round(((mrp - price) / mrp) * 100);
}

export function generateOrderId(existingOrders: Order[]): string {
  let maxNum = 1000;
  for (const order of existingOrders) {
    const match = /^TB-(\d+)$/.exec(order.id);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return `TB-${maxNum + 1}`;
}

export function clampCartQuantity(desiredQty: number, stock: number): number {
  if (stock <= 0) return 0;
  const intQty = Math.floor(desiredQty);
  if (intQty < 1) return 1;
  return Math.min(intQty, stock);
}

export function sanitizePhoneDigits(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

export function buildWhatsAppOrderMessage(order: Order, storeName: string): string {
  const isOnline = order.paymentMethod === 'online' || order.paymentMethod === 'razorpay';
  const isPaid = order.paymentStatus === 'Paid';
  const lines: string[] = [
    isPaid
      ? `Namaste ${storeName}! I have completed my online payment. Here is my order receipt:`
      : `Namaste ${storeName}! I would like to place an order.`,
    ``,
    `Order ID: ${order.id}`,
    `Status: ${order.status}`,
    `Payment Status: ${order.paymentStatus ?? (isPaid ? 'Paid' : 'Pending')}`,
  ];

  if (order.razorpayPaymentId) {
    lines.push(`Payment Ref: ${order.razorpayPaymentId}`);
  }

  lines.push(``, `Items:`);

  for (const item of order.items) {
    lines.push(
      `- ${item.title} (${item.variant}) x ${item.quantity} = ${formatINR(
        item.price * item.quantity
      )}`
    );
  }

  lines.push(
    ``,
    `Total Amount: ${formatINR(order.totalAmount)}`,
    `Payment Mode: ${
      isOnline ? 'Online Payment (Razorpay / UPI)' : 'Order via WhatsApp'
    }`,
    ``,
    `Delivery Details:`,
    `Name: ${order.customer.name}`,
    `Phone: ${order.customer.phone}`,
    `Address: ${order.customer.address}, ${order.customer.city} - ${order.customer.pincode}`
  );

  if (order.customer.note && order.customer.note.trim()) {
    lines.push(`Note: ${order.customer.note.trim()}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(businessNumber: string, message: string): string {
  const digits = sanitizePhoneDigits(businessNumber) || '919829012345';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildCustomerWhatsAppUrl(order: Order, storeName: string): string {
  const raw = sanitizePhoneDigits(order.customer.phone);
  const fullNumber = raw.length === 10 ? `91${raw}` : raw;
  const msg = `Namaste ${order.customer.name}, greetings from ${storeName}! Regarding your order ${order.id} (${formatINR(
    order.totalAmount
  )}) — current status: ${order.status}. Please let us know if you need any assistance.`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(msg)}`;
}

export interface TransitionResult {
  order: Order;
  products: Product[];
  stockChangedBy: Record<string, number>;
}

/**
 * Transitions an order to a new status while keeping product stock strictly consistent.
 * - Moving into Confirmed / Shipped / Delivered deducts stock once (when !stockDeducted).
 * - Moving to Cancelled (or back to Pending Confirmation) restores stock if already deducted.
 */
export function applyOrderStatusTransition(
  order: Order,
  nextStatus: OrderStatus,
  products: Product[]
): TransitionResult {
  const shouldDeduct = STOCK_DEDUCT_STATUSES.has(nextStatus);
  const stockChangedBy: Record<string, number> = {};

  if (shouldDeduct && !order.stockDeducted) {
    const qtyByProduct = new Map<string, number>();
    for (const item of order.items) {
      qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.quantity);
    }

    const updatedProducts = products.map((product) => {
      const deductQty = qtyByProduct.get(product.id);
      if (!deductQty) return product;
      const nextStock = Math.max(0, product.stock - deductQty);
      stockChangedBy[product.id] = nextStock - product.stock;
      return { ...product, stock: nextStock };
    });

    return {
      order: { ...order, status: nextStatus, stockDeducted: true },
      products: updatedProducts,
      stockChangedBy,
    };
  }

  if (!shouldDeduct && order.stockDeducted) {
    const qtyByProduct = new Map<string, number>();
    for (const item of order.items) {
      qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.quantity);
    }

    const updatedProducts = products.map((product) => {
      const restoreQty = qtyByProduct.get(product.id);
      if (!restoreQty) return product;
      const nextStock = product.stock + restoreQty;
      stockChangedBy[product.id] = nextStock - product.stock;
      return { ...product, stock: nextStock };
    });

    return {
      order: { ...order, status: nextStatus, stockDeducted: false },
      products: updatedProducts,
      stockChangedBy,
    };
  }

  return {
    order: { ...order, status: nextStatus },
    products,
    stockChangedBy,
  };
}

export interface SalesMetrics {
  confirmedRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  confirmedOrDeliveredOrders: number;
  lowStockProducts: Product[];
  outOfStockProducts: Product[];
  dailyRevenue: Array<{ label: string; revenue: number; orders: number }>;
  monthlyRevenue: Array<{ label: string; revenue: number; orders: number }>;
  categoryRevenue: Array<{ name: string; revenue: number; units: number }>;
}

export function computeSalesMetrics(
  orders: Order[],
  products: Product[],
  categories: Category[]
): SalesMetrics {
  let confirmedRevenue = 0;
  let pendingOrders = 0;
  let confirmedOrDeliveredOrders = 0;

  const dailyMap = new Map<string, { label: string; revenue: number; orders: number; sortKey: string }>();
  const monthlyMap = new Map<string, { label: string; revenue: number; orders: number; sortKey: string }>();
  const categoryMap = new Map<string, { name: string; revenue: number; units: number }>();

  for (const cat of categories) {
    categoryMap.set(cat.id, { name: cat.name, revenue: 0, units: 0 });
  }

  const productCategoryLookup = new Map<string, string>();
  for (const p of products) {
    productCategoryLookup.set(p.id, p.categoryId);
  }

  for (const order of orders) {
    if (order.status === 'Pending Confirmation') {
      pendingOrders += 1;
    }

    if (REVENUE_STATUSES.has(order.status)) {
      confirmedRevenue += order.totalAmount;
      confirmedOrDeliveredOrders += 1;

      const d = new Date(order.createdAt);
      if (!Number.isNaN(d.getTime())) {
        const dayKey = d.toISOString().slice(0, 10);
        const dayLabel = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        const existingDay = dailyMap.get(dayKey);
        if (existingDay) {
          existingDay.revenue += order.totalAmount;
          existingDay.orders += 1;
        } else {
          dailyMap.set(dayKey, { label: dayLabel, revenue: order.totalAmount, orders: 1, sortKey: dayKey });
        }

        const monthKey = d.toISOString().slice(0, 7);
        const monthLabel = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
        const existingMonth = monthlyMap.get(monthKey);
        if (existingMonth) {
          existingMonth.revenue += order.totalAmount;
          existingMonth.orders += 1;
        } else {
          monthlyMap.set(monthKey, {
            label: monthLabel,
            revenue: order.totalAmount,
            orders: 1,
            sortKey: monthKey,
          });
        }
      }

      for (const item of order.items) {
        const catId = item.categoryId || productCategoryLookup.get(item.productId) || 'other';
        const existingCat = categoryMap.get(catId);
        if (existingCat) {
          existingCat.revenue += item.price * item.quantity;
          existingCat.units += item.quantity;
        } else {
          categoryMap.set(catId, {
            name: 'Other',
            revenue: item.price * item.quantity,
            units: item.quantity,
          });
        }
      }
    }
  }

  const lowStockProducts = products.filter((p) => p.stock > 0 && p.stock <= 5);
  const outOfStockProducts = products.filter((p) => p.stock === 0);

  const dailyRevenue = Array.from(dailyMap.values())
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .map(({ label, revenue, orders: count }) => ({ label, revenue, orders: count }));

  const monthlyRevenue = Array.from(monthlyMap.values())
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .map(({ label, revenue, orders: count }) => ({ label, revenue, orders: count }));

  const categoryRevenue = Array.from(categoryMap.values())
    .filter((c) => c.revenue > 0 || categories.some((cat) => cat.name === c.name))
    .sort((a, b) => b.revenue - a.revenue);

  return {
    confirmedRevenue,
    totalOrders: orders.length,
    pendingOrders,
    confirmedOrDeliveredOrders,
    lowStockProducts,
    outOfStockProducts,
    dailyRevenue,
    monthlyRevenue,
    categoryRevenue,
  };
}

export interface ProductFilterOptions {
  categoryId: string; // 'all' or category ID
  search: string;
  priceRange: 'all' | 'under-1500' | '1500-2500' | 'above-2500';
  stockFilter?: 'all' | 'low' | 'out';
}

export function filterProducts(products: Product[], options: ProductFilterOptions): Product[] {
  const q = options.search.trim().toLowerCase();
  return products.filter((product) => {
    if (options.categoryId !== 'all' && product.categoryId !== options.categoryId) {
      return false;
    }

    if (q) {
      const hay = `${product.title} ${product.description} ${product.variants.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    if (options.priceRange === 'under-1500' && product.price >= 1500) return false;
    if (options.priceRange === '1500-2500' && (product.price < 1500 || product.price > 2500)) {
      return false;
    }
    if (options.priceRange === 'above-2500' && product.price <= 2500) return false;

    if (options.stockFilter === 'low' && !(product.stock > 0 && product.stock <= 5)) return false;
    if (options.stockFilter === 'out' && product.stock !== 0) return false;

    return true;
  });
}

export type CheckoutValidationErrors = Partial<Record<keyof CustomerDetails, string>>;

export function validateCheckoutForm(details: CustomerDetails): CheckoutValidationErrors {
  const errors: CheckoutValidationErrors = {};
  if (!details.name.trim() || details.name.trim().length < 2) {
    errors.name = 'Please enter your full name.';
  }
  const phoneDigits = sanitizePhoneDigits(details.phone);
  if (phoneDigits.length < 10) {
    errors.phone = 'Enter a valid 10-digit WhatsApp or mobile number.';
  }
  if (!details.address.trim() || details.address.trim().length < 6) {
    errors.address = 'Please enter your complete delivery address.';
  }
  if (!details.city.trim()) {
    errors.city = 'Please enter your city.';
  }
  const pinDigits = details.pincode.replace(/[^\d]/g, '');
  if (pinDigits.length !== 6) {
    errors.pincode = 'Enter a valid 6-digit pincode.';
  }
  return errors;
}
