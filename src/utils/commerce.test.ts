import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyOrderStatusTransition,
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  calculateDiscountPercent,
  clampCartQuantity,
  computeSalesMetrics,
  filterProducts,
  formatINR,
  generateOrderId,
  validateCheckoutForm,
} from './commerce';
import { createSeedState } from '../data/seed';
import type { Order } from '../types';

test('formatINR formats Indian Rupees cleanly without decimals', () => {
  assert.equal(formatINR(2499), '₹2,499');
  assert.equal(formatINR(125000), '₹1,25,000');
});

test('calculateDiscountPercent returns rounded % discount safely', () => {
  assert.equal(calculateDiscountPercent(2499, 3299), 24);
  assert.equal(calculateDiscountPercent(3000, 3000), 0);
  assert.equal(calculateDiscountPercent(3500, 3000), 0);
  assert.equal(calculateDiscountPercent(1000, 0), 0);
});

test('generateOrderId increments from highest existing TB ID', () => {
  const seed = createSeedState();
  assert.equal(generateOrderId(seed.orders), 'TB-1006');
  assert.equal(generateOrderId([]), 'TB-1001');
});

test('clampCartQuantity respects available stock', () => {
  assert.equal(clampCartQuantity(5, 3), 3);
  assert.equal(clampCartQuantity(0, 3), 1);
  assert.equal(clampCartQuantity(2, 0), 0);
});

test('applyOrderStatusTransition deducts stock on confirm and prevents double deduction', () => {
  const seed = createSeedState();
  const pendingOrder = seed.orders.find((o) => o.id === 'TB-1004')!;
  const doharBefore = seed.products.find((p) => p.id === 'prod-3')!.stock;
  const toteBefore = seed.products.find((p) => p.id === 'prod-8')!.stock;

  const confirmed = applyOrderStatusTransition(pendingOrder, 'Confirmed', seed.products);
  assert.equal(confirmed.order.stockDeducted, true);
  assert.equal(confirmed.products.find((p) => p.id === 'prod-3')!.stock, doharBefore - 2);
  assert.equal(confirmed.products.find((p) => p.id === 'prod-8')!.stock, toteBefore - 1);

  // Moving Confirmed -> Shipped must NOT deduct again
  const shipped = applyOrderStatusTransition(confirmed.order, 'Shipped', confirmed.products);
  assert.equal(shipped.order.stockDeducted, true);
  assert.equal(shipped.products.find((p) => p.id === 'prod-3')!.stock, doharBefore - 2);

  // Moving Shipped -> Cancelled must restore stock once
  const cancelled = applyOrderStatusTransition(shipped.order, 'Cancelled', shipped.products);
  assert.equal(cancelled.order.stockDeducted, false);
  assert.equal(cancelled.products.find((p) => p.id === 'prod-3')!.stock, doharBefore);
  assert.equal(cancelled.products.find((p) => p.id === 'prod-8')!.stock, toteBefore);

  // Cancelling again must NOT restore twice
  const cancelledAgain = applyOrderStatusTransition(
    cancelled.order,
    'Cancelled',
    cancelled.products
  );
  assert.equal(cancelledAgain.products.find((p) => p.id === 'prod-3')!.stock, doharBefore);
});

test('computeSalesMetrics counts only confirmed/shipped/delivered revenue and low stock alerts', () => {
  const seed = createSeedState();
  const metrics = computeSalesMetrics(seed.orders, seed.products, seed.categories);
  // TB-1001 (3448) + TB-1002 (5897) + TB-1003 (2899) = 12244
  assert.equal(metrics.confirmedRevenue, 12244);
  assert.equal(metrics.totalOrders, 5);
  assert.equal(metrics.pendingOrders, 2);
  assert.equal(metrics.confirmedOrDeliveredOrders, 3);
  assert.equal(metrics.lowStockProducts.length, 3); // stock 4, 3, 5
  assert.equal(metrics.outOfStockProducts.length, 1); // stock 0
});

test('buildWhatsAppOrderMessage and URL encode order ID, items, total, and address', () => {
  const order: Order = {
    id: 'TB-2001',
    createdAt: '2026-12-22T10:00:00.000Z',
    customer: {
      name: 'Priya Sharma',
      phone: '9829098290',
      address: '14 Civil Lines',
      city: 'Jaipur',
      pincode: '302006',
    },
    items: [
      {
        productId: 'prod-1',
        title: 'Sanganeri Indigo Floral Bedsheet',
        categoryId: 'cat-bedsheets',
        variant: 'Queen',
        quantity: 1,
        price: 2499,
      },
    ],
    totalAmount: 2499,
    status: 'Pending Confirmation',
    paymentMethod: 'whatsapp',
    stockDeducted: false,
  };
  const msg = buildWhatsAppOrderMessage(order, 'TOUCH BLOCK');
  assert.match(msg, /TB-2001/);
  assert.match(msg, /Queen/);
  assert.match(msg, /₹2,499/);
  assert.match(msg, /14 Civil Lines, Jaipur - 302006/);

  const url = buildWhatsAppUrl('+91 98290-12345', msg);
  assert.ok(url.startsWith('https://wa.me/919829012345?text='));
});

test('validateCheckoutForm rejects empty fields and accepts valid customer input', () => {
  const invalid = validateCheckoutForm({
    name: '',
    phone: '123',
    address: 'Hi',
    city: '',
    pincode: '302',
  });
  assert.ok(invalid.name);
  assert.ok(invalid.phone);
  assert.ok(invalid.address);
  assert.ok(invalid.city);
  assert.ok(invalid.pincode);

  const valid = validateCheckoutForm({
    name: 'Devika Singh',
    phone: '9876543210',
    address: '21 Bapu Nagar Main Road',
    city: 'Jaipur',
    pincode: '302015',
  });
  assert.equal(Object.keys(valid).length, 0);
});

test('filterProducts handles category, search, price range, and stock filters', () => {
  const seed = createSeedState();
  const bedsheets = filterProducts(seed.products, {
    categoryId: 'cat-bedsheets',
    search: '',
    priceRange: 'all',
  });
  assert.equal(bedsheets.length, 2);

  const outOfStock = filterProducts(seed.products, {
    categoryId: 'all',
    search: '',
    priceRange: 'all',
    stockFilter: 'out',
  });
  assert.equal(outOfStock.length, 1);
  assert.equal(outOfStock[0].id, 'prod-7');

  const under1500 = filterProducts(seed.products, {
    categoryId: 'all',
    search: '',
    priceRange: 'under-1500',
  });
  assert.ok(under1500.every((p) => p.price < 1500));
});
