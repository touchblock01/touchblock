import { useState } from 'react';
import {
  Heart,
  Menu,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { FestivalThemeId, NavItem } from '../types';
import { isSafeImageUrl } from '../utils/security';

interface StorefrontHeaderProps {
  storeName: string;
  logoUrl?: string;
  announcementText: string;
  activeThemeId: FestivalThemeId;
  navItems: NavItem[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  wishlistCount: number;
  cartCount: number;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onNavClick: (item: NavItem) => void;
  onLogoClick: () => void;
}

export function StorefrontHeader({
  storeName,
  logoUrl = '',
  announcementText,
  activeThemeId,
  navItems,
  searchQuery,
  onSearchChange,
  wishlistCount,
  cartCount,
  onOpenWishlist,
  onOpenCart,
  onNavClick,
  onLogoClick,
}: StorefrontHeaderProps) {
  const safeLogo = isSafeImageUrl(logoUrl) ? logoUrl.trim() : '';
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleNav = [...navItems]
    .filter((item) => item.visible)
    .sort((a, b) => a.order - b.order);

  return (
    <header
      className="sticky top-0 z-40 theme-surface border-b"
      style={{
        backgroundColor: 'var(--tb-surface)',
        borderColor: 'var(--tb-border)',
      }}
    >
      {/* Dynamic Announcement Bar */}
      <div
        className="w-full px-4 py-1.5 text-center text-[11px] sm:text-xs font-medium tracking-wide transition-colors"
        style={{
          backgroundColor: 'var(--tb-banner-bg)',
          color: 'var(--tb-banner-text)',
        }}
      >
        <p className="max-w-7xl mx-auto truncate">{announcementText}</p>
      </div>

      {/* Subtle Holi decorative hairline */}
      {activeThemeId === 'holi' && (
        <div className="h-[3px] w-full tb-holi-ribbon" aria-hidden="true" />
      )}

      {/* Main Navigation Row */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Mobile Menu + Brand Wordmark */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-1.5 sm:p-2 -ml-1 rounded-md transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ color: 'var(--tb-text)' }}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={onLogoClick}
            className="inline-flex items-center gap-2.5 font-serif-display text-[17px] sm:text-2xl font-semibold tracking-[0.1em] sm:tracking-[0.14em] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 cursor-pointer"
            style={{ color: 'var(--tb-primary)' }}
          >
            {safeLogo && (
              <img
                src={safeLogo}
                alt=""
                className="h-7 sm:h-8 w-auto max-w-[120px] object-contain"
              />
            )}
            <span>{storeName}</span>
          </button>
        </div>

        {/* Center: Dynamic Admin-Controlled Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 min-w-0 overflow-hidden"
        >
          {visibleNav.slice(0, 7).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavClick(item)}
              className="relative text-[13px] font-medium tracking-wide whitespace-nowrap shrink-0 py-1 cursor-pointer transition-colors hover:opacity-100 opacity-85 after:absolute after:left-0 after:bottom-0 after:h-[1px] after:w-0 after:bg-current after:transition-all hover:after:w-full"
              style={{ color: 'var(--tb-text)' }}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Right: Search, Wishlist, Cart, Admin */}
        <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="p-1.5 sm:p-2 rounded-md transition-colors hover:bg-black/5 cursor-pointer"
            style={{ color: 'var(--tb-text)' }}
            aria-label="Toggle product search"
            aria-expanded={searchOpen}
          >
            <Search className="w-[18px] h-[18px]" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={onOpenWishlist}
            className="relative p-1.5 sm:p-2 rounded-md transition-colors hover:bg-black/5 cursor-pointer"
            style={{ color: 'var(--tb-text)' }}
            aria-label={`Open wishlist (${wishlistCount} items)`}
          >
            <Heart className="w-[18px] h-[18px]" strokeWidth={1.7} />
            {wishlistCount > 0 && (
              <span
                className="absolute top-0.5 right-0 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-semibold flex items-center justify-center tabular-nums"
                style={{
                  backgroundColor: 'var(--tb-accent)',
                  color: '#FFFFFF',
                }}
              >
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="relative p-1.5 sm:p-2 rounded-md transition-colors hover:bg-black/5 cursor-pointer"
            style={{ color: 'var(--tb-text)' }}
            aria-label={`Open shopping bag (${cartCount} items)`}
          >
            <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.7} />
            {cartCount > 0 && (
              <span
                className="absolute top-0.5 right-0 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-semibold flex items-center justify-center tabular-nums"
                style={{
                  backgroundColor: 'var(--tb-primary)',
                  color: 'var(--tb-primary-contrast)',
                }}
              >
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div
          className="border-t px-4 sm:px-6 lg:px-8 py-3"
          style={{
            backgroundColor: 'var(--tb-bg)',
            borderColor: 'var(--tb-border)',
          }}
        >
          <div className="max-w-2xl mx-auto relative flex items-center">
            <Search
              className="w-4 h-4 absolute left-3 pointer-events-none"
              style={{ color: 'var(--tb-text-muted)' }}
            />
            <label htmlFor="store-search-input" className="sr-only">
              Search bedsheets, dohars, runners, cushions
            </label>
            <input
              id="store-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search Sanganeri bedsheets, mulmul dohars, runners..."
              autoFocus
              className="w-full pl-9 pr-9 py-2.5 text-sm rounded-md border focus:outline-none"
              style={{
                backgroundColor: 'var(--tb-surface)',
                borderColor: 'var(--tb-border)',
                color: 'var(--tb-text)',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 p-1 rounded hover:bg-black/5 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" style={{ color: 'var(--tb-text-muted)' }} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t px-4 py-4 space-y-1"
          style={{
            backgroundColor: 'var(--tb-surface)',
            borderColor: 'var(--tb-border)',
          }}
        >
          {visibleNav.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavClick(item);
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-md text-sm font-medium transition-colors hover:bg-black/5 cursor-pointer"
              style={{ color: 'var(--tb-text)' }}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
