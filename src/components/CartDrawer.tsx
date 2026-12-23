import { useEffect } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartItem, Product } from '../types';
import { formatINR } from '../utils/commerce';
import { ResilientImage } from './ResilientImage';

interface CartDrawerProps {
  open: boolean;
  cart: CartItem[];
  products: Product[];
  freeShippingThreshold: number;
  onClose: () => void;
  onUpdateQty: (productId: string, variant: string, nextQty: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  open,
  cart,
  products,
  freeShippingThreshold,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onProceedToCheckout,
}: CartDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const detailed = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? { item, product } : null;
    })
    .filter((entry): entry is { item: CartItem; product: Product } => entry !== null);

  const subtotal = detailed.reduce(
    (sum, entry) => sum + entry.product.price * entry.item.quantity,
    0
  );
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <aside
        className="tb-drawer-enter w-full max-w-md h-full flex flex-col shadow-2xl"
        style={{ backgroundColor: 'var(--tb-surface)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-6 py-4 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--tb-border)' }}
        >
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4" style={{ color: 'var(--tb-primary)' }} />
            <h2
              className="font-serif-display text-xl font-medium"
              style={{ color: 'var(--tb-text)' }}
            >
              Your Bag ({detailed.reduce((s, d) => s + d.item.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-2 rounded-md hover:bg-black/5 cursor-pointer"
            aria-label="Close shopping bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Shipping note */}
        {detailed.length > 0 && (
          <div
            className="px-6 py-2.5 text-xs border-b"
            style={{
              backgroundColor: 'var(--tb-surface-alt)',
              borderColor: 'var(--tb-border)',
              color: 'var(--tb-text-muted)',
            }}
          >
            {remainingForFreeShipping === 0
              ? 'Your order qualifies for complimentary pan-India shipping.'
              : `Add ${formatINR(remainingForFreeShipping)} more for complimentary shipping.`}
          </div>
        )}

        {/* Item list */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {detailed.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag
                className="w-10 h-10 mb-3 opacity-30"
                style={{ color: 'var(--tb-text-muted)' }}
              />
              <p className="font-serif-display text-lg" style={{ color: 'var(--tb-text)' }}>
                Your bag is currently empty
              </p>
              <p className="mt-1.5 text-xs max-w-xs" style={{ color: 'var(--tb-text-muted)' }}>
                Explore our Jaipur hand-block printed bedsheets, mulmul dohars, and table runners.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 px-5 py-2.5 text-xs font-medium rounded-sm cursor-pointer"
                style={{
                  backgroundColor: 'var(--tb-primary)',
                  color: 'var(--tb-primary-contrast)',
                }}
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            detailed.map(({ item, product }) => (
              <div
                key={`${item.productId}-${item.variant}`}
                className="flex gap-4 pb-5 border-b last:border-b-0"
                style={{ borderColor: 'var(--tb-border)' }}
              >
                <div className="w-20 h-24 rounded-xs overflow-hidden shrink-0 bg-[#F2EDE6]">
                  <ResilientImage
                    src={product.imageUrl}
                    alt={product.title}
                    objectPosition={product.imagePosition}
                    imageFilter={product.imageFilter}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className="text-sm font-medium leading-snug line-clamp-2"
                      style={{ color: 'var(--tb-text)' }}
                    >
                      {product.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.productId, item.variant)}
                      className="p-1 rounded hover:bg-black/5 shrink-0 cursor-pointer"
                      aria-label={`Remove ${product.title} (${item.variant})`}
                    >
                      <Trash2
                        className="w-3.5 h-3.5"
                        style={{ color: 'var(--tb-text-muted)' }}
                      />
                    </button>
                  </div>

                  <p className="text-xs mt-1" style={{ color: 'var(--tb-text-muted)' }}>
                    Size: {item.variant}
                  </p>

                  <div className="mt-auto pt-3 flex items-center justify-between">
                    <div
                      className="inline-flex items-center border rounded-xs"
                      style={{ borderColor: 'var(--tb-border)' }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQty(item.productId, item.variant, item.quantity - 1)
                        }
                        disabled={item.quantity <= 1}
                        className="p-1.5 disabled:opacity-35 hover:bg-black/5 cursor-pointer"
                        aria-label={`Decrease quantity for ${product.title}`}
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-7 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQty(item.productId, item.variant, item.quantity + 1)
                        }
                        disabled={item.quantity >= product.stock}
                        className="p-1.5 disabled:opacity-35 hover:bg-black/5 cursor-pointer"
                        aria-label={`Increase quantity for ${product.title}`}
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span
                      className="text-sm font-semibold tabular-nums"
                      style={{ color: 'var(--tb-text)' }}
                    >
                      {formatINR(product.price * item.quantity)}
                    </span>
                  </div>
                  {item.quantity >= product.stock && (
                    <span className="text-[11px] mt-1" style={{ color: '#A34A1F' }}>
                      Max available stock ({product.stock}) reached
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {detailed.length > 0 && (
          <div
            className="px-6 py-5 border-t space-y-4"
            style={{
              backgroundColor: 'var(--tb-bg)',
              borderColor: 'var(--tb-border)',
            }}
          >
            <div className="flex items-center justify-between text-sm">
              <span style={{ color: 'var(--tb-text-muted)' }}>Subtotal</span>
              <span
                className="text-lg font-semibold tabular-nums"
                style={{ color: 'var(--tb-text)' }}
              >
                {formatINR(subtotal)}
              </span>
            </div>
            <p className="text-[11px]" style={{ color: 'var(--tb-text-muted)' }}>
              Shipping and gift notes confirmed on the next step.
            </p>
            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full py-3.5 text-sm font-medium rounded-sm transition-opacity hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: 'var(--tb-primary)',
                color: 'var(--tb-primary-contrast)',
              }}
            >
              Proceed to Order
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
