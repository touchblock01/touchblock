import { useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Layers,
  LogOut,
  Menu,
  Package,
  Palette,
  Plug,
  Settings,
  ShoppingCart,
  X,
} from 'lucide-react';

export type AdminTabId =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'themes'
  | 'navigation'
  | 'settings'
  | 'integrations';

interface AdminLayoutProps {
  storeName: string;
  activeTab: AdminTabId;
  pendingOrdersCount: number;
  lowStockCount: number;
  isSupabaseLive: boolean;
  adminEmail: string;
  onSelectTab: (tab: AdminTabId) => void;
  onBackToStore: () => void;
  onLogout: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  id: AdminTabId;
  label: string;
  icon: typeof BarChart3;
}> = [
  { id: 'dashboard', label: 'Sales Reports', icon: BarChart3 },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'products', label: 'Products & Stock', icon: Package },
  { id: 'themes', label: 'Festival Themes', icon: Palette },
  { id: 'navigation', label: 'Header & Categories', icon: Layers },
  { id: 'settings', label: 'Store & Branding', icon: Settings },
  { id: 'integrations', label: 'Integrations & Setup', icon: Plug },
];

export function AdminLayout({
  storeName,
  activeTab,
  pendingOrdersCount,
  lowStockCount,
  isSupabaseLive,
  adminEmail,
  onSelectTab,
  onBackToStore,
  onLogout,
  children,
}: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentTabMeta = NAV_ITEMS.find((t) => t.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex bg-[#F6F5F2] text-[#1F1F1F]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-[#E4E0D8] flex flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-6 border-b border-[#E4E0D8] flex items-center justify-between">
          <div>
            <p className="font-serif-display text-lg font-semibold tracking-[0.12em] text-[#1B365D]">
              {storeName}
            </p>
            <p className="text-[11px] text-[#6B665F]">Admin Console</p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded hover:bg-black/5 cursor-pointer"
            aria-label="Close admin sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badgeCount =
              item.id === 'orders'
                ? pendingOrdersCount
                : item.id === 'products'
                ? lowStockCount
                : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-sm text-[13px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1B365D] text-white'
                    : 'text-[#3F3B36] hover:bg-[#F2EFEA]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span className="truncate">{item.label}</span>
                </span>
                {badgeCount > 0 && (
                  <span
                    className={`text-[11px] px-1.5 py-0.5 rounded-xs font-semibold tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F2ECE3] text-[#8F421B]'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E4E0D8] space-y-2">
          <div
            className={`px-3 py-2 rounded-sm border text-[11px] leading-snug ${
              isSupabaseLive
                ? 'bg-[#EAF4EE] border-[#C2DEC9] text-[#1E6F43]'
                : 'bg-[#FDF4E5] border-[#EED6AE] text-[#8F5A12]'
            }`}
          >
            <div className="font-semibold">
              {isSupabaseLive ? 'Connected to Live Supabase' : 'Local Preview Mode'}
            </div>
            {adminEmail && (
              <div className="truncate opacity-85 mt-0.5">{adminEmail}</div>
            )}
          </div>

          <button
            type="button"
            onClick={onBackToStore}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-sm text-[13px] font-medium text-[#3F3B36] hover:bg-[#F2EFEA] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>View Storefront</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-sm text-xs font-medium text-[#6B665F] hover:bg-[#F2EFEA] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 sm:px-8 bg-white border-b border-[#E4E0D8] flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-md hover:bg-black/5 cursor-pointer"
              aria-label="Open admin sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-serif-display text-xl sm:text-2xl font-medium text-[#1F1F1F] truncate">
              {currentTabMeta.label}
            </h1>
          </div>

          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm border border-[#DCD6CC] text-[#1F1F1F] hover:bg-[#F6F4F0] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Store</span>
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
