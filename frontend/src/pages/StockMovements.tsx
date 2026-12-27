
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  ClipboardList,
  Filter,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import api from "../services/api";

type Product = {
  id: string;
  name: string;
  sku: string;
  stock_quantity: number;
  active: boolean;
};

type StockMovement = {
  id: string;
  product_id: string;
  product_name: string;
  movement_type: string;
  quantity_change: number;
  reference_type?: string;
  reference_id?: string | null;
  note?: string;
  created_at: string;
};

const movementLabels: Record<string, string> = {
  sale: "Sale",
  purchase: "Purchase",
  manual_adjustment: "Manual Adjustment",
};

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function StockMovements() {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");
  const [showAdjustment, setShowAdjustment] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [quantityChange, setQuantityChange] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [movementResponse, productResponse] = await Promise.all([
        api.get("/stock-movements"),
        api.get("/products"),
      ]);

      setMovements(movementResponse.data.data || []);
      setProducts(productResponse.data.data || []);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to load stock movements. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredMovements = useMemo(() => {
    const query = search.trim().toLowerCase();

    return movements.filter((movement) => {
      const matchesSearch =
        !query ||
        movement.product_name?.toLowerCase().includes(query) ||
        movement.note?.toLowerCase().includes(query) ||
        movement.reference_type?.toLowerCase().includes(query);

      const matchesType =
        typeFilter === "all" || movement.movement_type === typeFilter;

      const matchesProduct =
        productFilter === "all" || movement.product_id === productFilter;

      return matchesSearch && matchesType && matchesProduct;
    });
  }, [movements, search, typeFilter, productFilter]);

  const totalInbound = movements
    .filter((item) => item.quantity_change > 0)
    .reduce((sum, item) => sum + item.quantity_change, 0);

  const totalOutbound = movements
    .filter((item) => item.quantity_change < 0)
    .reduce((sum, item) => sum + Math.abs(item.quantity_change), 0);

  const handleAdjustment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    const quantity = Number(quantityChange);

    if (!selectedProduct) {
      setFormError("Please select a product.");
      return;
    }

    if (!Number.isInteger(quantity) || quantity === 0) {
      setFormError("Enter a non-zero whole number.");
      return;
    }

    if (!note.trim()) {
      setFormError("Please provide an adjustment note.");
      return;
    }

    setSaving(true);

    try {
      await api.post(`/products/${selectedProduct}/stock-adjustments`, {
        quantity_change: quantity,
        note: note.trim(),
      });

      setShowAdjustment(false);
      setSelectedProduct("");
      setQuantityChange("");
      setNote("");
      await loadData();
    } catch (err: any) {
      setFormError(
        err.response?.data?.message || "Stock adjustment failed."
      );
    } finally {
      setSaving(false);
    }
  };

  const activeProducts = products.filter((product) => product.active);

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-[#87938b]">
            Inventory / Stock Movements
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#17211c]">
            Stock Movements
          </h1>
          <p className="mt-1 text-sm text-[#87938b]">
            Track every stock addition, sale, and manual adjustment.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-[#e3eae4] bg-white px-4 py-2.5 text-sm font-medium text-[#526157] hover:bg-[#f7faf7] disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={() => {
              setFormError("");
              setShowAdjustment(true);
            }}
            className="flex items-center gap-2 rounded-xl bg-[#176b45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#125839]"
          >
            <SlidersHorizontal size={16} />
            Adjust Stock
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#e8ede9] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#87938b]">Total Movements</p>
            <ClipboardList size={19} className="text-[#176b45]" />
          </div>
          <p className="mt-3 text-2xl font-bold text-[#17211c]">
            {movements.length}
          </p>
          <p className="mt-1 text-xs text-[#98a39b]">
            Recorded inventory transactions
          </p>
        </div>

        <div className="rounded-2xl border border-[#e8ede9] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#87938b]">Stock In</p>
            <ArrowDownCircle size={19} className="text-[#176b45]" />
          </div>
          <p className="mt-3 text-2xl font-bold text-[#176b45]">
            +{totalInbound}
          </p>
          <p className="mt-1 text-xs text-[#98a39b]">
            Units added to inventory
          </p>
        </div>

        <div className="rounded-2xl border border-[#e8ede9] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#87938b]">Stock Out</p>
            <ArrowUpCircle size={19} className="text-[#d47745]" />
          </div>
          <p className="mt-3 text-2xl font-bold text-[#d47745]">
            -{totalOutbound}
          </p>
          <p className="mt-1 text-xs text-[#98a39b]">
            Units removed from inventory
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#e8ede9] bg-white">
        <div className="border-b border-[#edf0ed] p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative min-w-0 flex-1">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a0aaa3]"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search product or note..."
                className="w-full rounded-xl border border-[#e8ede9] bg-[#fafcfb] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#176b45]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-[#e8ede9] px-3">
                <Filter size={15} className="text-[#87938b]" />
                <select
                  value={typeFilter}
                  onChange={(event) => setTypeFilter(event.target.value)}
                  className="bg-transparent py-2.5 text-sm text-[#526157] outline-none"
                >
                  <option value="all">All Types</option>
                  <option value="purchase">Purchase</option>
                  <option value="sale">Sale</option>
                  <option value="manual_adjustment">Manual Adjustment</option>
                </select>
              </div>

              <select
                value={productFilter}
                onChange={(event) => setProductFilter(event.target.value)}
                className="max-w-48 rounded-xl border border-[#e8ede9] bg-white px-3 py-2.5 text-sm text-[#526157] outline-none"
              >
                <option value="all">All Products</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="m-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
            <button
              onClick={loadData}
              className="ml-2 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-sm text-[#87938b]">
            Loading stock movements...
          </div>
        ) : filteredMovements.length === 0 ? (
          <div className="p-12 text-center">
            <ClipboardList
              size={32}
              className="mx-auto text-[#b5c0b8]"
            />
            <p className="mt-3 font-semibold text-[#34483a]">
              No stock movements found
            </p>
            <p className="mt-1 text-sm text-[#98a39b]">
              Try changing your filters or record a stock adjustment.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead className="bg-[#fafcfb] text-[11px] uppercase tracking-wider text-[#98a39b]">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Product</th>
                    <th className="px-5 py-4 font-semibold">Movement</th>
                    <th className="px-5 py-4 font-semibold">Quantity</th>
                    <th className="px-5 py-4 font-semibold">Reference</th>
                    <th className="px-5 py-4 font-semibold">Note</th>
                    <th className="px-5 py-4 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf0ed]">
                  {filteredMovements.map((movement) => (
                    <tr key={movement.id} className="hover:bg-[#fafcfb]">
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-[#26372d]">
                          {movement.product_name || "Unknown Product"}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            movement.movement_type === "purchase"
                              ? "bg-[#eaf5ee] text-[#176b45]"
                              : movement.movement_type === "sale"
                                ? "bg-[#fff1e9] text-[#c16b39]"
                                : "bg-[#eef2ff] text-[#5366a5]"
                          }`}
                        >
                          {movementLabels[movement.movement_type] ||
                            movement.movement_type}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`text-sm font-bold ${
                            movement.quantity_change > 0
                              ? "text-[#176b45]"
                              : "text-[#d47745]"
                          }`}
                        >
                          {movement.quantity_change > 0 ? "+" : ""}
                          {movement.quantity_change}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-sm text-[#66736b]">
                        {movement.reference_type || "—"}
                      </td>
                      <td className="max-w-48 px-5 py-4 text-sm text-[#66736b]">
                        <span className="line-clamp-2">
                          {movement.note || "—"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-[#87938b]">
                        {formatDate(movement.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-[#edf0ed] md:hidden">
              {filteredMovements.map((movement) => (
                <div key={movement.id} className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#26372d]">
                        {movement.product_name || "Unknown Product"}
                      </p>
                      <p className="mt-1 text-xs text-[#98a39b]">
                        {formatDate(movement.created_at)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        movement.movement_type === "purchase"
                          ? "bg-[#eaf5ee] text-[#176b45]"
                          : movement.movement_type === "sale"
                            ? "bg-[#fff1e9] text-[#c16b39]"
                            : "bg-[#eef2ff] text-[#5366a5]"
                      }`}
                    >
                      {movementLabels[movement.movement_type] ||
                        movement.movement_type}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#87938b]">
                      {movement.reference_type || "Stock movement"}
                    </span>
                    <span
                      className={`text-sm font-bold ${
                        movement.quantity_change > 0
                          ? "text-[#176b45]"
                          : "text-[#d47745]"
                      }`}
                    >
                      {movement.quantity_change > 0 ? "+" : ""}
                      {movement.quantity_change} units
                    </span>
                  </div>

                  {movement.note && (
                    <p className="text-xs text-[#87938b]">
                      {movement.note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {!loading && filteredMovements.length > 0 && (
          <div className="border-t border-[#edf0ed] px-5 py-3 text-xs text-[#98a39b]">
            Showing {filteredMovements.length} of {movements.length} movements
          </div>
        )}
      </div>

      {showAdjustment && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#17211c]">
                  Manual Stock Adjustment
                </h2>
                <p className="mt-1 text-xs text-[#87938b]">
                  Add or remove units from inventory.
                </p>
              </div>
              <button
                onClick={() => setShowAdjustment(false)}
                className="rounded-lg p-2 text-[#87938b] hover:bg-[#f5f8f5]"
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleAdjustment} className="mt-6 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-[#34483a]">
                  Product
                </label>
                <select
                  value={selectedProduct}
                  onChange={(event) => setSelectedProduct(event.target.value)}
                  className="w-full rounded-xl border border-[#e3eae4] px-3 py-3 text-sm outline-none focus:border-[#176b45]"
                  required
                >
                  <option value="">Select a product</option>
                  {activeProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} — Current stock: {product.stock_quantity}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[#34483a]">
                  Quantity Change
                </label>
                <input
                  type="number"
                  step="1"
                  value={quantityChange}
                  onChange={(event) => setQuantityChange(event.target.value)}
                  placeholder="Example: 10 or -5"
                  className="w-full rounded-xl border border-[#e3eae4] px-3 py-3 text-sm outline-none focus:border-[#176b45]"
                  required
                />
                <p className="mt-1 text-xs text-[#98a39b]">
                  Positive value adds stock; negative value removes stock.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[#34483a]">
                  Reason / Note
                </label>
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Enter the reason for this adjustment..."
                  rows={3}
                  className="w-full resize-none rounded-xl border border-[#e3eae4] px-3 py-3 text-sm outline-none focus:border-[#176b45]"
                  required
                />
              </div>

              {formError && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdjustment(false)}
                  className="rounded-xl border border-[#e3eae4] px-4 py-2.5 text-sm font-medium text-[#66736b]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#176b45] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#125839] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Adjustment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
