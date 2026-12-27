
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  IndianRupee,
  Package,
  Receipt,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api from "../services/api";

type DailySummary = {
  date: string;
  revenue_paise: number;
  bill_count: number;
};

type BestSellingProduct = {
  product_id: string | null;
  product_name: string;
  sku: string;
  quantity_sold: number;
  revenue_paise: number;
};

type LowStockProduct = {
  product_id: string;
  name: string;
  sku: string;
  stock_quantity: number;
  min_stock_level: number;
};

type ReportsData = {
  period: {
    start_date: string;
    end_date: string;
  };
  sales: {
    total_revenue_paise: number;
    bill_count: number;
    average_bill_paise: number;
    daily_summary: DailySummary[];
    best_selling_products: BestSellingProduct[];
  };
  inventory: {
    active_products: number;
    inventory_value_paise: number;
    low_stock_count: number;
    low_stock_products: LowStockProduct[];
  };
};

const localDateString = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format((paise || 0) / 100);

const shortDate = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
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
      <p className="mt-4 break-words text-[25px] font-bold tracking-tight text-[#1d2c22]">
        {value}
      </p>
      <p className="mt-1 text-xs text-[#98a39b]">{subtitle}</p>
    </div>
  );
}

export default function Reports() {
  const initialEnd = localDateString(new Date());
  const initialStart = localDateString(
    new Date(Date.now() - 29 * 24 * 60 * 60 * 1000)
  );

  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEnd);
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [appliedPeriod, setAppliedPeriod] = useState({
    start: initialStart,
    end: initialEnd,
  });

  const loadReports = useCallback(async (start: string, end: string) => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/reports", {
        params: {
          start_date: start,
          end_date: end,
        },
      });

      setData(response.data.data);
      setAppliedPeriod({ start, end });
    } catch (err: unknown) {
      const message =
        typeof err === "object" &&
        err !== null &&
        "response" in err &&
        typeof err.response === "object" &&
        err.response !== null &&
        "data" in err.response &&
        typeof err.response.data === "object" &&
        err.response.data !== null &&
        "message" in err.response.data &&
        typeof err.response.data.message === "string"
          ? err.response.data.message
          : "Unable to load reports. Check that the backend and database are running.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports(initialStart, initialEnd);
  }, [loadReports, initialStart, initialEnd]);

  const handleApplyFilters = () => {
    if (!startDate || !endDate) {
      setError("Please select both start and end dates.");
      return;
    }

    if (startDate > endDate) {
      setError("Start date cannot be after end date.");
      return;
    }

    loadReports(startDate, endDate);
  };

  const chartData = (data?.sales.daily_summary || []).map((item) => ({
    ...item,
    label: shortDate(item.date),
    revenue: item.revenue_paise / 100,
  }));

  const bestSellerChartData = (
    data?.sales.best_selling_products || []
  )
    .slice(0, 10)
    .map((item) => ({
      ...item,
      name:
        item.product_name.length > 19
          ? `${item.product_name.slice(0, 19)}…`
          : item.product_name,
    }));

  const displayPeriod = (start: string, end: string) =>
    `${new Date(`${start}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })} – ${new Date(`${end}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })}`;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#8b978e]">
            BUSINESS PERFORMANCE
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1c2c21]">
            Reports & Analytics
          </h1>
          <p className="mt-1 text-sm text-[#8a968d]">
            Understand your sales performance and inventory position.
          </p>
        </div>

        <button
          onClick={() => loadReports(appliedPeriod.start, appliedPeriod.end)}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-[#e2e9e3] bg-white px-4 py-2.5 text-xs font-semibold text-[#526157] hover:bg-[#f8faf8] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <section className="rounded-2xl border border-[#e9eeea] bg-white p-5 md:p-6">
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays size={17} className="text-[#39805a]" />
          <h2 className="text-sm font-bold text-[#26372d]">
            Report period
          </h2>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <label className="flex-1">
            <span className="mb-2 block text-xs font-medium text-[#758178]">
              Start date
            </span>
            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => setStartDate(event.target.value)}
              className="w-full rounded-xl border border-[#e3eae4] bg-[#fafcfb] px-3 py-2.5 text-sm text-[#34483a] outline-none focus:border-[#39875a]"
            />
          </label>

          <label className="flex-1">
            <span className="mb-2 block text-xs font-medium text-[#758178]">
              End date
            </span>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => setEndDate(event.target.value)}
              className="w-full rounded-xl border border-[#e3eae4] bg-[#fafcfb] px-3 py-2.5 text-sm text-[#34483a] outline-none focus:border-[#39875a]"
            />
          </label>

          <button
            onClick={handleApplyFilters}
            disabled={loading}
            className="rounded-xl bg-[#176b45] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#125b39] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Apply filters
          </button>
        </div>

        <p className="mt-3 text-[11px] text-[#98a39b]">
          Showing completed sales between the selected dates.
        </p>
      </section>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f1d8c8] bg-[#fff8f3] px-4 py-3 text-sm text-[#9a572f]">
          <span>{error}</span>
          <button
            onClick={() =>
              loadReports(appliedPeriod.start, appliedPeriod.end)
            }
            className="font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total Revenue"
          value={loading ? "—" : money(data?.sales.total_revenue_paise || 0)}
          subtitle="Revenue from completed sales"
          icon={IndianRupee}
          tone="bg-[#eaf5ee] text-[#23734b]"
        />
        <MetricCard
          title="Total Bills"
          value={loading ? "—" : String(data?.sales.bill_count ?? 0)}
          subtitle="Completed transactions"
          icon={Receipt}
          tone="bg-[#edf2ff] text-[#5573bd]"
        />
        <MetricCard
          title="Average Bill Value"
          value={loading ? "—" : money(data?.sales.average_bill_paise || 0)}
          subtitle="Revenue per completed bill"
          icon={TrendingUp}
          tone="bg-[#fff4e8] text-[#c17b31]"
        />
        <MetricCard
          title="Inventory Value"
          value={
            loading
              ? "—"
              : money(data?.inventory.inventory_value_paise || 0)
          }
          subtitle="Current stock at purchase cost"
          icon={Package}
          tone="bg-[#f1edff] text-[#8061b5]"
        />
      </div>

      <section className="rounded-2xl border border-[#e9eeea] bg-white p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-bold text-[#26372d]">
              Sales Trend
            </h2>
            <p className="mt-1 text-xs text-[#96a198]">
              Daily revenue during the selected period
            </p>
          </div>
          {data && (
            <span className="rounded-lg bg-[#edf6ef] px-3 py-1.5 text-[11px] font-semibold text-[#34734d]">
              {displayPeriod(
                data.period.start_date,
                data.period.end_date
              )}
            </span>
          )}
        </div>

        <div className="mt-6 h-[280px]">
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm text-[#a0aaa3]">
              Loading sales data...
            </div>
          ) : chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 8, right: 10, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="reportSalesFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="#39875a"
                      stopOpacity={0.2}
                    />
                    <stop
                      offset="95%"
                      stopColor="#39875a"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#edf1ed" vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#98a39b", fontSize: 10 }}
                  minTickGap={20}
                />
                <Tooltip
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.date || ""
                  }
                  formatter={(value) => [
                    money(Number(value) * 100),
                    "Revenue",
                  ]}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e8ede9",
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#39875a"
                  strokeWidth={2.5}
                  fill="url(#reportSalesFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-[#a0aaa3]">
              No sales data available for this period.
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-[#e9eeea] bg-white p-5 md:p-6">
          <div className="flex items-center gap-2">
            <Activity size={17} className="text-[#39805a]" />
            <div>
              <h2 className="text-[15px] font-bold text-[#26372d]">
                Best-Selling Products
              </h2>
              <p className="mt-1 text-xs text-[#96a198]">
                Top 10 products by quantity sold
              </p>
            </div>
          </div>

          <div className="mt-5 h-[300px]">
            {loading ? (
              <div className="flex h-full items-center justify-center text-sm text-[#a0aaa3]">
                Loading product data...
              </div>
            ) : bestSellerChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={bestSellerChartData}
                  layout="vertical"
                  margin={{ top: 5, right: 12, left: 5, bottom: 5 }}
                >
                  <CartesianGrid stroke="#edf1ed" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#98a39b", fontSize: 10 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={125}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#68766d", fontSize: 10 }}
                  />
                  <Tooltip
                    formatter={(value, _name, item) => [
                      `${value} units`,
                      item.payload.product_name,
                    ]}
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #e8ede9",
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    dataKey="quantity_sold"
                    fill="#39875a"
                    radius={[0, 5, 5, 0]}
                    barSize={19}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-[#a0aaa3]">
                No product sales available for this period.
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[#e9eeea] bg-white p-5 md:p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle size={17} className="text-[#cf7950]" />
              <div>
                <h2 className="text-[15px] font-bold text-[#26372d]">
                  Low-Stock Products
                </h2>
                <p className="mt-1 text-xs text-[#96a198]">
                  Products that need restocking
                </p>
              </div>
            </div>

            <span className="rounded-lg bg-[#fff3ec] px-3 py-1.5 text-xs font-bold text-[#c16c43]">
              {loading ? "—" : data?.inventory.low_stock_count ?? 0} items
            </span>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[390px] text-left">
              <thead className="bg-[#fafcfb] text-[10px] uppercase tracking-wider text-[#9aa59d]">
                <tr>
                  <th className="rounded-l-lg px-3 py-3 font-semibold">
                    Product
                  </th>
                  <th className="px-3 py-3 font-semibold">Current</th>
                  <th className="rounded-r-lg px-3 py-3 font-semibold">
                    Minimum
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f3f0] text-xs">
                {(data?.inventory.low_stock_products || []).map(
                  (product) => (
                    <tr key={product.product_id} className="text-[#526157]">
                      <td className="px-3 py-4">
                        <p className="font-semibold text-[#2d4635]">
                          {product.name}
                        </p>
                        <p className="mt-1 text-[10px] text-[#98a39b]">
                          {product.sku}
                        </p>
                      </td>
                      <td className="px-3 py-4 font-semibold text-[#c16c43]">
                        {product.stock_quantity}
                      </td>
                      <td className="px-3 py-4">
                        {product.min_stock_level}
                      </td>
                    </tr>
                  )
                )}

                {!loading &&
                  (data?.inventory.low_stock_products || []).length ===
                    0 && (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-3 py-10 text-center text-[#9aa59d]"
                      >
                        All products have sufficient stock.
                      </td>
                    </tr>
                  )}

                {loading && (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-3 py-10 text-center text-[#9aa59d]"
                    >
                      Loading inventory data...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#f5f8f5] p-3">
              <p className="text-[11px] text-[#89968d]">Active products</p>
              <p className="mt-1 text-lg font-bold text-[#34483a]">
                {loading ? "—" : data?.inventory.active_products ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-[#f5f8f5] p-3">
              <p className="text-[11px] text-[#89968d]">
                Inventory valuation
              </p>
              <p className="mt-1 break-words text-lg font-bold text-[#34483a]">
                {loading
                  ? "—"
                  : money(data?.inventory.inventory_value_paise || 0)}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
