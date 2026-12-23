import { ArrowRight } from 'lucide-react';
import type { ThemeConfig } from '../types';
import { ResilientImage } from './ResilientImage';

interface StorefrontHeroProps {
  theme: ThemeConfig;
  onExploreClick: () => void;
}

const SNOWFLAKES = [
  { left: '8%', size: 5, duration: '9s', delay: '0s' },
  { left: '19%', size: 4, duration: '11s', delay: '2s' },
  { left: '32%', size: 6, duration: '10s', delay: '1s' },
  { left: '47%', size: 4, duration: '13s', delay: '3.5s' },
  { left: '61%', size: 5, duration: '9.5s', delay: '0.5s' },
  { left: '74%', size: 4, duration: '12s', delay: '2.5s' },
  { left: '86%', size: 6, duration: '10.5s', delay: '1.5s' },
  { left: '93%', size: 3, duration: '14s', delay: '4s' },
];

export function StorefrontHero({ theme, onExploreClick }: StorefrontHeroProps) {
  return (
    <section
      id="top"
      className="relative w-full overflow-hidden"
      style={{ backgroundColor: 'var(--tb-surface-alt)' }}
    >
      <div className="relative h-[500px] sm:h-[560px] lg:h-[620px] w-full">
        <ResilientImage
          src={theme.heroImageUrl}
          alt={`${theme.name} — ${theme.heroHeadline}`}
          className="w-full h-full object-cover"
          objectPosition="50% 54%"
          loading="eager"
          fallbackTitle={theme.heroHeadline}
        />

        {/* Measured contrast scrim for crisp WCAG AA legibility */}
        <div
          className="absolute inset-0"
          style={{
            background:
              theme.id === 'megasale'
                ? 'linear-gradient(90deg, rgba(20,16,15,0.88) 0%, rgba(20,16,15,0.62) 55%, rgba(20,16,15,0.24) 100%)'
                : theme.id === 'diwali'
                ? 'linear-gradient(90deg, rgba(46,10,16,0.88) 0%, rgba(46,10,16,0.60) 56%, rgba(46,10,16,0.22) 100%)'
                : theme.id === 'christmas'
                ? 'linear-gradient(90deg, rgba(16,35,27,0.86) 0%, rgba(16,35,27,0.58) 54%, rgba(16,35,27,0.20) 100%)'
                : 'linear-gradient(90deg, rgba(22,26,34,0.82) 0%, rgba(22,26,34,0.48) 54%, rgba(22,26,34,0.14) 100%)',
          }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-black/25 sm:hidden" aria-hidden="true" />

        {/* Christmas subtle CSS snowfall */}
        {theme.id === 'christmas' && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
            {SNOWFLAKES.map((flake, idx) => (
              <span
                key={idx}
                className="tb-snowflake"
                style={{
                  left: flake.left,
                  width: `${flake.size}px`,
                  height: `${flake.size}px`,
                  animationDuration: flake.duration,
                  animationDelay: flake.delay,
                }}
              />
            ))}
          </div>
        )}

        {/* Subtle Diwali warm glow */}
        {theme.id === 'diwali' && (
          <div
            className="absolute inset-0 pointer-events-none"
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(circle at 82% 24%, rgba(232,184,75,0.28) 0%, transparent 42%)',
            }}
          />
        )}

        {/* Hero Content */}
        <div className="absolute inset-0 flex items-center">
          <div className="max-w-7xl mx-auto w-full px-6 sm:px-8 lg:px-12">
            <div className="max-w-xl">
              {/* Quiet festive label (unboxed text + thin rule) */}
              <div className="flex items-center gap-3 mb-5">
                <span
                  className="inline-block w-8 h-[1px]"
                  style={{ backgroundColor: 'var(--tb-accent)' }}
                  aria-hidden="true"
                />
                <span className="text-xs font-medium tracking-[0.16em] uppercase text-white/90">
                  {theme.festiveLabel}
                </span>
              </div>

              <h1
                className="font-serif-display font-medium text-white text-balance leading-[1.12] tracking-[-0.01em]"
                style={{ fontSize: 'clamp(2.2rem, 4.4vw, 3.75rem)' }}
              >
                {theme.heroHeadline}
              </h1>

              <p className="mt-5 text-[15px] sm:text-base leading-relaxed text-white/88 max-w-lg">
                {theme.heroSubheadline}
              </p>

              {/* Subtle offer highlight */}
              {theme.offerHighlightText && (
                <p
                  className="mt-4 text-xs sm:text-[13px] font-medium tracking-wide"
                  style={{ color: '#F5DFB0' }}
                >
                  {theme.offerHighlightText}
                </p>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onExploreClick}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-medium rounded-sm transition-all cursor-pointer shadow-sm"
                  style={{
                    backgroundColor: 'var(--tb-primary)',
                    color: 'var(--tb-primary-contrast)',
                  }}
                >
                  <span>{theme.heroCtaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quiet Editorial Value Strip (3 concise artisanal anchors) */}
      <div
        className="border-b"
        style={{
          backgroundColor: 'var(--tb-surface)',
          borderColor: 'var(--tb-border)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6 text-center text-xs tracking-wide"
          style={{ color: 'var(--tb-text-muted)' }}
        >
          <span>Hand-carved teakwood blocks · Sanganer &amp; Bagru</span>
          <span>100% breathable long-staple Indian cotton</span>
          <span>Direct WhatsApp confirmation &amp; pan-India dispatch</span>
        </div>
      </div>
    </section>
  );
}
