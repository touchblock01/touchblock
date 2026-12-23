import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, Clock, IndianRupee, ShoppingBag } from 'lucide-react';
import type { Category, Order, Product } from '../../types';
import { computeSalesMetrics, formatINR } from '../../utils/commerce';

interface DashboardTabProps {
  orders: Order[];
  products: Product[];
  categories: Category[];
  onNavigateTab: (tab: 'orders' | 'products') => void;
}

const CHART_COLORS = ['#1B365D', '#B08D57', '#4B6B8A', '#8E5A46', '#5F7A61'];

export function DashboardTab({
  orders,
  products,
  categories,
  onNavigateTab,
}: DashboardTabProps) {
  const [granularity, setGranularity] = useState<'daily' | 'monthly'>('daily');
  const metrics = computeSalesMetrics(orders, products, categories);

  const chartData =
    granularity === 'daily' ? metrics.dailyRevenue : metrics.monthlyRevenue;

  const kpis = [
    {
      label: 'Confirmed Revenue',
      value: formatINR(metrics.confirmedRevenue),
      sub: 'Confirmed, shipped & delivered',
      icon: IndianRupee,
    },
    {
      label: 'Total Orders',
      value: String(metrics.totalOrders),
      sub: 'All channels combined',
      icon: ShoppingBag,
    },
    {
      label: 'Pending WhatsApp',
      value: String(metrics.pendingOrders),
      sub: 'Awaiting studio confirmation',
      icon: Clock,
    },
    {
      label: 'Confirmed & Delivered',
      value: String(metrics.confirmedOrDeliveredOrders),
      sub: 'Stock deducted & counted',
      icon: CheckCircle2,
    },
    {
      label: 'Low Stock Alerts',
      value: String(metrics.lowStockProducts.length + metrics.outOfStockProducts.length),
      sub: `${metrics.outOfStockProducts.length} out · ${metrics.lowStockProducts.length} low (≤5)`,
      icon: AlertTriangle,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white border border-[#E4E0D8] rounded-sm p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2 text-[#6B665F]">
                <span className="text-xs font-medium">{kpi.label}</span>
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.6} />
              </div>
              <p className="mt-3 text-2xl font-semibold text-[#1F1F1F] tabular-nums">
                {kpi.value}
              </p>
              <p className="mt-1 text-[11px] text-[#6B665F]">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Revenue Chart */}
        <section className="lg:col-span-7 bg-white border border-[#E4E0D8] rounded-sm p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="font-serif-display text-lg font-medium text-[#1F1F1F]">
                Confirmed Sales Revenue
              </h2>
              <p className="text-xs text-[#6B665F]">
                Revenue updates automatically when orders are confirmed or cancelled
              </p>
            </div>

            <div className="inline-flex bg-[#F2EFEA] p-0.5 rounded-sm">
              <button
                type="button"
                onClick={() => setGranularity('daily')}
                className={`px-3 py-1 text-xs font-medium rounded-xs cursor-pointer transition-colors ${
                  granularity === 'daily'
                    ? 'bg-white text-[#1B365D] shadow-xs'
                    : 'text-[#6B665F]'
                }`}
              >
                Daily
              </button>
              <button
                type="button"
                onClick={() => setGranularity('monthly')}
                className={`px-3 py-1 text-xs font-medium rounded-xs cursor-pointer transition-colors ${
                  granularity === 'monthly'
                    ? 'bg-white text-[#1B365D] shadow-xs'
                    : 'text-[#6B665F]'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-[#6B665F]">
                Confirm an order to see revenue trends.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECE7DF" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#6B665F', fontSize: 12 }}
                    axisLine={{ stroke: '#E4E0D8' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#6B665F', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(27,54,93,0.06)' }}
                    formatter={(val: unknown) => [formatINR(Number(val)), 'Revenue']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E4E0D8',
                      borderRadius: '4px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="revenue" fill="#1B365D" radius={[3, 3, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Sales by Category Chart */}
        <section className="lg:col-span-5 bg-white border border-[#E4E0D8] rounded-sm p-6">
          <h2 className="font-serif-display text-lg font-medium text-[#1F1F1F]">
            Sales by Category
          </h2>
          <p className="text-xs text-[#6B665F] mb-6">
            Breakdown of confirmed revenue across product lines
          </p>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.categoryRevenue}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#ECE7DF" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: '#6B665F', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v}`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={126}
                  tick={{ fill: '#3F3B36', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(27,54,93,0.06)' }}
                  formatter={(val: unknown) => [formatINR(Number(val)), 'Revenue']}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E4E0D8',
                    borderRadius: '4px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="revenue" radius={[0, 3, 3, 0]} maxBarSize={26}>
                  {metrics.categoryRevenue.map((_, index) => (
                    <Cell
                      key={index}
                      fill={CHART_COLORS[index % CHART_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Actionable Bottom Row: Pending Orders + Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E4E0D8] rounded-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif-display text-lg font-medium text-[#1F1F1F]">
              Recent Pending Orders
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-medium text-[#1B365D] hover:underline cursor-pointer"
            >
              Manage all orders
            </button>
          </div>
          {orders.filter((o) => o.status === 'Pending Confirmation').length === 0 ? (
            <p className="text-sm text-[#6B665F] py-6">
              All orders have been reviewed. No pending confirmations.
            </p>
          ) : (
            <div className="divide-y divide-[#ECE7DF]">
              {orders
                .filter((o) => o.status === 'Pending Confirmation')
                .slice(0, 4)
                .map((order) => (
                  <div
                    key={order.id}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#1F1F1F] truncate">
                        {order.id} · {order.customer.name}
                      </p>
                      <p className="text-xs text-[#6B665F]">
                        {order.customer.city} · {order.items.reduce((s, i) => s + i.quantity, 0)} items
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums shrink-0">
                      {formatINR(order.totalAmount)}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-[#E4E0D8] rounded-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif-display text-lg font-medium text-[#1F1F1F]">
              Low &amp; Out of Stock Watchlist
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="text-xs font-medium text-[#1B365D] hover:underline cursor-pointer"
            >
              Update inventory
            </button>
          </div>
          {metrics.outOfStockProducts.length + metrics.lowStockProducts.length === 0 ? (
            <p className="text-sm text-[#6B665F] py-6">
              Every product has healthy stock levels (&gt;5 units).
            </p>
          ) : (
            <div className="divide-y divide-[#ECE7DF]">
              {[...metrics.outOfStockProducts, ...metrics.lowStockProducts]
                .slice(0, 5)
                .map((product) => (
                  <div
                    key={product.id}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="truncate text-[#1F1F1F]">{product.title}</span>
                    <span
                      className={`text-xs font-semibold tabular-nums shrink-0 ${
                        product.stock === 0 ? 'text-[#A62B2B]' : 'text-[#A34A1F]'
                      }`}
                    >
                      {product.stock === 0 ? 'Out of stock' : `${product.stock} left`}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
