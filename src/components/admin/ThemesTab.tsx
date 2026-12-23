import { Check } from 'lucide-react';
import type { FestivalThemeId, ThemeConfig } from '../../types';
import { ResilientImage } from '../ResilientImage';

interface ThemesTabProps {
  activeThemeId: FestivalThemeId;
  themes: Record<FestivalThemeId, ThemeConfig>;
  onSelectTheme: (id: FestivalThemeId) => void;
  onUpdateTheme: (id: FestivalThemeId, patch: Partial<ThemeConfig>) => void;
}

const THEME_ORDER: FestivalThemeId[] = [
  'classic',
  'diwali',
  'holi',
  'christmas',
  'megasale',
];

export function ThemesTab({
  activeThemeId,
  themes,
  onSelectTheme,
  onUpdateTheme,
}: ThemesTabProps) {
  const active = themes[activeThemeId];

  return (
    <div className="space-y-6">
      {/* One-Click Theme Cards */}
      <section>
        <h2 className="font-serif-display text-lg font-medium text-[#1F1F1F] mb-1">
          One-Click Storefront Theme
        </h2>
        <p className="text-xs text-[#6B665F] mb-4">
          Activating a theme immediately updates colors, announcement bar, and hero overlay on the storefront.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {THEME_ORDER.map((id) => {
            const t = themes[id];
            const isSelected = id === activeThemeId;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTheme(id)}
                className={`text-left p-4 rounded-sm border bg-white transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#1B365D] ring-1 ring-[#1B365D] shadow-sm'
                    : 'border-[#E4E0D8] hover:border-[#BDB6AA]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex -space-x-1">
                    <span
                      className="w-5 h-5 rounded-full border border-white shadow-xs"
                      style={{ backgroundColor: t.palette.bg }}
                    />
                    <span
                      className="w-5 h-5 rounded-full border border-white shadow-xs"
                      style={{ backgroundColor: t.palette.primary }}
                    />
                    <span
                      className="w-5 h-5 rounded-full border border-white shadow-xs"
                      style={{ backgroundColor: t.palette.accent }}
                    />
                  </div>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B365D]">
                      <Check className="w-3.5 h-3.5" />
                      Active
                    </span>
                  )}
                </div>
                <p className="font-serif-display text-base font-medium text-[#1F1F1F]">
                  {t.name}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-[#6B665F]">
                  {t.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Preview + Editable Copy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white border border-[#E4E0D8] rounded-sm p-6 space-y-4">
          <h3 className="font-serif-display text-lg font-medium text-[#1F1F1F]">
            Customize {active.name} Copy
          </h3>

          <div>
            <label htmlFor="th-announce" className="block text-xs font-medium mb-1">
              Offer / Announcement Bar Text
            </label>
            <input
              id="th-announce"
              type="text"
              value={active.announcementText}
              onChange={(e) =>
                onUpdateTheme(activeThemeId, { announcementText: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div>
            <label htmlFor="th-coupon" className="block text-xs font-medium mb-1">
              Coupon / Discount Highlight Text
            </label>
            <input
              id="th-coupon"
              type="text"
              value={active.offerHighlightText}
              onChange={(e) =>
                onUpdateTheme(activeThemeId, { offerHighlightText: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div>
            <label htmlFor="th-headline" className="block text-xs font-medium mb-1">
              Hero Headline
            </label>
            <input
              id="th-headline"
              type="text"
              value={active.heroHeadline}
              onChange={(e) =>
                onUpdateTheme(activeThemeId, { heroHeadline: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div>
            <label htmlFor="th-sub" className="block text-xs font-medium mb-1">
              Hero Subheadline
            </label>
            <textarea
              id="th-sub"
              rows={2}
              value={active.heroSubheadline}
              onChange={(e) =>
                onUpdateTheme(activeThemeId, { heroSubheadline: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="th-badge" className="block text-xs font-medium mb-1">
                Festive Eyebrow Label
              </label>
              <input
                id="th-badge"
                type="text"
                value={active.festiveLabel}
                onChange={(e) =>
                  onUpdateTheme(activeThemeId, { festiveLabel: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
              />
            </div>
            <div>
              <label htmlFor="th-cta" className="block text-xs font-medium mb-1">
                Hero Button Label
              </label>
              <input
                id="th-cta"
                type="text"
                value={active.heroCtaLabel}
                onChange={(e) =>
                  onUpdateTheme(activeThemeId, { heroCtaLabel: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
              />
            </div>
          </div>
        </section>

        {/* Live Storefront Mini Preview */}
        <section className="lg:col-span-6 bg-white border border-[#E4E0D8] rounded-sm p-6">
          <h3 className="font-serif-display text-lg font-medium text-[#1F1F1F] mb-4">
            Live Storefront Preview
          </h3>
          <div
            className="rounded-sm overflow-hidden border shadow-sm"
            style={{
              backgroundColor: active.palette.bg,
              borderColor: active.palette.border,
            }}
          >
            <div
              className="px-3 py-1.5 text-[10px] text-center truncate"
              style={{
                backgroundColor: active.palette.bannerBg,
                color: active.palette.bannerText,
              }}
            >
              {active.announcementText}
            </div>
            {active.id === 'holi' && (
              <div className="h-[3px] w-full tb-holi-ribbon" />
            )}
            <div
              className="px-4 py-2.5 flex items-center justify-between border-b"
              style={{
                backgroundColor: active.palette.surface,
                borderColor: active.palette.border,
              }}
            >
              <span
                className="font-serif-display text-sm font-semibold tracking-[0.14em]"
                style={{ color: active.palette.primary }}
              >
                TOUCH BLOCK
              </span>
              <span className="text-[10px]" style={{ color: active.palette.textMuted }}>
                Home · Bedsheets · Dohars
              </span>
            </div>
            <div className="relative h-56 overflow-hidden">
              <ResilientImage
                src={active.heroImageUrl}
                alt="Theme preview"
                className="w-full h-full object-cover"
              />
              <div
                className="absolute inset-0 p-6 flex flex-col justify-center"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(20,18,18,0.82) 0%, rgba(20,18,18,0.35) 100%)',
                }}
              >
                <span className="text-[10px] uppercase tracking-[0.16em] text-white/85">
                  {active.festiveLabel}
                </span>
                <p className="mt-1.5 font-serif-display text-xl text-white max-w-xs leading-snug">
                  {active.heroHeadline}
                </p>
                <p className="mt-1.5 text-[11px] text-[#F5DFB0] max-w-xs truncate">
                  {active.offerHighlightText}
                </p>
                <span
                  className="mt-3 inline-block w-fit px-3.5 py-1.5 text-[11px] font-medium rounded-xs"
                  style={{
                    backgroundColor: active.palette.primary,
                    color: active.palette.primaryContrast,
                  }}
                >
                  {active.heroCtaLabel}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
