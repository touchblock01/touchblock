import { getSupabaseClient } from '../services/supabase';

const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

export interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    contact?: string;
    email?: string;
  };
  theme?: {
    color?: string;
  };
  handler: (response: RazorpaySuccessResponse) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (res: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

let scriptPromise: Promise<boolean> | null = null;

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_SRC}"]`
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => {
        scriptPromise = null;
        resolve(false);
      });
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export interface CreateRazorpayOrderResult {
  razorpay_order_id: string;
  amount: number;
  currency: string;
  key_id: string;
  order_id: string;
  order_code: string;
}

export async function invokeCreateRazorpayOrder(
  orderCode: string
): Promise<CreateRazorpayOrderResult> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      'Online payments require connecting Supabase and deploying the Razorpay Edge Functions.'
    );
  }

  const { data, error } = await client.functions.invoke('create-razorpay-order', {
    body: { order_code: orderCode },
  });

  if (error) {
    throw new Error(error.message || 'Could not initiate online payment.');
  }

  const res = data as Partial<CreateRazorpayOrderResult> & { error?: string };
  if (res.error || !res.razorpay_order_id || !res.order_id || !res.key_id) {
    throw new Error(res.error || 'Payment server returned an incomplete response.');
  }

  return res as CreateRazorpayOrderResult;
}

export interface VerifyRazorpayResult {
  verified: boolean;
  payment_status: string;
  stock_warning?: string;
}

export async function invokeVerifyRazorpayPayment(payload: {
  order_id: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<VerifyRazorpayResult> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase client is not connected.');
  }

  const { data, error } = await client.functions.invoke('verify-razorpay-payment', {
    body: payload,
  });

  if (error) {
    throw new Error(error.message || 'Payment signature verification failed.');
  }

  const res = data as Partial<VerifyRazorpayResult> & { error?: string };
  if (res.error || !res.verified) {
    throw new Error(res.error || 'Payment verification failed.');
  }

  return res as VerifyRazorpayResult;
}
