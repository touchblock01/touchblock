import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Loader2,
  MessageCircle,
  X,
} from 'lucide-react';
import type {
  CustomerDetails,
  Order,
  OrderItem,
  PaymentMethod,
  PaymentSettings,
  StoreSettings,
} from '../types';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  formatINR,
  validateCheckoutForm,
  type CheckoutValidationErrors,
} from '../utils/commerce';
import {
  invokeCreateRazorpayOrder,
  invokeVerifyRazorpayPayment,
  loadRazorpayScript,
} from '../utils/razorpay';

interface CheckoutModalProps {
  open: boolean;
  items: OrderItem[];
  storeSettings: StoreSettings;
  paymentSettings: PaymentSettings;
  onClose: () => void;
  onPlaceOrder: (customer: CustomerDetails, paymentMethod: PaymentMethod) => Promise<Order>;
  onMarkOrderPaid: (orderCode: string, razorpayOrderId: string, razorpayPaymentId: string) => void;
}

export function CheckoutModal({
  open,
  items,
  storeSettings,
  paymentSettings,
  onClose,
  onPlaceOrder,
  onMarkOrderPaid,
}: CheckoutModalProps) {
  const [customer, setCustomer] = useState<CustomerDetails>({
    name: '',
    phone: '',
    address: '',
    city: '',
    pincode: '',
    note: '',
  });
  const [errors, setErrors] = useState<CheckoutValidationErrors>({});
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('whatsapp');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [copied, setCopied] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  useEffect(() => {
    if (open) {
      setErrors({});
      setConfirmedOrder(null);
      setCopied(false);
      setProcessing(false);
      setPaymentError('');
      if (paymentSettings.whatsappOrderEnabled) {
        setPaymentMethod('whatsapp');
      } else if (paymentSettings.onlinePaymentEnabled) {
        setPaymentMethod('razorpay');
      } else {
        setPaymentMethod('whatsapp');
      }
    }
  }, [open, paymentSettings.whatsappOrderEnabled, paymentSettings.onlinePaymentEnabled]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !processing) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, processing, onClose]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const showMethodSelector =
    paymentSettings.onlinePaymentEnabled && paymentSettings.whatsappOrderEnabled;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError('');
    const validationErrors = validateCheckoutForm(customer);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setProcessing(true);
    try {
      if (paymentMethod === 'whatsapp') {
        const order = await onPlaceOrder(customer, 'whatsapp');
        setConfirmedOrder(order);
        return;
      }

      // Online Razorpay Flow
      const createdOrder = await onPlaceOrder(customer, 'razorpay');

      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        setPaymentError(
          `Could not load Razorpay Checkout right now. Your order ${createdOrder.id} is saved — you can also complete it via WhatsApp.`
        );
        return;
      }

      const rzpOrder = await invokeCreateRazorpayOrder(createdOrder.id);

      const rzp = new window.Razorpay({
        key: paymentSettings.razorpayKeyId || rzpOrder.key_id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        name: storeSettings.storeName,
        description: `Order ${createdOrder.id}`,
        order_id: rzpOrder.razorpay_order_id,
        prefill: {
          name: customer.name,
          contact: customer.phone,
        },
        theme: {
          color: '#1B365D',
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            setPaymentError(
              `Payment window closed before completion. Order ${createdOrder.id} remains Pending Confirmation.`
            );
          },
        },
        handler: async (response) => {
          try {
            await invokeVerifyRazorpayPayment({
              order_id: rzpOrder.order_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            onMarkOrderPaid(
              createdOrder.id,
              response.razorpay_order_id,
              response.razorpay_payment_id
            );
            setConfirmedOrder({
              ...createdOrder,
              status: 'Confirmed',
              paymentStatus: 'Paid',
              stockDeducted: true,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
            });
          } catch (verifyErr) {
            setPaymentError(
              verifyErr instanceof Error
                ? verifyErr.message
                : 'Payment verification could not be completed. Please contact support.'
            );
          } finally {
            setProcessing(false);
          }
        },
      });

      rzp.on('payment.failed', (res) => {
        setProcessing(false);
        setPaymentError(
          res?.error?.description ||
            `Payment failed for order ${createdOrder.id}. Please try again or choose WhatsApp ordering.`
        );
      });

      rzp.open();
      return;
    } catch (err) {
      setPaymentError(
        err instanceof Error
          ? err.message
          : 'Could not start online payment. You can switch to Order via WhatsApp below.'
      );
    } finally {
      if (paymentMethod === 'whatsapp') {
        setProcessing(false);
      } else {
        setProcessing(false);
      }
    }
  };

  const whatsappMessage = confirmedOrder
    ? buildWhatsAppOrderMessage(confirmedOrder, storeSettings.storeName)
    : '';
  const whatsappUrl = confirmedOrder
    ? buildWhatsAppUrl(storeSettings.whatsappNumber, whatsappMessage)
    : '';

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be restricted in some frames
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={() => !processing && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div
        className="tb-modal-enter w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-sm shadow-2xl"
        style={{ backgroundColor: 'var(--tb-surface)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 py-4 border-b flex items-center justify-between sticky top-0 z-10"
          style={{
            backgroundColor: 'var(--tb-surface)',
            borderColor: 'var(--tb-border)',
          }}
        >
          <h2
            id="checkout-modal-title"
            className="font-serif-display text-xl sm:text-2xl font-medium"
            style={{ color: 'var(--tb-text)' }}
          >
            {confirmedOrder
              ? confirmedOrder.paymentStatus === 'Paid'
                ? 'Order Confirmed & Paid'
                : 'Order Saved'
              : 'Complete Your Order'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={processing}
            className="p-2 -mr-2 rounded-md hover:bg-black/5 cursor-pointer disabled:opacity-50"
            aria-label="Close checkout"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-3.5">
              <CheckCircle2
                className="w-6 h-6 shrink-0 mt-0.5"
                style={{ color: '#2E6A4F' }}
              />
              <div>
                <h3
                  className="font-serif-display text-xl font-medium"
                  style={{ color: 'var(--tb-text)' }}
                >
                  Thank you, {confirmedOrder.customer.name}
                </h3>
                <p className="text-sm mt-1" style={{ color: 'var(--tb-text-muted)' }}>
                  Order{' '}
                  <strong className="font-semibold tabular-nums" style={{ color: 'var(--tb-text)' }}>
                    {confirmedOrder.id}
                  </strong>{' '}
                  is{' '}
                  <strong style={{ color: 'var(--tb-text)' }}>
                    {confirmedOrder.status}
                  </strong>
                  {confirmedOrder.razorpayPaymentId && (
                    <span>
                      {' '}
                      · Payment Ref:{' '}
                      <code className="font-mono text-xs">{confirmedOrder.razorpayPaymentId}</code>
                    </span>
                  )}
                  .
                </p>
              </div>
            </div>

            {confirmedOrder.paymentMethod === 'whatsapp' ? (
              <div
                className="p-5 rounded-sm border space-y-4"
                style={{
                  backgroundColor: 'var(--tb-bg)',
                  borderColor: 'var(--tb-border)',
                }}
              >
                <p className="text-sm" style={{ color: 'var(--tb-text)' }}>
                  Tap below to send your pre-filled order summary to {storeSettings.storeName} on WhatsApp for instant confirmation and dispatch details.
                </p>

                <div className="flex flex-wrap gap-3">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-medium rounded-sm text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: '#1E6F43' }}
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Open WhatsApp Order</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1.5 py-3 px-4 text-xs font-medium rounded-sm border hover:bg-black/5 cursor-pointer"
                    style={{
                      borderColor: 'var(--tb-border)',
                      color: 'var(--tb-text)',
                    }}
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copied ? 'Copied' : 'Copy Message'}</span>
                  </button>
                </div>

                <pre
                  className="text-xs leading-relaxed p-4 rounded-xs border whitespace-pre-wrap font-mono overflow-x-auto"
                  style={{
                    backgroundColor: 'var(--tb-surface)',
                    borderColor: 'var(--tb-border)',
                    color: 'var(--tb-text-muted)',
                  }}
                >
                  {whatsappMessage}
                </pre>
              </div>
            ) : (
              <div
                className="p-5 rounded-sm border space-y-3"
                style={{
                  backgroundColor: 'var(--tb-bg)',
                  borderColor: 'var(--tb-border)',
                }}
              >
                <div className="flex items-center gap-2 text-sm font-medium" style={{ color: '#1E6F43' }}>
                  <CreditCard className="w-4 h-4" />
                  <span>Payment Verified ({formatINR(confirmedOrder.totalAmount)})</span>
                </div>
                <p className="text-sm" style={{ color: 'var(--tb-text-muted)' }}>
                  Your online payment has been received and your order is confirmed for dispatch. You may also share this receipt on WhatsApp for quick delivery updates.
                </p>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 py-2.5 px-4 text-xs font-medium rounded-sm border hover:bg-black/5"
                  style={{
                    borderColor: 'var(--tb-border)',
                    color: 'var(--tb-text)',
                  }}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Send Receipt on WhatsApp</span>
                </a>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 text-sm font-medium rounded-sm cursor-pointer"
                style={{
                  backgroundColor: 'var(--tb-primary)',
                  color: 'var(--tb-primary-contrast)',
                }}
              >
                Back to Storefront
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="p-6 sm:p-8 space-y-6">
            {/* Compact Order Summary */}
            <div
              className="p-4 rounded-sm border space-y-2.5"
              style={{
                backgroundColor: 'var(--tb-bg)',
                borderColor: 'var(--tb-border)',
              }}
            >
              <div className="text-xs font-semibold tracking-wide" style={{ color: 'var(--tb-text)' }}>
                Order Summary ({items.reduce((s, i) => s + i.quantity, 0)} items)
              </div>
              <div className="space-y-1.5 text-xs">
                {items.map((item) => (
                  <div
                    key={`${item.productId}-${item.variant}`}
                    className="flex justify-between gap-4"
                    style={{ color: 'var(--tb-text-muted)' }}
                  >
                    <span className="truncate">
                      {item.title} · {item.variant} × {item.quantity}
                    </span>
                    <span className="tabular-nums font-medium shrink-0" style={{ color: 'var(--tb-text)' }}>
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div
                className="pt-2.5 border-t flex justify-between text-sm font-semibold tabular-nums"
                style={{
                  borderColor: 'var(--tb-border)',
                  color: 'var(--tb-text)',
                }}
              >
                <span>Total Amount</span>
                <span>{formatINR(subtotal)}</span>
              </div>
            </div>

            {/* Customer Details Form */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="co-name"
                  className="block text-xs font-medium mb-1.5"
                  style={{ color: 'var(--tb-text)' }}
                >
                  Customer Name *
                </label>
                <input
                  id="co-name"
                  type="text"
                  value={customer.name}
                  onChange={(e) => setCustomer((c) => ({ ...c, name: e.target.value }))}
                  placeholder="e.g. Priya Sharma"
                  className="w-full px-3 py-2.5 text-sm rounded-sm border focus:outline-none"
                  style={{
                    backgroundColor: 'var(--tb-surface)',
                    borderColor: errors.name ? '#B53324' : 'var(--tb-border)',
                  }}
                />
                {errors.name && (
                  <p className="mt-1 text-xs" style={{ color: '#B53324' }}>
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="co-phone"
                  className="block text-xs font-medium mb-1.5"
                  style={{ color: 'var(--tb-text)' }}
                >
                  WhatsApp / Mobile Number *
                </label>
                <input
                  id="co-phone"
                  type="tel"
                  value={customer.phone}
                  onChange={(e) => setCustomer((c) => ({ ...c, phone: e.target.value }))}
                  placeholder="e.g. 98290 12345"
                  className="w-full px-3 py-2.5 text-sm rounded-sm border focus:outline-none"
                  style={{
                    backgroundColor: 'var(--tb-surface)',
                    borderColor: errors.phone ? '#B53324' : 'var(--tb-border)',
                  }}
                />
                {errors.phone && (
                  <p className="mt-1 text-xs" style={{ color: '#B53324' }}>
                    {errors.phone}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="co-address"
                  className="block text-xs font-medium mb-1.5"
                  style={{ color: 'var(--tb-text)' }}
                >
                  Full Delivery Address *
                </label>
                <textarea
                  id="co-address"
                  rows={2}
                  value={customer.address}
                  onChange={(e) => setCustomer((c) => ({ ...c, address: e.target.value }))}
                  placeholder="House / Flat No., Street, Landmark"
                  className="w-full px-3 py-2.5 text-sm rounded-sm border focus:outline-none resize-none"
                  style={{
                    backgroundColor: 'var(--tb-surface)',
                    borderColor: errors.address ? '#B53324' : 'var(--tb-border)',
                  }}
                />
                {errors.address && (
                  <p className="mt-1 text-xs" style={{ color: '#B53324' }}>
                    {errors.address}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="co-city"
                  className="block text-xs font-medium mb-1.5"
                  style={{ color: 'var(--tb-text)' }}
                >
                  City *
                </label>
                <input
                  id="co-city"
                  type="text"
                  value={customer.city}
                  onChange={(e) => setCustomer((c) => ({ ...c, city: e.target.value }))}
                  placeholder="e.g. Jaipur"
                  className="w-full px-3 py-2.5 text-sm rounded-sm border focus:outline-none"
                  style={{
                    backgroundColor: 'var(--tb-surface)',
                    borderColor: errors.city ? '#B53324' : 'var(--tb-border)',
                  }}
                />
                {errors.city && (
                  <p className="mt-1 text-xs" style={{ color: '#B53324' }}>
                    {errors.city}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="co-pincode"
                  className="block text-xs font-medium mb-1.5"
                  style={{ color: 'var(--tb-text)' }}
                >
                  Pincode *
                </label>
                <input
                  id="co-pincode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={customer.pincode}
                  onChange={(e) => setCustomer((c) => ({ ...c, pincode: e.target.value }))}
                  placeholder="e.g. 302001"
                  className="w-full px-3 py-2.5 text-sm rounded-sm border focus:outline-none tabular-nums"
                  style={{
                    backgroundColor: 'var(--tb-surface)',
                    borderColor: errors.pincode ? '#B53324' : 'var(--tb-border)',
                  }}
                />
                {errors.pincode && (
                  <p className="mt-1 text-xs" style={{ color: '#B53324' }}>
                    {errors.pincode}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="co-note"
                  className="block text-xs font-medium mb-1.5"
                  style={{ color: 'var(--tb-text)' }}
                >
                  Order Note (Optional)
                </label>
                <input
                  id="co-note"
                  type="text"
                  value={customer.note}
                  onChange={(e) => setCustomer((c) => ({ ...c, note: e.target.value }))}
                  placeholder="Gift wrap request, delivery preference, etc."
                  className="w-full px-3 py-2.5 text-sm rounded-sm border focus:outline-none"
                  style={{
                    backgroundColor: 'var(--tb-surface)',
                    borderColor: 'var(--tb-border)',
                  }}
                />
              </div>
            </div>

            {/* Dynamic Payment Method Selector */}
            {showMethodSelector && (
              <fieldset className="space-y-2.5">
                <legend
                  className="text-xs font-semibold tracking-wide"
                  style={{ color: 'var(--tb-text)' }}
                >
                  Select Payment Method
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    className="flex items-start gap-3 p-3.5 rounded-sm border cursor-pointer transition-colors"
                    style={{
                      borderColor:
                        paymentMethod === 'whatsapp'
                          ? 'var(--tb-primary)'
                          : 'var(--tb-border)',
                      backgroundColor:
                        paymentMethod === 'whatsapp'
                          ? 'var(--tb-surface-alt)'
                          : 'var(--tb-surface)',
                    }}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="whatsapp"
                      checked={paymentMethod === 'whatsapp'}
                      onChange={() => {
                        setPaymentMethod('whatsapp');
                        setPaymentError('');
                      }}
                      className="mt-0.5"
                    />
                    <div>
                      <span className="block text-sm font-medium" style={{ color: 'var(--tb-text)' }}>
                        Order via WhatsApp (Confirm Manually)
                      </span>
                      <span className="block text-xs mt-0.5" style={{ color: 'var(--tb-text-muted)' }}>
                        Confirm stock &amp; pay after studio reply
                      </span>
                    </div>
                  </label>

                  <label
                    className="flex items-start gap-3 p-3.5 rounded-sm border cursor-pointer transition-colors"
                    style={{
                      borderColor:
                        paymentMethod === 'razorpay'
                          ? 'var(--tb-primary)'
                          : 'var(--tb-border)',
                      backgroundColor:
                        paymentMethod === 'razorpay'
                          ? 'var(--tb-surface-alt)'
                          : 'var(--tb-surface)',
                    }}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="razorpay"
                      checked={paymentMethod === 'razorpay'}
                      onChange={() => {
                        setPaymentMethod('razorpay');
                        setPaymentError('');
                      }}
                      className="mt-0.5"
                    />
                    <div>
                      <span className="block text-sm font-medium" style={{ color: 'var(--tb-text)' }}>
                        Pay Online Instantly (UPI / Cards via {paymentSettings.providerName})
                      </span>
                      <span className="block text-xs mt-0.5" style={{ color: 'var(--tb-text-muted)' }}>
                        Instant payment verification &amp; order confirmation
                      </span>
                    </div>
                  </label>
                </div>
              </fieldset>
            )}

            {paymentError && (
              <div className="p-3.5 rounded-sm bg-[#FCEEEE] border border-[#ECC7C7] text-xs text-[#A62B2B] leading-relaxed">
                {paymentError}
              </div>
            )}

            <button
              type="submit"
              disabled={processing}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-medium rounded-sm text-white transition-opacity hover:opacity-90 disabled:opacity-65 cursor-pointer"
              style={{
                backgroundColor:
                  paymentMethod === 'whatsapp' ? '#1E6F43' : 'var(--tb-primary)',
              }}
            >
              {processing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : paymentMethod === 'whatsapp' ? (
                <MessageCircle className="w-4 h-4" />
              ) : (
                <CreditCard className="w-4 h-4" />
              )}
              <span>
                {processing
                  ? 'Processing Order...'
                  : paymentMethod === 'whatsapp'
                  ? `Place Order via WhatsApp · ${formatINR(subtotal)}`
                  : `Pay Online via ${paymentSettings.providerName} · ${formatINR(subtotal)}`}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
