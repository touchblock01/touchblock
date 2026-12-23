import { useEffect } from 'react';
import { Heart, ShoppingBag, Trash2, X } from 'lucide-react';
import type { Product } from '../types';
import { formatINR } from '../utils/commerce';
import { ResilientImage } from './ResilientImage';

interface WishlistModalProps {
  open: boolean;
  wishlistIds: string[];
  products: Product[];
  onClose: () => void;
  onRemove: (productId: string) => void;
  onMoveToCart: (product: Product) => void;
  onOpenDetail: (product: Product) => void;
}

export function WishlistModal({
  open,
  wishlistIds,
  products,
  onClose,
  onRemove,
  onMoveToCart,
  onOpenDetail,
}: WishlistModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const saved = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Saved wishlist"
    >
      <aside
        className="tb-drawer-enter w-full max-w-md h-full flex flex-col shadow-2xl"
        style={{ backgroundColor: 'var(--tb-surface)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 py-4 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--tb-border)' }}
        >
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4" style={{ color: 'var(--tb-primary)' }} />
            <h2
              className="font-serif-display text-xl font-medium"
              style={{ color: 'var(--tb-text)' }}
            >
              Wishlist ({saved.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-2 rounded-md hover:bg-black/5 cursor-pointer"
            aria-label="Close wishlist"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {saved.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <Heart
                className="w-10 h-10 mb-3 opacity-30"
                style={{ color: 'var(--tb-text-muted)' }}
              />
              <p className="font-serif-display text-lg" style={{ color: 'var(--tb-text)' }}>
                No saved pieces yet
              </p>
              <p className="mt-1.5 text-xs max-w-xs" style={{ color: 'var(--tb-text-muted)' }}>
                Tap the heart icon on any print you love to save it for later.
              </p>
            </div>
          ) : (
            saved.map((product) => (
              <div
                key={product.id}
                className="flex gap-4 pb-4 border-b last:border-b-0"
                style={{ borderColor: 'var(--tb-border)' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDetail(product);
                  }}
                  className="w-20 h-24 rounded-xs overflow-hidden shrink-0 bg-[#F2EDE6] cursor-pointer"
                >
                  <ResilientImage
                    src={product.imageUrl}
                    alt={product.title}
                    objectPosition={product.imagePosition}
                    imageFilter={product.imageFilter}
                    className="w-full h-full object-cover"
                  />
                </button>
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
                      onClick={() => onRemove(product.id)}
                      className="p-1 rounded hover:bg-black/5 cursor-pointer"
                      aria-label={`Remove ${product.title} from wishlist`}
                    >
                      <Trash2
                        className="w-3.5 h-3.5"
                        style={{ color: 'var(--tb-text-muted)' }}
                      />
                    </button>
                  </div>
                  <p className="mt-1 text-sm font-semibold tabular-nums">
                    {formatINR(product.price)}
                  </p>
                  <button
                    type="button"
                    disabled={product.stock === 0}
                    onClick={() => onMoveToCart(product)}
                    className="mt-auto inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-sm border hover:bg-black/5 disabled:opacity-45 cursor-pointer"
                    style={{
                      borderColor: 'var(--tb-border)',
                      color: 'var(--tb-text)',
                    }}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>{product.stock === 0 ? 'Out of Stock' : 'Move to Bag'}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
