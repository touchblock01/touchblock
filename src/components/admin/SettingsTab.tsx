import { useState } from 'react';
import { ArrowRight, KeyRound, Loader2, RotateCcw } from 'lucide-react';
import { changeLocalAdminPassword, getSupabaseClient } from '../../services/supabase';
import type { StoreSettings } from '../../types';
import { ImageUploadField } from '../ImageUploadField';

interface SettingsTabProps {
  storeSettings: StoreSettings;
  isSupabaseLive: boolean;
  onUpdateStoreSettings: (patch: Partial<StoreSettings>) => void;
  onOpenIntegrations: () => void;
  onResetDemoData: () => void;
}

export function SettingsTab({
  storeSettings,
  isSupabaseLive,
  onUpdateStoreSettings,
  onOpenIntegrations,
  onResetDemoData,
}: SettingsTabProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  // Change password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (newPassword.length < 8) {
      setPwError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwError('New passwords do not match.');
      return;
    }

    setPwBusy(true);
    try {
      const client = isSupabaseLive ? getSupabaseClient() : null;
      if (client) {
        const { error } = await client.auth.updateUser({ password: newPassword });
        if (error) {
          setPwError(error.message);
          return;
        }
        setPwSuccess('Your Supabase Admin password has been updated.');
      } else {
        const result = await changeLocalAdminPassword(currentPassword, newPassword);
        if (!result.ok) {
          setPwError(result.error || 'Could not update password.');
          return;
        }
        setPwSuccess('Your Admin password has been updated.');
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* White-Label Store Identity */}
      <section className="bg-white border border-[#E4E0D8] rounded-sm p-6 space-y-5">
        <div>
          <h2 className="font-serif-display text-lg font-medium text-[#1F1F1F]">
            White-Label Branding &amp; Store Details
          </h2>
          <p className="text-xs text-[#6B665F] mt-0.5">
            Changes update the storefront header, browser title, footer copyright, WhatsApp order header, and Admin login heading immediately.
          </p>
        </div>

        <ImageUploadField
          label="Store Logo (Optional)"
          value={storeSettings.logoUrl}
          onChange={(nextUrl) => onUpdateStoreSettings({ logoUrl: nextUrl })}
          folder="branding"
          placeholder="https://... or upload PNG/WebP logo"
          helpText="Displays neatly next to your Store Name in the header and footer."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="st-name" className="block text-xs font-medium mb-1">
              Store Name
            </label>
            <input
              id="st-name"
              type="text"
              value={storeSettings.storeName}
              onChange={(e) => onUpdateStoreSettings({ storeName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div>
            <label htmlFor="st-tagline" className="block text-xs font-medium mb-1">
              Tagline
            </label>
            <input
              id="st-tagline"
              type="text"
              value={storeSettings.tagline}
              onChange={(e) => onUpdateStoreSettings({ tagline: e.target.value })}
              placeholder="e.g. Handcrafted Cotton Living"
              className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div>
            <label htmlFor="st-wa" className="block text-xs font-medium mb-1">
              WhatsApp Business Number (with country code)
            </label>
            <input
              id="st-wa"
              type="tel"
              value={storeSettings.whatsappNumber}
              onChange={(e) => onUpdateStoreSettings({ whatsappNumber: e.target.value })}
              placeholder="919829012345"
              className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm tabular-nums focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div>
            <label htmlFor="st-email" className="block text-xs font-medium mb-1">
              Support Email
            </label>
            <input
              id="st-email"
              type="email"
              value={storeSettings.supportEmail}
              onChange={(e) => onUpdateStoreSettings({ supportEmail: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div>
            <label htmlFor="st-address" className="block text-xs font-medium mb-1">
              Store Address
            </label>
            <input
              id="st-address"
              type="text"
              value={storeSettings.cityLocation}
              onChange={(e) => onUpdateStoreSettings({ cityLocation: e.target.value })}
              placeholder="City, State"
              className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div>
            <label htmlFor="st-ship" className="block text-xs font-medium mb-1">
              Free Shipping Threshold (₹)
            </label>
            <input
              id="st-ship"
              type="number"
              min="0"
              value={storeSettings.freeShippingThreshold}
              onChange={(e) =>
                onUpdateStoreSettings({
                  freeShippingThreshold: Number(e.target.value) || 0,
                })
              }
              className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm tabular-nums focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="st-announce" className="block text-xs font-medium mb-1">
              Default Announcement Bar Text
            </label>
            <input
              id="st-announce"
              type="text"
              value={storeSettings.defaultAnnouncementText}
              onChange={(e) =>
                onUpdateStoreSettings({ defaultAnnouncementText: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="st-footer" className="block text-xs font-medium mb-1">
              Footer Copyright Text
            </label>
            <input
              id="st-footer"
              type="text"
              value={storeSettings.footerText}
              onChange={(e) => onUpdateStoreSettings({ footerText: e.target.value })}
              placeholder="© 2026 Your Store. All rights reserved."
              className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
            />
          </div>
        </div>
      </section>

      {/* Link to Integrations & Payments */}
      <section className="bg-white border border-[#E4E0D8] rounded-sm p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-display text-lg font-medium text-[#1F1F1F]">
            Supabase &amp; Razorpay Payment Settings
          </h2>
          <p className="text-xs text-[#6B665F] mt-0.5">
            Configure your Supabase database connection, SQL schema, WhatsApp toggle, and Razorpay Key ID in the Integrations &amp; Setup tab.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenIntegrations}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer"
        >
          <span>Open Integrations &amp; Setup</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* Change Admin Password */}
      <section className="bg-white border border-[#E4E0D8] rounded-sm p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-sm bg-[#F2EFEA] text-[#1B365D]">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif-display text-lg font-medium text-[#1F1F1F]">
              Change Admin Password
            </h2>
            <p className="text-xs text-[#6B665F]">
              {isSupabaseLive
                ? 'Updates your signed-in Supabase administrator password.'
                : 'Updates your hashed administrator password stored for Local Preview Mode.'}
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordChange} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          {!isSupabaseLive && (
            <div>
              <label htmlFor="pw-current" className="block text-xs font-medium mb-1">
                Current Password
              </label>
              <input
                id="pw-current"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
              />
            </div>
          )}

          <div>
            <label htmlFor="pw-new" className="block text-xs font-medium mb-1">
              New Password
            </label>
            <input
              id="pw-new"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div>
            <label htmlFor="pw-confirm" className="block text-xs font-medium mb-1">
              Confirm New Password
            </label>
            <input
              id="pw-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              {pwError && <span className="text-[#B53324]">{pwError}</span>}
              {pwSuccess && <span className="text-[#1E6F43]">{pwSuccess}</span>}
            </div>
            <button
              type="submit"
              disabled={pwBusy}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-sm border border-[#1B365D] text-[#1B365D] hover:bg-[#F2EFEA] disabled:opacity-60 cursor-pointer"
            >
              {pwBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Update Password</span>
            </button>
          </div>
        </form>
      </section>

      {/* Reset Demo Data */}
      <section className="bg-white border border-[#E4E0D8] rounded-sm p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-display text-lg font-medium text-[#1F1F1F]">
            Reset Local Sample Data
          </h2>
          <p className="text-xs text-[#6B665F]">
            Restores the starter sample catalog, categories, header links, orders, and theme defaults in local storage.
          </p>
        </div>

        {confirmReset ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetDemoData();
                setConfirmReset(false);
              }}
              className="px-4 py-2 text-xs font-medium rounded-sm bg-[#B53324] text-white cursor-pointer"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-2 text-xs border border-[#DCD6CC] rounded-sm cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm border border-[#ECC7C7] bg-[#FCEEEE] text-[#A62B2B] hover:bg-[#F9E1E1] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Sample Data</span>
          </button>
        )}
      </section>
    </div>
  );
}
