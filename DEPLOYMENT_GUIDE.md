# Client Handover & Production Deployment Guide

Use this checklist each time you launch a new white-label boutique storefront for a client.

## 1. Create a Free Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project for the client.
2. Open **SQL Editor → New Query**, paste the full contents of `supabase_schema.sql` (or copy it from **Admin Panel → Integrations & Setup → View / Copy SQL Setup Script**), and click **Run**.
   - This creates `products`, `categories`, `header_links`, `orders`, `store_settings`, strict RLS policies, the public `store-assets` Storage bucket, and atomic stock RPC functions.

## 2. Create the Client Admin Account (Important Security Step)
1. Go to **Authentication → Providers → Email**.
2. Turn **OFF** "Allow new users to sign up" (or disable public signups in **Authentication → Sign In / Up**). Only invited Admin users should have access.
3. Go to **Authentication → Users → Add User → Create New User** and enter the client's Admin Email and strong password.

## 3. Connect the Storefront to Supabase
Choose either option:
- **Option A (Recommended for Production / Vercel / Netlify):**
  Set these two environment variables in your host:
  ```env
  VITE_SUPABASE_URL=https://your-project-ref.supabase.co
  VITE_SUPABASE_ANON_KEY=your-anon-public-key
  ```
- **Option B (Quick Setup inside Admin Panel):**
  1. Open `/admin` (or `#/admin`, or press `Ctrl + Shift + A`, or click the footer copyright 5 times).
  2. Sign in and open **Integrations & Setup**.
  3. Paste the **Supabase Project URL** and **Anon Public Key** and click **Save & Test Connection**.
  4. Use **Copy Production `.env` Config** to copy both variables when deploying.

> Never paste your `service_role` key anywhere in the frontend.

## 4. Configure White-Label Branding & Content
Inside **Admin Panel → Store Settings**:
1. Update **Store Name**, **Tagline**, **Logo** (direct image upload or URL), **Announcement Bar**, **WhatsApp Business Number** (with country code, e.g. `9198XXXXXXXX`), **Support Email**, **Store Address**, and **Footer Copyright Text**.
2. The header logo, browser `<title>`, WhatsApp order header, and Admin login heading update automatically.
3. Upload product and category images directly from laptop/phone (stored in the `store-assets` bucket) or paste image URLs.

## 5. Enable Razorpay Online Payments (Optional)
1. In the client's **Razorpay Dashboard**, copy the **Key ID** and **Key Secret**.
2. Set the server-side secrets in Supabase Edge Functions (never in frontend code):
   ```bash
   supabase secrets set RAZORPAY_KEY_ID=rzp_live_xxxxxxxx
   supabase secrets set RAZORPAY_KEY_SECRET=your_secret_key
   supabase secrets set ALLOWED_ORIGIN=https://your-client-domain.com
   ```
3. Deploy the two Edge Functions:
   ```bash
   supabase functions deploy create-razorpay-order
   supabase functions deploy verify-razorpay-payment
   ```
4. Inside **Admin Panel → Integrations & Setup → Razorpay Payment Gateway**:
   - Paste only the public **Razorpay Key ID**.
   - Toggle **Razorpay Online Payment** ON (WhatsApp ordering can stay ON alongside it so customers can choose).

## 6. Accessing the Hidden Admin Panel
The storefront shows **zero** Admin buttons or badges to customers. Hand these access methods privately to the client:
- URL: `https://your-client-domain.com/admin` or `https://your-client-domain.com/#/admin`
- Desktop shortcut: `Ctrl + Shift + A` (Windows/Linux) or `Cmd + Shift + A` (macOS)
- Mobile / quick access: Tap the footer copyright text **5 times** quickly.

## 7. Final Pre-Launch Checklist
- [ ] Store Name, Logo, WhatsApp Number, Email, Address, and Footer Copyright updated.
- [ ] Public signups disabled in Supabase Authentication.
- [ ] Admin Email & Password verified on `/admin`.
- [ ] One test WhatsApp order placed and confirmed in **Orders** (verifying stock deduction).
- [ ] (If Razorpay enabled) One ₹1/test-mode payment verified through both Edge Functions.
- [ ] Festival Theme set to client's desired launch theme (Classic / Diwali / Holi / Christmas / Mega Sale).
