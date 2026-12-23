import { useEffect, useState } from 'react';
import { Check, Heart, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import type { Product } from '../types';
import { calculateDiscountPercent, formatINR } from '../utils/commerce';
import { ResilientImage } from './ResilientImage';

interface ProductDetailModalProps {
  product: Product | null;
  categoryName: string;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, variant: string, quantity: number) => void;
  onBuyNow: (product: Product, variant: string, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  categoryName,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
}: ProductDetailModalProps) {
  const [selectedVariant, setSelectedVariant] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0] || 'Standard');
      setQuantity(product.stock > 0 ? 1 : 0);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const discount = calculateDiscountPercent(product.price, product.mrp);
  const outOfStock = product.stock === 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-modal-title"
    >
      <div
        className="tb-modal-enter relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-sm shadow-2xl grid grid-cols-1 md:grid-cols-2"
        style={{ backgroundColor: 'var(--tb-surface)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/90 flex items-center justify-center shadow-sm hover:bg-white cursor-pointer"
          aria-label="Close product details"
        >
          <X className="w-4 h-4 text-[#222222]" />
        </button>

        {/* Left Image Panel */}
        <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[520px] bg-[#F2EDE6]">
          <ResilientImage
            src={product.imageUrl}
            alt={product.title}
            objectPosition={product.imagePosition}
            imageFilter={product.imageFilter}
            imageScale={product.imageScale}
            fallbackTitle={product.title}
            className="w-full h-full object-cover"
          />
          {discount > 0 && !outOfStock && (
            <span
              className="absolute top-4 left-4 px-2.5 py-1 text-xs font-semibold rounded-xs tabular-nums"
              style={{
                backgroundColor: 'var(--tb-badge-bg)',
                color: 'var(--tb-badge-text)',
              }}
            >
              {discount}% off
            </span>
          )}
        </div>

        {/* Right Purchase Module */}
        <div className="p-6 sm:p-8 flex flex-col">
          <div
            className="text-xs tracking-wide flex items-center gap-2"
            style={{ color: 'var(--tb-text-muted)' }}
          >
            <span>{categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>Jaipur Hand-Block</span>
          </div>

          <h2
            id="pdp-modal-title"
            className="mt-2 font-serif-display text-2xl sm:text-[28px] leading-tight font-medium"
            style={{ color: 'var(--tb-text)' }}
          >
            {product.title}
          </h2>

          {/* Price & Tax Note */}
          <div className="mt-4 flex items-baseline gap-3 tabular-nums">
            <span
              className="text-2xl font-semibold"
              style={{ color: 'var(--tb-text)' }}
            >
              {formatINR(product.price)}
            </span>
            {discount > 0 && (
              <>
                <span
                  className="text-sm line-through"
                  style={{ color: 'var(--tb-text-muted)' }}
                >
                  {formatINR(product.mrp)}
                </span>
                <span className="text-xs font-medium" style={{ color: '#2E6A4F' }}>
                  Save {formatINR(product.mrp - product.price)}
                </span>
              </>
            )}
          </div>
          <p className="mt-1 text-xs" style={{ color: 'var(--tb-text-muted)' }}>
            Inclusive of all taxes · Ready to dispatch from Jaipur
          </p>

          {/* Live Stock Line */}
          <div className="mt-4 text-xs font-medium">
            {outOfStock ? (
              <span style={{ color: '#A62B2B' }}>Out of Stock</span>
            ) : product.stock <= 5 ? (
              <span style={{ color: '#A34A1F' }}>
                Low stock — only {product.stock} left in this batch
              </span>
            ) : (
              <span className="inline-flex items-center gap-1" style={{ color: '#2E6A4F' }}>
                <Check className="w-3.5 h-3.5" />
                In stock ({product.stock} available)
              </span>
            )}
          </div>

          {/* Variant / Size Selection */}
          <div className="mt-6">
            <p
              className="text-xs font-semibold tracking-wide mb-2.5"
              style={{ color: 'var(--tb-text)' }}
            >
              Select Size / Variant
            </p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((variant) => {
                const active = selectedVariant === variant;
                return (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => setSelectedVariant(variant)}
                    className="px-4 py-2 text-xs font-medium rounded-sm border transition-colors cursor-pointer"
                    style={{
                      borderColor: active ? 'var(--tb-primary)' : 'var(--tb-border)',
                      backgroundColor: active ? 'var(--tb-primary)' : 'var(--tb-surface)',
                      color: active ? 'var(--tb-primary-contrast)' : 'var(--tb-text)',
                    }}
                  >
                    {variant}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity Selector */}
          {!outOfStock && (
            <div className="mt-5 flex items-center gap-4">
              <span
                className="text-xs font-semibold tracking-wide"
                style={{ color: 'var(--tb-text)' }}
              >
                Quantity
              </span>
              <div
                className="inline-flex items-center border rounded-sm"
                style={{ borderColor: 'var(--tb-border)' }}
              >
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  className="p-2 disabled:opacity-40 hover:bg-black/5 cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-9 text-center text-sm font-medium tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  disabled={quantity >= product.stock}
                  className="p-2 disabled:opacity-40 hover:bg-black/5 cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Primary CTAs */}
          <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                onAddToCart(product, selectedVariant, quantity);
                onClose();
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium rounded-sm border transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer hover:bg-black/5"
              style={{
                borderColor: 'var(--tb-primary)',
                color: 'var(--tb-primary)',
              }}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add to Cart</span>
            </button>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                onBuyNow(product, selectedVariant, quantity);
                onClose();
              }}
              className="flex-1 py-3 px-4 text-sm font-medium rounded-sm transition-opacity disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer hover:opacity-90"
              style={{
                backgroundColor: 'var(--tb-primary)',
                color: 'var(--tb-primary-contrast)',
              }}
            >
              Buy Now
            </button>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              className="px-3.5 py-3 rounded-sm border inline-flex items-center justify-center hover:bg-black/5 cursor-pointer"
              style={{ borderColor: 'var(--tb-border)' }}
              aria-label={
                isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'
              }
              aria-pressed={isWishlisted}
            >
              <Heart
                className="w-4 h-4"
                style={{
                  color: isWishlisted ? '#B53324' : 'var(--tb-text)',
                  fill: isWishlisted ? '#B53324' : 'none',
                }}
              />
            </button>
          </div>

          {/* Description & Care */}
          <div
            className="mt-7 pt-5 border-t space-y-4 text-sm leading-relaxed"
            style={{
              borderColor: 'var(--tb-border)',
              color: 'var(--tb-text-muted)',
            }}
          >
            <div>
              <h3
                className="text-xs font-semibold tracking-wide mb-1.5"
                style={{ color: 'var(--tb-text)' }}
              >
                About This Piece
              </h3>
              <p>{product.description}</p>
            </div>
            <div>
              <h3
                className="text-xs font-semibold tracking-wide mb-1.5"
                style={{ color: 'var(--tb-text)' }}
              >
                Fabric &amp; Care
              </h3>
              <p>{product.fabricCare}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
