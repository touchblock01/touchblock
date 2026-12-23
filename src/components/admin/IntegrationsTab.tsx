import { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  CreditCard,
  Database,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import schemaSql from '../../../supabase_schema.sql?raw';
import {
  clearSupabaseConfig,
  getSupabaseConfig,
  saveSupabaseConfig,
  testSupabaseConnection,
} from '../../services/supabase';
import type { PaymentSettings } from '../../types';

interface IntegrationsTabProps {
  paymentSettings: PaymentSettings;
  isSupabaseLive: boolean;
  onUpdatePaymentSettings: (patch: Partial<PaymentSettings>) => void;
  onConnectionChanged: (connected: boolean) => void;
}

export function IntegrationsTab({
  paymentSettings,
  isSupabaseLive,
  onUpdatePaymentSettings,
  onConnectionChanged,
}: IntegrationsTabProps) {
  const initialCfg = getSupabaseConfig();
  const [supabaseUrl, setSupabaseUrl] = useState(initialCfg.url);
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(initialCfg.anonKey);
  const [testing, setTesting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [statusOk, setStatusOk] = useState<boolean | null>(
    isSupabaseLive ? true : null
  );
  const [sqlModalOpen, setSqlModalOpen] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [copiedEnv, setCopiedEnv] = useState(false);

  const handleSaveAndTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setTesting(true);
    setStatusMessage('');
    try {
      const result = await testSupabaseConnection(supabaseUrl, supabaseAnonKey);
      setStatusOk(result.connected);
      setStatusMessage(result.message);
      if (result.connected) {
        saveSupabaseConfig(supabaseUrl, supabaseAnonKey);
        onConnectionChanged(true);
      }
    } finally {
      setTesting(false);
    }
  };

  const handleDisconnect = () => {
    clearSupabaseConfig();
    setSupabaseUrl('');
    setSupabaseAnonKey('');
    setStatusOk(null);
    setStatusMessage('Disconnected. Switched back to Local Preview Mode.');
    onConnectionChanged(false);
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(schemaSql);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // Clipboard may be blocked in restricted iframes
    }
  };

  const handleCopyEnv = async () => {
    const envLines = [
      `VITE_SUPABASE_URL="${supabaseUrl.trim() || 'https://your-project-id.supabase.co'}"`,
      `VITE_SUPABASE_ANON_KEY="${supabaseAnonKey.trim() || 'your-supabase-anon-public-key'}"`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(envLines);
      setCopiedEnv(true);
      setTimeout(() => setCopiedEnv(false), 2000);
    } catch {
      // Clipboard may be blocked in restricted iframes
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Section A: Supabase Database & Storage Connection */}
      <section className="bg-white border border-[#E4E0D8] rounded-sm p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-sm bg-[#F2EFEA] text-[#1B365D]">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif-display text-lg font-medium text-[#1F1F1F]">
                Supabase Database &amp; Storage
              </h2>
              <p className="text-xs text-[#6B665F] mt-0.5">
                Connect your free Supabase project for live PostgreSQL data, Admin authentication, and direct image uploads.
              </p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-xs border ${
              isSupabaseLive
                ? 'bg-[#EAF4EE] text-[#1E6F43] border-[#C2DEC9]'
                : 'bg-[#FDF4E5] text-[#8F5A12] border-[#EED6AE]'
            }`}
          >
            {isSupabaseLive ? 'Connected to Live Supabase' : 'Local Preview Mode'}
          </span>
        </div>

        <form onSubmit={handleSaveAndTest} className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label htmlFor="sb-url" className="block text-xs font-medium mb-1">
                Supabase Project URL
              </label>
              <input
                id="sb-url"
                type="url"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
                placeholder="https://your-project-ref.supabase.co"
                className="w-full px-3 py-2 text-sm font-mono border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
              />
            </div>

            <div>
              <label htmlFor="sb-anon" className="block text-xs font-medium mb-1">
                Supabase Anon Public Key
              </label>
              <input
                id="sb-anon"
                type="text"
                value={supabaseAnonKey}
                onChange={(e) => setSupabaseAnonKey(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                className="w-full px-3 py-2 text-sm font-mono border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
              />
              <p className="mt-1 text-[11px] text-[#6B665F]">
                Use only the public <code className="font-mono">anon</code> key here. Never paste your <code className="font-mono">service_role</code> key in the browser.
              </p>
            </div>
          </div>

          {statusMessage && (
            <div
              className={`p-3 text-xs rounded-sm border ${
                statusOk
                  ? 'bg-[#EAF4EE] text-[#1E6F43] border-[#C2DEC9]'
                  : statusOk === false
                  ? 'bg-[#FCEEEE] text-[#A62B2B] border-[#ECC7C7]'
                  : 'bg-[#F6F5F2] text-[#4A4640] border-[#DCD6CC]'
              }`}
            >
              {statusMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={testing}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-sm bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 cursor-pointer"
            >
              {testing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save &amp; Test Connection</span>
            </button>

            <button
              type="button"
              onClick={() => setSqlModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm border border-[#DCD6CC] bg-white hover:bg-[#F2EFEA] cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>View / Copy SQL Setup Script</span>
            </button>

            <button
              type="button"
              onClick={handleCopyEnv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm border border-[#DCD6CC] bg-white hover:bg-[#F2EFEA] cursor-pointer"
            >
              {copiedEnv ? (
                <Check className="w-3.5 h-3.5 text-[#1E6F43]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedEnv ? 'Copied .env' : 'Copy Production .env Config'}</span>
            </button>

            {initialCfg.source === 'storage' && (
              <button
                type="button"
                onClick={handleDisconnect}
                className="ml-auto px-3 py-2 text-xs font-medium text-[#A62B2B] hover:underline cursor-pointer"
              >
                Disconnect
              </button>
            )}
          </div>
        </form>

        {initialCfg.source === 'env' && (
          <p className="text-[11px] text-[#1E6F43] bg-[#EAF4EE] border border-[#C2DEC9] rounded-sm px-3 py-2">
            Production environment variables (<code className="font-mono">VITE_SUPABASE_URL</code> &amp; <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>) are active from your deployment host.
          </p>
        )}
      </section>

      {/* Section B: Razorpay Payment Gateway */}
      <section className="bg-white border border-[#E4E0D8] rounded-sm p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-sm bg-[#F2EFEA] text-[#1B365D]">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif-display text-lg font-medium text-[#1F1F1F]">
              Checkout &amp; Razorpay Payment Gateway
            </h2>
            <p className="text-xs text-[#6B665F] mt-0.5">
              WhatsApp ordering is ON by default. Enable Razorpay when your Supabase Edge Functions are deployed.
            </p>
          </div>
        </div>

        <div className="space-y-4 divide-y divide-[#ECE7DF]">
          <div className="flex items-center justify-between gap-4 pb-4">
            <div>
              <p className="text-sm font-medium text-[#1F1F1F]">
                WhatsApp Ordering
              </p>
              <p className="text-xs text-[#6B665F]">
                Sends formatted order summary with unique Order ID directly to WhatsApp.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={paymentSettings.whatsappOrderEnabled}
                onChange={(e) =>
                  onUpdatePaymentSettings({ whatsappOrderEnabled: e.target.checked })
                }
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-[#D6D0C5] peer-focus:outline-none rounded-full peer peer-checked:bg-[#1E6F43] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
            </label>
          </div>

          <div className="pt-4 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#1F1F1F]">
                  Razorpay Online Payment (UPI / Cards)
                </p>
                <p className="text-xs text-[#6B665F]">
                  Shows a radio selector at checkout so customers can pay online or order via WhatsApp.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={paymentSettings.onlinePaymentEnabled}
                  onChange={(e) =>
                    onUpdatePaymentSettings({ onlinePaymentEnabled: e.target.checked })
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[#D6D0C5] peer-focus:outline-none rounded-full peer peer-checked:bg-[#1B365D] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label htmlFor="int-rzp-key" className="block text-xs font-medium mb-1">
                  Razorpay Key ID (Publishable)
                </label>
                <input
                  id="int-rzp-key"
                  type="text"
                  value={paymentSettings.razorpayKeyId}
                  onChange={(e) =>
                    onUpdatePaymentSettings({ razorpayKeyId: e.target.value.trim() })
                  }
                  placeholder="rzp_live_xxxxxxxxxxxxxx"
                  className="w-full px-3 py-2 text-sm font-mono border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
                />
              </div>

              <div>
                <label htmlFor="int-rzp-label" className="block text-xs font-medium mb-1">
                  Checkout Display Label
                </label>
                <input
                  id="int-rzp-label"
                  type="text"
                  value={paymentSettings.providerName}
                  onChange={(e) =>
                    onUpdatePaymentSettings({ providerName: e.target.value })
                  }
                  placeholder="Razorpay"
                  className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
                />
              </div>
            </div>

            <div className="p-4 rounded-sm bg-[#FAF8F5] border border-[#E4E0D8] flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#1B365D] shrink-0 mt-0.5" />
              <div className="text-xs text-[#4A4640] leading-relaxed space-y-1.5">
                <p className="font-semibold text-[#1F1F1F]">
                  Security Note: RAZORPAY_KEY_SECRET stays server-side
                </p>
                <p>
                  Never enter your Razorpay Secret Key in the browser. Add <code className="font-mono">RAZORPAY_KEY_ID</code>, <code className="font-mono">RAZORPAY_KEY_SECRET</code>, and <code className="font-mono">ALLOWED_ORIGIN</code> in <strong>Supabase Dashboard → Edge Functions → Secrets</strong> (or via CLI):
                </p>
                <pre className="p-2.5 bg-white border border-[#DCD6CC] rounded-xs font-mono text-[11px] overflow-x-auto">
{`supabase secrets set RAZORPAY_KEY_ID=rzp_live_xxx RAZORPAY_KEY_SECRET=your_secret ALLOWED_ORIGIN=https://yourstore.com`}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SQL Setup Script Modal */}
      {sqlModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
          onClick={() => setSqlModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Supabase SQL setup script"
        >
          <div
            className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-white rounded-sm shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E4E0D8] flex items-center justify-between gap-4">
              <div>
                <h3 className="font-serif-display text-lg font-medium text-[#1F1F1F]">
                  supabase_schema.sql
                </h3>
                <p className="text-xs text-[#6B665F]">
                  Paste into Supabase Dashboard → SQL Editor → Run to create all tables, RLS policies, storage bucket, and atomic stock RPCs.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopySql}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm bg-[#1B365D] text-white cursor-pointer"
                >
                  {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSql ? 'Copied' : 'Copy SQL'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSqlModalOpen(false)}
                  className="p-1.5 rounded hover:bg-black/5 cursor-pointer"
                  aria-label="Close SQL modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-4 overflow-y-auto bg-[#FAF8F5] flex-1">
              <pre className="text-[11px] leading-relaxed font-mono text-[#222222] whitespace-pre overflow-x-auto">
                {schemaSql}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
