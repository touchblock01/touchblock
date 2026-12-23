// Supabase Edge Function: create-razorpay-order
// Deploy with: supabase functions deploy create-razorpay-order
// Required Edge Function Secrets (set via Dashboard or `supabase secrets set`):
//   RAZORPAY_KEY_ID
//   RAZORPAY_KEY_SECRET
//   SUPABASE_URL
//   SUPABASE_SERVICE_ROLE_KEY
// Optional:
//   ALLOWED_ORIGIN (comma-separated allowed origins, e.g. https://shop.example.com)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') || '';
  const allowedRaw = Deno.env.get('ALLOWED_ORIGIN') || '';
  const allowedList = allowedRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const allowOrigin =
    allowedList.length === 0
      ? origin || '*'
      : allowedList.includes(origin)
      ? origin
      : allowedList[0];

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const { order_id, order_code } = (await req.json()) as {
      order_id?: string;
      order_code?: string;
    };

    if (!order_id && !order_code) {
      return new Response(
        JSON.stringify({ error: 'order_id or order_code is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID');
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (
      !razorpayKeyId ||
      !razorpayKeySecret ||
      !supabaseUrl ||
      !supabaseServiceKey
    ) {
      return new Response(
        JSON.stringify({
          error:
            'Razorpay server secrets are not configured in Supabase Edge Functions.',
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Always read authoritative order amount from DB (never trust client amount)
    let query = adminClient
      .from('orders')
      .select('id, order_code, total_amount, payment_status');

    query = order_id ? query.eq('id', order_id) : query.eq('order_code', order_code!);

    const { data: order, error: orderError } = await query.single();

    if (orderError || !order) {
      return new Response(JSON.stringify({ error: 'Order not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (order.payment_status === 'Paid') {
      return new Response(
        JSON.stringify({ error: 'This order has already been paid.' }),
        {
          status: 409,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const amountPaise = Math.round(Number(order.total_amount) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise <= 0) {
      return new Response(JSON.stringify({ error: 'Invalid order total' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const basicAuth = btoa(`${razorpayKeyId}:${razorpayKeySecret}`);
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: order.order_code,
        notes: {
          order_id: order.id,
          order_code: order.order_code,
        },
      }),
    });

    const rzpData = await rzpRes.json();
    if (!rzpRes.ok || !rzpData.id) {
      return new Response(
        JSON.stringify({
          error: rzpData?.error?.description || 'Failed to create Razorpay order',
        }),
        {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    await adminClient
      .from('orders')
      .update({
        razorpay_order_id: rzpData.id,
        payment_method: 'razorpay',
      })
      .eq('id', order.id);

    return new Response(
      JSON.stringify({
        razorpay_order_id: rzpData.id,
        amount: rzpData.amount,
        currency: rzpData.currency || 'INR',
        key_id: razorpayKeyId,
        order_id: order.id,
        order_code: order.order_code,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Unexpected server error',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
