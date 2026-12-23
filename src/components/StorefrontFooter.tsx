import { useRef } from 'react';
import type { Category, StoreSettings } from '../types';
import { sanitizePhoneDigits } from '../utils/commerce';
import { formatWhiteLabelCopyright, isSafeImageUrl } from '../utils/security';

interface StorefrontFooterProps {
  storeSettings: StoreSettings;
  categories: Category[];
  onSelectCategory: (categoryId: string) => void;
  onSecretAdminTrigger: () => void;
}

export function StorefrontFooter({
  storeSettings,
  categories,
  onSelectCategory,
  onSecretAdminTrigger,
}: StorefrontFooterProps) {
  const clickCountRef = useRef(0);
  const resetTimerRef = useRef<number | null>(null);

  const waDigits = sanitizePhoneDigits(storeSettings.whatsappNumber) || '919829012345';
  const visibleCats = [...categories]
    .filter((c) => c.visible)
    .sort((a, b) => a.order - b.order);
  const safeLogo = isSafeImageUrl(storeSettings.logoUrl) ? storeSettings.logoUrl.trim() : '';
  const copyrightText = formatWhiteLabelCopyright(
    storeSettings.footerText,
    storeSettings.storeName
  );

  const handleCopyrightClick = () => {
    clickCountRef.current += 1;
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    if (clickCountRef.current >= 5) {
      clickCountRef.current = 0;
      resetTimerRef.current = null;
      onSecretAdminTrigger();
      return;
    }
    resetTimerRef.current = window.setTimeout(() => {
      clickCountRef.current = 0;
      resetTimerRef.current = null;
    }, 2200);
  };

  return (
    <footer
      className="mt-20 border-t"
      style={{
        backgroundColor: 'var(--tb-surface-alt)',
        borderColor: 'var(--tb-border)',
      }}
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5">
          <div className="flex items-center gap-2.5">
            {safeLogo && (
              <img
                src={safeLogo}
                alt=""
                className="h-8 w-auto max-w-[120px] object-contain"
              />
            )}
            <p
              className="font-serif-display text-2xl font-semibold tracking-[0.14em]"
              style={{ color: 'var(--tb-primary)' }}
            >
              {storeSettings.storeName}
            </p>
          </div>
          <p
            className="mt-3 text-sm leading-relaxed max-w-sm"
            style={{ color: 'var(--tb-text-muted)' }}
          >
            {storeSettings.tagline
              ? `${storeSettings.tagline}. Crafted in small batches with natural dyes and enduring cotton quality.`
              : 'Crafted in small batches with natural dyes and enduring cotton quality.'}
          </p>
          {storeSettings.cityLocation && (
            <p className="mt-4 text-xs" style={{ color: 'var(--tb-text-muted)' }}>
              {storeSettings.cityLocation}
            </p>
          )}
        </div>

        <div className="md:col-span-3">
          <h3
            className="text-xs font-semibold tracking-wider uppercase mb-4"
            style={{ color: 'var(--tb-text)' }}
          >
            Collections
          </h3>
          <ul className="space-y-2.5 text-sm">
            {visibleCats.map((cat) => (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="hover:underline cursor-pointer"
                  style={{ color: 'var(--tb-text-muted)' }}
                >
                  {cat.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-4">
          <h3
            className="text-xs font-semibold tracking-wider uppercase mb-4"
            style={{ color: 'var(--tb-text)' }}
          >
            Studio Support
          </h3>
          <ul className="space-y-2.5 text-sm" style={{ color: 'var(--tb-text-muted)' }}>
            <li>
              <a
                href={`https://wa.me/${waDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                WhatsApp: +{waDigits}
              </a>
            </li>
            {storeSettings.supportEmail && (
              <li>
                <a
                  href={`mailto:${storeSettings.supportEmail}`}
                  className="hover:underline"
                >
                  {storeSettings.supportEmail}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div
        className="border-t py-5 px-6 text-center text-xs select-none"
        style={{
          borderColor: 'var(--tb-border)',
          color: 'var(--tb-text-muted)',
        }}
      >
        <p onClick={handleCopyrightClick}>{copyrightText}</p>
      </div>
    </footer>
  );
}
