import { useState } from 'react';
import { ChevronDown, ChevronUp, MessageCircle, Search } from 'lucide-react';
import type { Order, OrderStatus } from '../../types';
import { buildCustomerWhatsAppUrl, formatINR } from '../../utils/commerce';

interface OrdersTabProps {
  orders: Order[];
  storeName: string;
  onUpdateStatus: (orderId: string, nextStatus: OrderStatus) => void;
}

const ALL_STATUSES: OrderStatus[] = [
  'Pending Confirmation',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

function statusStyle(status: OrderStatus): string {
  switch (status) {
    case 'Pending Confirmation':
      return 'bg-[#FDF4E5] text-[#8F5A12] border-[#EED6AE]';
    case 'Confirmed':
      return 'bg-[#E9F0F8] text-[#1B365D] border-[#C5D6EA]';
    case 'Shipped':
      return 'bg-[#EEF0F9] text-[#354488] border-[#CDD4EC]';
    case 'Delivered':
      return 'bg-[#EAF4EE] text-[#1E6F43] border-[#C2DEC9]';
    case 'Cancelled':
      return 'bg-[#FCEEEE] text-[#A62B2B] border-[#ECC7C7]';
  }
}

export function OrdersTab({ orders, storeName, onUpdateStatus }: OrdersTabProps) {
  const [filterStatus, setFilterStatus] = useState<'all' | OrderStatus>('all');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = [...orders]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .filter((order) => {
      if (filterStatus !== 'all' && order.status !== filterStatus) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        order.id.toLowerCase().includes(q) ||
        order.customer.name.toLowerCase().includes(q) ||
        order.customer.phone.includes(q) ||
        order.customer.city.toLowerCase().includes(q)
      );
    });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6B665F]" />
          <label htmlFor="admin-order-search" className="sr-only">
            Search orders
          </label>
          <input
            id="admin-order-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order ID, name, phone, city..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', ...ALL_STATUSES] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm border cursor-pointer whitespace-nowrap transition-colors ${
                filterStatus === status
                  ? 'bg-[#1B365D] text-white border-[#1B365D]'
                  : 'bg-white text-[#4A4640] border-[#DCD6CC] hover:bg-[#F2EFEA]'
              }`}
            >
              {status === 'all' ? 'All Orders' : status}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-[#6B665F]">
        Changing an order from <strong>Pending Confirmation</strong> to{' '}
        <strong>Confirmed</strong> automatically deducts product stock and adds the
        amount to Confirmed Sales Reports. Cancelling restores deducted stock.
      </p>

      <div className="bg-white border border-[#E4E0D8] rounded-sm overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-[#E4E0D8] bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-[#6B665F]">
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Items</th>
              <th className="py-3 px-4 text-right">Total</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECE7DF] text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[#6B665F]">
                  No orders match the current filter.
                </td>
              </tr>
            ) : (
              filtered.map((order) => {
                const isExpanded = expandedId === order.id;
                const customerWaUrl = buildCustomerWhatsAppUrl(order, storeName);
                return (
                  <tr key={order.id} className="align-top hover:bg-[#FCFBF9]">
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : order.id)}
                        className="inline-flex items-center gap-1 font-semibold text-[#1B365D] tabular-nums hover:underline cursor-pointer"
                      >
                        {order.id}
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <div className="text-[11px] text-[#6B665F] mt-0.5 tabular-nums">
                        {new Date(order.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                      <div className="text-[11px] text-[#6B665F]">
                        {order.paymentMethod === 'online' || order.paymentMethod === 'razorpay'
                          ? 'Online / Razorpay'
                          : 'WhatsApp Order'}
                      </div>
                      {order.paymentStatus && (
                        <div
                          className={`inline-block mt-1 px-1.5 py-0.5 text-[10px] font-semibold rounded-xs border ${
                            order.paymentStatus === 'Paid'
                              ? 'bg-[#EAF4EE] text-[#1E6F43] border-[#C2DEC9]'
                              : order.paymentStatus === 'Failed'
                              ? 'bg-[#FCEEEE] text-[#A62B2B] border-[#ECC7C7]'
                              : 'bg-[#FDF4E5] text-[#8F5A12] border-[#EED6AE]'
                          }`}
                        >
                          {order.paymentStatus}
                        </div>
                      )}
                      {isExpanded && order.razorpayPaymentId && (
                        <div className="text-[10px] font-mono text-[#6B665F] mt-1">
                          {order.razorpayPaymentId}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#1F1F1F]">
                        {order.customer.name}
                      </div>
                      <div className="text-xs text-[#6B665F] tabular-nums">
                        {order.customer.phone} · {order.customer.city}
                      </div>
                      {isExpanded && (
                        <div className="mt-2 p-2.5 bg-[#FAF8F5] border border-[#E6DFD5] rounded-xs text-xs text-[#4A4640] space-y-1">
                          <p>
                            {order.customer.address}, {order.customer.city} -{' '}
                            {order.customer.pincode}
                          </p>
                          {order.customer.note && (
                            <p className="italic">Note: {order.customer.note}</p>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="text-xs text-[#3F3B36]">
                        {order.items.reduce((s, i) => s + i.quantity, 0)} piece(s)
                      </div>
                      {isExpanded ? (
                        <ul className="mt-1.5 space-y-1 text-xs text-[#5C5750]">
                          {order.items.map((item, idx) => (
                            <li key={idx}>
                              {item.title} ({item.variant}) × {item.quantity} ·{' '}
                              {formatINR(item.price * item.quantity)}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-[11px] text-[#6B665F] truncate max-w-[200px]">
                          {order.items.map((i) => i.title).join(', ')}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-[#1F1F1F]">
                      {formatINR(order.totalAmount)}
                    </td>

                    <td className="py-3.5 px-4">
                      <label htmlFor={`status-${order.id}`} className="sr-only">
                        Order status for {order.id}
                      </label>
                      <select
                        id={`status-${order.id}`}
                        value={order.status}
                        onChange={(e) =>
                          onUpdateStatus(order.id, e.target.value as OrderStatus)
                        }
                        className={`text-xs font-medium px-2.5 py-1.5 rounded-sm border cursor-pointer focus:outline-none ${statusStyle(
                          order.status
                        )}`}
                      >
                        {ALL_STATUSES.map((s) => (
                          <option key={s} value={s} className="bg-white text-[#1F1F1F]">
                            {s}
                          </option>
                        ))}
                      </select>
                      <div className="text-[10px] text-[#6B665F] mt-1">
                        {order.stockDeducted ? 'Stock deducted' : 'Stock untouched'}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <a
                        href={customerWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border border-[#C2DEC9] bg-[#F2F9F4] text-[#1E6F43] hover:bg-[#E4F2E8] whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
