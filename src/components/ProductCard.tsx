import { Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '../types';
import { calculateDiscountPercent, formatINR } from '../utils/commerce';
import { ResilientImage } from './ResilientImage';

interface ProductCardProps {
  product: Product;
  categoryName: string;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onOpenDetail: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onBuyNow: (product: Product) => void;
}

export function ProductCard({
  product,
  categoryName,
  isWishlisted,
  onToggleWishlist,
  onOpenDetail,
  onQuickAdd,
  onBuyNow,
}: ProductCardProps) {
  const discount = calculateDiscountPercent(product.price, product.mrp);
  const outOfStock = product.stock === 0;

  return (
    <article
      className="group flex flex-col h-full rounded-sm overflow-hidden border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      style={{
        backgroundColor: 'var(--tb-surface)',
        borderColor: 'var(--tb-border)',
      }}
    >
      {/* Portrait-leaning editorial image frame */}
      <div className="relative aspect-[4/4.3] w-full overflow-hidden bg-[#F2EDE6]">
        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          className="block w-full h-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
          aria-label={`View details for ${product.title}`}
        >
          <ResilientImage
            src={product.imageUrl}
            alt={product.title}
            objectPosition={product.imagePosition}
            imageFilter={product.imageFilter}
            imageScale={product.imageScale}
            fallbackTitle={product.title}
            className={`w-full h-full object-cover transition-transform duration-500 ease-out ${
              outOfStock
                ? 'opacity-65 grayscale-[20%]'
                : product.imageScale
                ? ''
                : 'group-hover:scale-[1.04]'
            }`}
          />
        </button>

        {/* Single quiet status / discount label */}
        {outOfStock ? (
          <div className="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-medium tracking-wide bg-[#222222]/85 text-white rounded-xs">
            Out of Stock
          </div>
        ) : discount > 0 ? (
          <div
            className="absolute top-3 left-3 px-2 py-0.5 text-[11px] font-semibold tracking-wide rounded-xs tabular-nums"
            style={{
              backgroundColor: 'var(--tb-badge-bg)',
              color: 'var(--tb-badge-text)',
            }}
          >
            {discount}% off
          </div>
        ) : null}

        {/* Wishlist toggle button */}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-xs transition-transform hover:scale-105 cursor-pointer"
          aria-label={
            isWishlisted
              ? `Remove ${product.title} from wishlist`
              : `Add ${product.title} to wishlist`
          }
          aria-pressed={isWishlisted}
        >
          <Heart
            className="w-4 h-4 transition-colors"
            strokeWidth={1.75}
            style={{
              color: isWishlisted ? '#B53324' : '#3A3A3A',
              fill: isWishlisted ? '#B53324' : 'none',
            }}
          />
        </button>
      </div>

      {/* Product Copy & Actions */}
      <div className="flex flex-col flex-1 p-4 sm:p-5">
        <div
          className="text-[11px] tracking-wide flex items-center gap-1.5"
          style={{ color: 'var(--tb-text-muted)' }}
        >
          <span>{categoryName}</span>
          {!outOfStock && product.stock <= 5 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium" style={{ color: '#A34A1F' }}>
                Only {product.stock} left
              </span>
            </>
          )}
        </div>

        <h3 className="mt-1.5 font-serif-display text-[17px] leading-snug font-medium">
          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="text-left hover:opacity-75 transition-opacity cursor-pointer"
            style={{ color: 'var(--tb-text)' }}
          >
            {product.title}
          </button>
        </h3>

        {/* Price Row */}
        <div className="mt-2.5 flex items-baseline gap-2 tabular-nums">
          <span className="text-[15px] font-semibold" style={{ color: 'var(--tb-text)' }}>
            {formatINR(product.price)}
          </span>
          {discount > 0 && (
            <span
              className="text-xs line-through"
              style={{ color: 'var(--tb-text-muted)' }}
            >
              {formatINR(product.mrp)}
            </span>
          )}
        </div>

        {/* Actions pinned to card baseline */}
        <div className="mt-auto pt-4 flex items-center gap-2">
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onQuickAdd(product)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-medium rounded-sm border transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer hover:bg-black/5"
            style={{
              borderColor: 'var(--tb-border)',
              color: 'var(--tb-text)',
            }}
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span>Add to Cart</span>
          </button>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onBuyNow(product)}
            className="flex-1 py-2.5 px-3 text-xs font-medium rounded-sm transition-opacity whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer hover:opacity-90"
            style={{
              backgroundColor: 'var(--tb-primary)',
              color: 'var(--tb-primary-contrast)',
            }}
          >
            Buy Now
          </button>
        </div>
      </div>
    </article>
  );
}
