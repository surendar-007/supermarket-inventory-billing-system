import { useCallback, useEffect, useState } from "react";
import {
  IndianRupee,
  Receipt,
  Package,
  AlertTriangle,
  Truck,
  RefreshCw,
  ArrowUpRight,
  ShoppingBag,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  Tooltip,
} from "recharts";
import api from "../services/api";

type DashboardData = {
  today: { revenue_paise: number; bill_count: number };
  active_products: number;
  low_stock_count: number;
  pending_purchase_orders: number;
  recent_sales: {
    invoice_number: string;
    total_amount_paise: number;
    payment_method: string;
    item_count: number;
    created_at: string | null;
  }[];
  sales_summary: {
    date: string;
    revenue_paise: number;
    bill_count: number;
  }[];
};

const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format((paise || 0) / 100);

const dateLabel = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });

function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: typeof IndianRupee;
  tone: string;
}) {
  return (
    <div className="rounded-2xl border border-[#e9eeea] bg-white p-5 shadow-[0_2px_10px_rgba(20,50,30,0.025)]">
      <div className="flex items-start justify-between">
        <p className="text-[13px] font-medium text-[#7c8980]">{title}</p>
        <div className={`rounded-xl p-2.5 ${tone}`}>
          <Icon size={18} />
        </div>
      </div>
      <p className="mt-4 text-[26px] font-bold tracking-tight text-[#1d2c22]">{value}</p>
      <p className="mt-1 text-xs text-[#98a39b]">{subtitle}</p>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/dashboard/summary");
      setData(response.data.data);
    } catch {
      setError("Unable to load dashboard. Check that the backend and database are running.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const chartData = (data?.sales_summary || []).map((item) => ({
    ...item,
    label: dateLabel(item.date),
    revenue: item.revenue_paise / 100,
  }));

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#8b978e]">OVERVIEW</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1c2c21]">Dashboard</h1>
          <p className="mt-1 text-sm text-[#8a968d]">Here's what's happening in your store today.</p>
        </div>
        <button
          onClick={loadDashboard}
          className="flex items-center gap-2 rounded-xl border border-[#e2e9e3] bg-white px-4 py-2.5 text-xs font-semibold text-[#526157] hover:bg-[#f8faf8]"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f1d8c8] bg-[#fff8f3] px-4 py-3 text-sm text-[#9a572f]">
          <span>{error}</span>
          <button onClick={loadDashboard} className="font-semibold underline">Try again</button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Today's Revenue"
          value={loading ? "—" : money(data?.today.revenue_paise || 0)}
          subtitle="Completed sales today"
          icon={IndianRupee}
          tone="bg-[#eaf5ee] text-[#23734b]"
        />
        <MetricCard
          title="Bills Generated"
          value={loading ? "—" : String(data?.today.bill_count ?? 0)}
          subtitle="Today's completed bills"
          icon={Receipt}
          tone="bg-[#edf2ff] text-[#5573bd]"
        />
        <MetricCard
          title="Active Products"
          value={loading ? "—" : String(data?.active_products ?? 0)}
          subtitle="Products available in store"
          icon={Package}
          tone="bg-[#fff4e8] text-[#c17b31]"
        />
        <MetricCard
          title="Low Stock Items"
          value={loading ? "—" : String(data?.low_stock_count ?? 0)}
          subtitle="Products needing attention"
          icon={AlertTriangle}
          tone="bg-[#fff0ed] text-[#d16b56]"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
        <section className="rounded-2xl border border-[#e9eeea] bg-white p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-bold text-[#26372d]">Sales Overview</h2>
              <p className="mt-1 text-xs text-[#96a198]">Revenue over the last 7 days</p>
            </div>
            <span className="rounded-lg bg-[#edf6ef] px-3 py-1.5 text-[11px] font-semibold text-[#34734d]">
              Last 7 days
            </span>
          </div>

          <div className="mt-6 h-[260px]">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#39875a" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#39875a" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#edf1ed" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#98a39b", fontSize: 11 }} />
                  <Tooltip
                    formatter={(value) => [money(Number(value) * 100), "Revenue"]}
                    contentStyle={{ borderRadius: 12, border: "1px solid #e8ede9", fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#39875a" strokeWidth={2.5} fill="url(#salesFill)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-[#a0aaa3]">
                {loading ? "Loading sales data..." : "No sales data available yet."}
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[#e9eeea] bg-white p-5 md:p-6">
          <h2 className="text-[15px] font-bold text-[#26372d]">Inventory Status</h2>
          <p className="mt-1 text-xs text-[#96a198]">Items requiring attention</p>

          <div className="mt-6 flex items-center gap-4 rounded-xl bg-[#fff7f1] p-4">
            <div className="rounded-xl bg-white p-3 text-[#cf7950]">
              <AlertTriangle size={21} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#61412f]">Low stock products</p>
              <p className="mt-1 text-xs text-[#a07c66]">Review and restock products</p>
            </div>
            <span className="text-xl font-bold text-[#b9653f]">
              {loading ? "—" : data?.low_stock_count ?? 0}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-4 rounded-xl bg-[#f0f5ff] p-4">
            <div className="rounded-xl bg-white p-3 text-[#5e79b9]">
              <Truck size={21} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#354c78]">Pending orders</p>
              <p className="mt-1 text-xs text-[#8091b1]">Awaiting delivery confirmation</p>
            </div>
            <span className="text-xl font-bold text-[#5572b3]">
              {loading ? "—" : data?.pending_purchase_orders ?? 0}
            </span>
          </div>

          <div className="mt-5 rounded-xl border border-[#e9eeea] p-4">
            <div className="flex items-center gap-2 text-[#68766d]">
              <ShoppingBag size={16} />
              <span className="text-xs font-medium">Inventory reminder</span>
            </div>
            <p className="mt-2 text-xs leading-5 text-[#98a39b]">
              Keep stock levels updated and confirm deliveries when purchase orders arrive.
            </p>
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#e9eeea] bg-white">
        <div className="flex items-center justify-between border-b border-[#edf0ed] px-5 py-5 md:px-6">
          <div>
            <h2 className="text-[15px] font-bold text-[#26372d]">Recent Sales</h2>
            <p className="mt-1 text-xs text-[#96a198]">Latest completed transactions</p>
          </div>
          <span className="flex items-center gap-1 text-xs font-semibold text-[#39805a]">
            Latest 5 <ArrowUpRight size={14} />
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left">
            <thead className="bg-[#fafcfb] text-[10px] uppercase tracking-wider text-[#9aa59d]">
              <tr>
                <th className="px-6 py-3 font-semibold">Invoice</th>
                <th className="px-6 py-3 font-semibold">Items</th>
                <th className="px-6 py-3 font-semibold">Payment</th>
                <th className="px-6 py-3 font-semibold">Date</th>
                <th className="px-6 py-3 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f3f0] text-xs">
              {(data?.recent_sales || []).map((sale) => (
                <tr key={sale.invoice_number} className="text-[#526157]">
                  <td className="px-6 py-4 font-semibold text-[#2d4635]">{sale.invoice_number}</td>
                  <td className="px-6 py-4">{sale.item_count}</td>
                  <td className="px-6 py-4 capitalize">{sale.payment_method}</td>
                  <td className="px-6 py-4">
                    {sale.created_at ? new Date(sale.created_at).toLocaleString("en-IN") : "—"}
                  </td>
                  <td className="px-6 py-4 text-right font-semibold">{money(sale.total_amount_paise)}</td>
                </tr>
              ))}
              {!loading && (data?.recent_sales || []).length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-[#9aa59d]">
                    No completed sales yet.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-[#9aa59d]">
                    Loading recent sales...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
