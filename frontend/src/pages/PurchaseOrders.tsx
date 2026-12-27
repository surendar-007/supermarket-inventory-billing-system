
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Plus, Search, RefreshCw, X, Truck, Package,
  ClipboardList, Eye, CheckCircle2, Clock, Trash2
} from "lucide-react";
import api from "../services/api";

type Supplier = {
  id: string;
  name: string;
  phone?: string;
  active: boolean;
};

type Product = {
  id: string;
  name: string;
  sku: string;
  supplier_id: string;
  supplier_name: string;
  purchase_price_paise: number;
  stock_quantity: number;
  active: boolean;
};

type OrderItem = {
  product_id: string;
  product_name: string;
  sku: string;
  quantity: number;
  purchase_price_paise: number;
  line_total_paise: number;
};

type PurchaseOrder = {
  id: string;
  order_number: string;
  supplier_id: string;
  supplier_name: string;
  supplier_phone?: string;
  supplier_address?: string;
  items: OrderItem[];
  total_paise: number;
  status: "pending" | "received";
  created_at: string;
  received_at?: string | null;
};

type OrderLine = {
  product_id: string;
  quantity: string;
};

type StatusFilter = "all" | "pending" | "received";

const emptyLine: OrderLine = {
  product_id: "",
  quantity: "1",
};

function money(paise: number) {
  return `₹${(paise / 100).toFixed(2)}`;
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

function getError(error: unknown) {
  const err = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return err.response?.data?.message || err.message || "Something went wrong.";
}

export default function PurchaseOrders() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [receivingId, setReceivingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [createOpen, setCreateOpen] = useState(false);
  const [detailsOrder, setDetailsOrder] = useState<PurchaseOrder | null>(null);

  const [supplierId, setSupplierId] = useState("");
  const [lines, setLines] = useState<OrderLine[]>([{ ...emptyLine }]);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [ordersRes, suppliersRes, productsRes] = await Promise.all([
        api.get("/purchase-orders"),
        api.get("/suppliers"),
        api.get("/products"),
      ]);

      setOrders(ordersRes.data.data || []);
      setSuppliers(suppliersRes.data.data || []);
      setProducts(productsRes.data.data || []);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const supplierProducts = useMemo(
    () => products.filter(
      (product) => product.active !== false && product.supplier_id === supplierId
    ),
    [products, supplierId]
  );

  const selectedProducts = useMemo(
    () => lines.map((line) =>
      supplierProducts.find((product) => product.id === line.product_id)
    ),
    [lines, supplierProducts]
  );

  const orderTotal = useMemo(
    () => lines.reduce((total, line) => {
      const product = supplierProducts.find(
        (item) => item.id === line.product_id
      );
      const quantity = Number(line.quantity);

      if (!product || !Number.isInteger(quantity) || quantity <= 0) {
        return total;
      }

      return total + product.purchase_price_paise * quantity;
    }, 0),
    [lines, supplierProducts]
  );

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;

      const matchesSearch =
        !query ||
        order.order_number?.toLowerCase().includes(query) ||
        order.supplier_name?.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [orders, search, statusFilter]);

  const pendingCount = orders.filter(
    (order) => order.status === "pending"
  ).length;

  const receivedCount = orders.filter(
    (order) => order.status === "received"
  ).length;

  const totalValue = orders.reduce(
    (sum, order) => sum + (order.total_paise || 0),
    0
  );

  const openCreate = () => {
    setSupplierId("");
    setLines([{ ...emptyLine }]);
    setError("");
    setNotice("");
    setCreateOpen(true);
  };

  const closeCreate = () => {
    setCreateOpen(false);
    setError("");
  };

  const updateLine = (
    index: number,
    field: keyof OrderLine,
    value: string
  ) => {
    setLines((current) =>
      current.map((line, i) =>
        i === index ? { ...line, [field]: value } : line
      )
    );
  };

  const addLine = () => {
    setLines((current) => [...current, { ...emptyLine }]);
  };

  const removeLine = (index: number) => {
    setLines((current) => current.filter((_, i) => i !== index));
  };

  const createOrder = async (event: FormEvent) => {
    event.preventDefault();
    setError("");

    if (!supplierId) {
      setError("Please select a supplier.");
      return;
    }

    if (lines.length === 0) {
      setError("Add at least one product.");
      return;
    }

    const productIds = lines.map((line) => line.product_id);

    if (productIds.some((id) => !id)) {
      setError("Select a product for every order item.");
      return;
    }

    if (new Set(productIds).size !== productIds.length) {
      setError("A product can only appear once in an order.");
      return;
    }

    for (const line of lines) {
      const quantity = Number(line.quantity);

      if (!Number.isInteger(quantity) || quantity <= 0) {
        setError("All quantities must be positive whole numbers.");
        return;
      }
    }

    setSaving(true);

    try {
      const payload = {
        supplier_id: supplierId,
        items: lines.map((line) => ({
          product_id: line.product_id,
          quantity: Number(line.quantity),
        })),
      };

      const response = await api.post("/purchase-orders", payload);

      setNotice(
        `Purchase order ${response.data.data.order_number} created successfully.`
      );

      setCreateOpen(false);
      setSupplierId("");
      setLines([{ ...emptyLine }]);

      await loadData();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const openDetails = async (order: PurchaseOrder) => {
    setError("");

    try {
      const response = await api.get(`/purchase-orders/${order.id}`);
      setDetailsOrder(response.data.data);
    } catch (err) {
      setError(getError(err));
    }
  };

  const receiveOrder = async (order: PurchaseOrder) => {
    if (order.status !== "pending") return;

    const confirmed = window.confirm(
      `Receive purchase order ${order.order_number}?\n\nThis will add the ordered quantities to your inventory.`
    );

    if (!confirmed) return;

    setReceivingId(order.id);
    setError("");

    try {
      await api.post(`/purchase-orders/${order.id}/receive`);

      setNotice(
        `${order.order_number} received successfully. Inventory has been updated.`
      );

      if (detailsOrder?.id === order.id) {
        setDetailsOrder(null);
      }

      await loadData();
    } catch (err) {
      setError(getError(err));
    } finally {
      setReceivingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8b978e]">
            WORKSPACE
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#1c2c21]">
            Purchase Orders
          </h1>
          <p className="mt-1 text-sm text-[#8a968d]">
            Create supplier orders and track incoming inventory.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#176b45] px-4 py-3 text-sm font-semibold text-white hover:bg-[#125638]"
        >
          <Plus size={17} />
          Create Purchase Order
        </button>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {notice}
          <button onClick={() => setNotice("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && !createOpen && !detailsOrder && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#e8ede9] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#87938b]">Total Orders</p>
            <ClipboardList size={19} className="text-[#176b45]" />
          </div>
          <p className="mt-3 text-2xl font-bold text-[#203329]">
            {orders.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e8ede9] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#87938b]">Pending Orders</p>
            <Clock size={19} className="text-orange-500" />
          </div>
          <p className="mt-3 text-2xl font-bold text-[#203329]">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e8ede9] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#87938b]">Received Orders</p>
            <CheckCircle2 size={19} className="text-green-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-[#203329]">
            {receivedCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e8ede9] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#87938b]">Total Order Value</p>
            <Package size={19} className="text-[#176b45]" />
          </div>
          <p className="mt-3 text-2xl font-bold text-[#203329]">
            {money(totalValue)}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e8ede9] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#edf0ed] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full max-w-md">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9aa59d]"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order number or supplier..."
              className="w-full rounded-xl border border-[#e5ebe6] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#176b45]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex rounded-xl bg-[#f5f8f5] p-1">
              {(["all", "pending", "received"] as StatusFilter[]).map(
                (status) => (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition ${
                      statusFilter === status
                        ? "bg-white text-[#176b45] shadow-sm"
                        : "text-[#87938b] hover:text-[#34483a]"
                    }`}
                  >
                    {status}
                  </button>
                )
              )}
            </div>

            <button
              onClick={() => void loadData()}
              className="flex items-center gap-2 text-xs text-[#718077] hover:text-[#176b45]"
            >
              <RefreshCw size={14} />
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-[#87938b]">
            Loading purchase orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center">
            <Truck size={34} className="mx-auto text-[#a8b5ab]" />
            <p className="mt-3 font-semibold text-[#34483a]">
              No purchase orders found
            </p>
            <p className="mt-1 text-sm text-[#87938b]">
              Create an order to track products purchased from your suppliers.
            </p>
            <button
              onClick={openCreate}
              className="mt-4 rounded-xl bg-[#176b45] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Create your first order
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-[#fafcfb] text-xs uppercase tracking-wide text-[#87938b]">
                <tr>
                  <th className="px-5 py-4">Order Number</th>
                  <th className="px-5 py-4">Supplier</th>
                  <th className="px-5 py-4">Items</th>
                  <th className="px-5 py-4">Order Value</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#edf0ed]">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#fbfdfb]">
                    <td className="px-5 py-4 font-semibold text-[#293b30]">
                      {order.order_number}
                    </td>
                    <td className="px-5 py-4 text-[#526157]">
                      {order.supplier_name}
                    </td>
                    <td className="px-5 py-4 text-[#65736a]">
                      {order.items?.length || 0} products
                    </td>
                    <td className="px-5 py-4 font-semibold text-[#34483a]">
                      {money(order.total_paise)}
                    </td>
                    <td className="px-5 py-4 text-[#65736a]">
                      {formatDate(order.created_at)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${
                          order.status === "received"
                            ? "bg-green-50 text-green-700"
                            : "bg-orange-50 text-orange-700"
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => void openDetails(order)}
                          title="View order"
                          className="rounded-lg border border-[#e5ebe6] p-2 text-[#64736a] hover:bg-[#eaf5ee] hover:text-[#176b45]"
                        >
                          <Eye size={15} />
                        </button>

                        {order.status === "pending" && (
                          <button
                            onClick={() => void receiveOrder(order)}
                            disabled={receivingId === order.id}
                            title="Receive order"
                            className="flex items-center gap-1 rounded-lg border border-green-200 px-2.5 py-2 text-xs font-semibold text-green-700 hover:bg-green-50 disabled:opacity-50"
                          >
                            <CheckCircle2 size={14} />
                            {receivingId === order.id ? "Receiving..." : "Receive"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-3xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#edf0ed] px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[#203329]">
                  Create Purchase Order
                </h2>
                <p className="mt-1 text-xs text-[#87938b]">
                  Select a supplier and add the products to order.
                </p>
              </div>
              <button
                onClick={closeCreate}
                className="rounded-lg p-2 text-[#87938b] hover:bg-[#f5f8f5]"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={createOrder} className="space-y-5 p-6">
              <label className="block text-xs font-semibold text-[#526157]">
                Select Supplier *
                <select
                  required
                  value={supplierId}
                  onChange={(event) => {
                    setSupplierId(event.target.value);
                    setLines([{ ...emptyLine }]);
                    setError("");
                  }}
                  className="mt-2 w-full rounded-xl border border-[#dfe7e1] bg-white px-3 py-3 text-sm font-normal outline-none focus:border-[#176b45]"
                >
                  <option value="">Choose supplier</option>
                  {suppliers.filter((s) => s.active !== false).map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </option>
                  ))}
                </select>
              </label>

              {supplierId && supplierProducts.length === 0 && (
                <p className="rounded-xl bg-orange-50 p-3 text-sm text-orange-800">
                  No active products are assigned to this supplier. Assign products to this supplier first.
                </p>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#34483a]">
                    Order Items
                  </h3>
                  <button
                    type="button"
                    onClick={addLine}
                    disabled={!supplierId || supplierProducts.length === 0}
                    className="flex items-center gap-1.5 rounded-lg border border-[#dfe7e1] px-3 py-2 text-xs font-semibold text-[#176b45] hover:bg-[#f2f8f3] disabled:opacity-40"
                  >
                    <Plus size={14} />
                    Add Product
                  </button>
                </div>

                {lines.map((line, index) => {
                  const selectedProduct = selectedProducts[index];

                  return (
                    <div
                      key={index}
                      className="grid gap-3 rounded-xl border border-[#e8ede9] bg-[#fafcfb] p-4 sm:grid-cols-[1fr_110px_40px]"
                    >
                      <label className="text-xs font-semibold text-[#526157]">
                        Product *
                        <select
                          required
                          disabled={!supplierId}
                          value={line.product_id}
                          onChange={(event) =>
                            updateLine(index, "product_id", event.target.value)
                          }
                          className="mt-2 w-full rounded-lg border border-[#dfe7e1] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#176b45]"
                        >
                          <option value="">Select product</option>
                          {supplierProducts.map((product) => {
                            const usedByOtherLine = lines.some(
                              (other, i) =>
                                i !== index && other.product_id === product.id
                            );

                            return (
                              <option
                                key={product.id}
                                value={product.id}
                                disabled={usedByOtherLine}
                              >
                                {product.name} ({product.sku})
                              </option>
                            );
                          })}
                        </select>
                        {selectedProduct && (
                          <span className="mt-2 block font-normal text-[#87938b]">
                            Purchase price: {money(selectedProduct.purchase_price_paise)}
                            {" · "}Current stock: {selectedProduct.stock_quantity}
                          </span>
                        )}
                      </label>

                      <label className="text-xs font-semibold text-[#526157]">
                        Quantity *
                        <input
                          required
                          type="number"
                          min="1"
                          step="1"
                          value={line.quantity}
                          onChange={(event) =>
                            updateLine(index, "quantity", event.target.value)
                          }
                          className="mt-2 w-full rounded-lg border border-[#dfe7e1] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#176b45]"
                        />
                        {selectedProduct && (
                          <span className="mt-2 block font-normal text-[#87938b]">
                            Line total:{" "}
                            {money(
                              selectedProduct.purchase_price_paise *
                                Math.max(0, Number(line.quantity) || 0)
                            )}
                          </span>
                        )}
                      </label>

                      <div className="flex items-start justify-end pt-5">
                        <button
                          type="button"
                          disabled={lines.length === 1}
                          onClick={() => removeLine(index)}
                          title="Remove item"
                          className="rounded-lg border border-[#f1e2e0] p-2 text-red-500 hover:bg-red-50 disabled:opacity-30"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[#edf5ef] p-4">
                <div>
                  <p className="text-xs font-semibold text-[#718077]">
                    Estimated Order Total
                  </p>
                  <p className="mt-1 text-xl font-bold text-[#176b45]">
                    {money(orderTotal)}
                  </p>
                </div>
                <Package size={25} className="text-[#176b45]" />
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-[#edf0ed] pt-4">
                <button
                  type="button"
                  onClick={closeCreate}
                  className="rounded-xl border border-[#dfe7e1] px-4 py-2.5 text-sm font-semibold text-[#526157]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !supplierId || supplierProducts.length === 0}
                  className="rounded-xl bg-[#176b45] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Purchase Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {detailsOrder && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#edf0ed] px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#87938b]">
                  PURCHASE ORDER DETAILS
                </p>
                <h2 className="mt-1 text-lg font-bold text-[#203329]">
                  {detailsOrder.order_number}
                </h2>
              </div>
              <button
                onClick={() => setDetailsOrder(null)}
                className="rounded-lg p-2 text-[#87938b] hover:bg-[#f5f8f5]"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-[#87938b]">Supplier</p>
                  <p className="mt-1 font-semibold text-[#34483a]">
                    {detailsOrder.supplier_name}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#87938b]">Supplier Phone</p>
                  <p className="mt-1 font-semibold text-[#34483a]">
                    {detailsOrder.supplier_phone || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#87938b]">Created Date</p>
                  <p className="mt-1 font-semibold text-[#34483a]">
                    {formatDate(detailsOrder.created_at)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#87938b]">Status</p>
                  <span
                    className={`mt-1 inline-block rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${
                      detailsOrder.status === "received"
                        ? "bg-green-50 text-green-700"
                        : "bg-orange-50 text-orange-700"
                    }`}
                  >
                    {detailsOrder.status}
                  </span>
                </div>
                {detailsOrder.received_at && (
                  <div className="sm:col-span-2">
                    <p className="text-xs text-[#87938b]">Received Date</p>
                    <p className="mt-1 font-semibold text-[#34483a]">
                      {formatDate(detailsOrder.received_at)}
                    </p>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#e8ede9]">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead className="bg-[#fafcfb] text-xs uppercase text-[#87938b]">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3 text-right">Quantity</th>
                      <th className="px-4 py-3 text-right">Unit Price</th>
                      <th className="px-4 py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf0ed]">
                    {detailsOrder.items?.map((item, index) => (
                      <tr key={`${item.product_id}-${index}`}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#34483a]">
                            {item.product_name}
                          </p>
                          <p className="mt-1 text-xs text-[#87938b]">
                            {item.sku}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right text-[#526157]">
                          {item.quantity}
                        </td>
                        <td className="px-4 py-3 text-right text-[#526157]">
                          {money(item.purchase_price_paise)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-[#34483a]">
                          {money(item.line_total_paise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[#edf5ef] p-4">
                <span className="text-sm font-semibold text-[#526157]">
                  Order Total
                </span>
                <span className="text-xl font-bold text-[#176b45]">
                  {money(detailsOrder.total_paise)}
                </span>
              </div>

              {detailsOrder.status === "pending" && (
                <button
                  onClick={() => void receiveOrder(detailsOrder)}
                  disabled={receivingId === detailsOrder.id}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#176b45] px-4 py-3 text-sm font-semibold text-white hover:bg-[#125638] disabled:opacity-50"
                >
                  <CheckCircle2 size={17} />
                  {receivingId === detailsOrder.id
                    ? "Receiving Order..."
                    : "Receive Order & Update Stock"}
                </button>
              )}

              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
