
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  ReceiptText,
  CreditCard,
  Banknote,
  Smartphone,
  RefreshCw,
  CheckCircle2,
  Printer,
  Package,
  AlertCircle,
  X,
  Eye,
} from "lucide-react";
import api from "../services/api";

type Product = {
  id?: string;
  _id?: string;
  name: string;
  sku: string;
  selling_price_paise: number;
  stock_quantity: number;
  category_name?: string;
};

type CartItem = {
  product: Product;
  quantity: number;
};

type SaleItem = {
  product_id?: string;
  product_name: string;
  sku?: string;
  quantity: number;
  unit_price_paise: number;
  line_total_paise: number;
};

type Sale = {
  id?: string;
  invoice_number: string;
  items: SaleItem[];
  subtotal_paise: number;
  discount_paise: number;
  total_paise: number;
  payment_method: string;
  status: string;
  created_at: string;
};

const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format((paise || 0) / 100);

const getProductId = (product: Product) =>
  String(product.id ?? product._id ?? "");

const getErrorMessage = (error: unknown, fallback: string) => {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (
      error as {
        response?: {
          data?: { message?: string };
        };
      }
    ).response;

    return response?.data?.message || fallback;
  }

  return fallback;
};

export default function Billing() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [discount, setDiscount] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "upi">("cash");

  const [sales, setSales] = useState<Sale[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingSales, setLoadingSales] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [completedSale, setCompletedSale] = useState<Sale | null>(null);
  const [isHistoricalInvoice, setIsHistoricalInvoice] = useState(false);

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (total, item) =>
          total + item.product.selling_price_paise * item.quantity,
        0
      ),
    [cart]
  );

  const discountRupees = Math.max(0, Number(discount) || 0);
  const discountPaise = Math.round(discountRupees * 100);
  const total = Math.max(0, subtotal - discountPaise);

  const loadProducts = useCallback(async (searchTerm = "") => {
    setLoadingProducts(true);

    try {
      const response = await api.get("/billing/products", {
        params: searchTerm.trim()
          ? { search: searchTerm.trim() }
          : {},
      });

      setProducts(response.data.data || []);
      setError("");
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to load products. Check your backend connection."
        )
      );
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const loadSales = useCallback(async () => {
    setLoadingSales(true);

    try {
      const response = await api.get("/sales");
      setSales(response.data.data || []);
    } catch {
      setSales([]);
    } finally {
      setLoadingSales(false);
    }
  }, []);

  useEffect(() => {
    loadSales();
  }, [loadSales]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadProducts(search);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [search, loadProducts]);

  const addToCart = (product: Product) => {
    const productId = getProductId(product);

    if (!productId || product.stock_quantity <= 0) {
      return;
    }

    setCart((current) => {
      const existing = current.find(
        (item) => getProductId(item.product) === productId
      );

      if (existing) {
        if (existing.quantity >= product.stock_quantity) {
          setError(`Only ${product.stock_quantity} units are available.`);
          return current;
        }

        return current.map((item) =>
          getProductId(item.product) === productId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...current, { product, quantity: 1 }];
    });

    setError("");
    setSuccessMessage("");
  };

  const updateQuantity = (productId: string, change: number) => {
    setCart((current) =>
      current
        .map((item) => {
          if (getProductId(item.product) !== productId) {
            return item;
          }

          const nextQuantity = item.quantity + change;

          if (nextQuantity > item.product.stock_quantity) {
            setError(
              `Only ${item.product.stock_quantity} units of ${item.product.name} are available.`
            );
            return item;
          }

          return { ...item, quantity: nextQuantity };
        })
        .filter((item) => item.quantity > 0)
    );

    setSuccessMessage("");
  };

  const removeFromCart = (productId: string) => {
    setCart((current) =>
      current.filter(
        (item) => getProductId(item.product) !== productId
      )
    );

    setError("");
    setSuccessMessage("");
  };

  const clearCart = () => {
    setCart([]);
    setDiscount("0");
    setError("");
    setSuccessMessage("");
  };

  const completeCheckout = async () => {
    if (cart.length === 0) {
      setError("Add at least one product to the cart.");
      return;
    }

    if (!Number.isFinite(discountRupees) || discountRupees < 0) {
      setError("Enter a valid discount amount.");
      return;
    }

    if (discountPaise > subtotal) {
      setError("Discount cannot exceed the subtotal.");
      return;
    }

    setCheckoutLoading(true);
    setError("");
    setSuccessMessage("");

    try {
      const payload = {
        items: cart.map((item) => ({
          product_id: getProductId(item.product),
          quantity: item.quantity,
        })),
        discount_paise: discountPaise,
        payment_method: paymentMethod,
      };

      const response = await api.post("/sales", payload);
      const sale: Sale = response.data.data;

      setCompletedSale(sale);
      setIsHistoricalInvoice(false);
      setSuccessMessage("Sale completed successfully.");
      setCart([]);
      setDiscount("0");

      await Promise.all([loadProducts(search), loadSales()]);
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to complete the sale. Please try again."
        )
      );
    } finally {
      setCheckoutLoading(false);
    }
  };

  const viewInvoice = async (invoiceNumber: string) => {
    setInvoiceLoading(true);
    setError("");

    try {
      const response = await api.get(
        `/sales/invoice/${encodeURIComponent(invoiceNumber)}`
      );

      setCompletedSale(response.data.data);
      setIsHistoricalInvoice(true);
      setSuccessMessage("");
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to load this invoice. Please try again."
        )
      );
    } finally {
      setInvoiceLoading(false);
    }
  };

  const closeReceipt = () => {
    setCompletedSale(null);
    setIsHistoricalInvoice(false);
    setSuccessMessage("");
  };

  const formatDate = (date: string) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    return Number.isNaN(parsedDate.getTime())
      ? "—"
      : parsedDate.toLocaleString("en-IN");
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#8b978e]">
            SALES MANAGEMENT
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1c2c21]">
            Billing & POS
          </h1>
          <p className="mt-1 text-sm text-[#8a968d]">
            Create bills, process payments and manage transactions.
          </p>
        </div>

        <button
          onClick={() => {
            loadProducts(search);
            loadSales();
          }}
          className="flex items-center gap-2 rounded-xl border border-[#e2e9e3] bg-white px-4 py-2.5 text-xs font-semibold text-[#526157] hover:bg-[#f8faf8]"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-[#f1d8c8] bg-[#fff8f3] px-4 py-3 text-sm text-[#9a572f]">
          <div className="flex items-center gap-2">
            <AlertCircle size={17} className="shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError("")} aria-label="Dismiss error">
            <X size={16} />
          </button>
        </div>
      )}

      {successMessage && !completedSale && (
        <div className="flex items-center gap-2 rounded-xl border border-[#d5eadb] bg-[#f1faf3] px-4 py-3 text-sm text-[#287448]">
          <CheckCircle2 size={17} />
          {successMessage}
        </div>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[1.35fr_0.85fr]">
        <section className="overflow-hidden rounded-2xl border border-[#e9eeea] bg-white">
          <div className="border-b border-[#edf0ed] p-5 md:p-6">
            <div className="flex items-center gap-2">
              <Package size={18} className="text-[#39805a]" />
              <h2 className="text-[15px] font-bold text-[#26372d]">
                Select Products
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#96a198]">
              Search products by name or SKU and add them to the bill.
            </p>

            <div className="relative mt-5">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9aa59d]"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search product name or SKU..."
                className="w-full rounded-xl border border-[#e5ebe6] bg-[#fafcfb] py-3 pl-10 pr-4 text-sm text-[#34483a] outline-none transition focus:border-[#75a889] focus:ring-2 focus:ring-[#e5f2e9]"
              />
            </div>
          </div>

          <div className="max-h-[570px] overflow-y-auto p-4 md:p-5">
            {loadingProducts ? (
              <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-[#96a198]">
                <RefreshCw size={17} className="animate-spin" />
                Loading products...
              </div>
            ) : products.length === 0 ? (
              <div className="flex min-h-48 flex-col items-center justify-center text-center">
                <Package size={30} className="text-[#bdc9bf]" />
                <p className="mt-3 text-sm font-semibold text-[#526157]">
                  No products found
                </p>
                <p className="mt-1 text-xs text-[#98a39b]">
                  Try another product name or SKU.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {products.map((product) => {
                  const productId = getProductId(product);
                  const inCart = cart.find(
                    (item) =>
                      getProductId(item.product) === productId
                  );
                  const unavailable = product.stock_quantity <= 0;

                  return (
                    <div
                      key={productId}
                      className="rounded-xl border border-[#e9eeea] p-4 transition hover:border-[#c9ddce] hover:shadow-[0_3px_12px_rgba(20,50,30,0.04)]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-[#2b3c31]">
                            {product.name}
                          </h3>
                          <p className="mt-1 text-[11px] text-[#98a39b]">
                            SKU: {product.sku}
                          </p>
                        </div>

                        {inCart && (
                          <span className="shrink-0 rounded-lg bg-[#eaf5ee] px-2 py-1 text-[10px] font-semibold text-[#287448]">
                            In cart: {inCart.quantity}
                          </span>
                        )}
                      </div>

                      <div className="mt-4 flex items-end justify-between gap-2">
                        <div>
                          <p className="text-base font-bold text-[#23734b]">
                            {money(product.selling_price_paise)}
                          </p>
                          <p
                            className={`mt-1 text-[11px] ${
                              unavailable
                                ? "text-[#c36b55]"
                                : "text-[#98a39b]"
                            }`}
                          >
                            {unavailable
                              ? "Out of stock"
                              : `${product.stock_quantity} in stock`}
                          </p>
                        </div>

                        <button
                          disabled={unavailable}
                          onClick={() => addToCart(product)}
                          className="flex items-center gap-1.5 rounded-lg bg-[#176b45] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-[#125737] disabled:cursor-not-allowed disabled:bg-[#c4cec7]"
                        >
                          <Plus size={14} />
                          Add
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#e9eeea] bg-white">
          <div className="flex items-center justify-between border-b border-[#edf0ed] p-5 md:p-6">
            <div>
              <div className="flex items-center gap-2">
                <ShoppingCart size={18} className="text-[#39805a]" />
                <h2 className="text-[15px] font-bold text-[#26372d]">
                  Current Bill
                </h2>
              </div>
              <p className="mt-1 text-xs text-[#96a198]">
                {cart.length} product{cart.length === 1 ? "" : "s"} in cart
              </p>
            </div>

            {cart.length > 0 && (
              <button
                onClick={clearCart}
                className="text-xs font-semibold text-[#bd6a57] hover:text-[#9f4938]"
              >
                Clear cart
              </button>
            )}
          </div>

          <div className="max-h-[350px] min-h-[180px] overflow-y-auto p-5">
            {cart.length === 0 ? (
              <div className="flex min-h-40 flex-col items-center justify-center text-center">
                <ShoppingCart size={30} className="text-[#bdc9bf]" />
                <p className="mt-3 text-sm font-semibold text-[#526157]">
                  Your cart is empty
                </p>
                <p className="mt-1 text-xs text-[#98a39b]">
                  Add products to start a new bill.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {cart.map((item) => {
                  const productId = getProductId(item.product);

                  return (
                    <div
                      key={productId}
                      className="border-b border-[#f0f3f0] pb-4 last:border-0 last:pb-0"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#34483a]">
                            {item.product.name}
                          </p>
                          <p className="mt-1 text-[11px] text-[#98a39b]">
                            {money(item.product.selling_price_paise)} each
                          </p>
                        </div>

                        <p className="shrink-0 text-sm font-bold text-[#34483a]">
                          {money(
                            item.product.selling_price_paise *
                              item.quantity
                          )}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateQuantity(productId, -1)}
                            className="rounded-lg border border-[#e5ebe6] p-1.5 text-[#607066] hover:bg-[#f5f8f5]"
                            aria-label="Decrease quantity"
                          >
                            <Minus size={13} />
                          </button>

                          <span className="w-7 text-center text-xs font-bold text-[#34483a]">
                            {item.quantity}
                          </span>

                          <button
                            onClick={() => updateQuantity(productId, 1)}
                            disabled={
                              item.quantity >= item.product.stock_quantity
                            }
                            className="rounded-lg border border-[#e5ebe6] p-1.5 text-[#607066] hover:bg-[#f5f8f5] disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label="Increase quantity"
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        <button
                          onClick={() => removeFromCart(productId)}
                          className="rounded-lg p-1.5 text-[#c17b6c] hover:bg-[#fff2ef]"
                          aria-label="Remove product"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-4 border-t border-[#edf0ed] bg-[#fafcfb] p-5">
            <div>
              <label className="mb-2 block text-xs font-semibold text-[#66736b]">
                Discount amount (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={discount}
                onChange={(event) => setDiscount(event.target.value)}
                className="w-full rounded-xl border border-[#e5ebe6] bg-white px-3 py-2.5 text-sm text-[#34483a] outline-none focus:border-[#75a889]"
                placeholder="0.00"
              />
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-[#7e8a81]">
                <span>Subtotal</span>
                <span>{money(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#7e8a81]">
                <span>Discount</span>
                <span className="text-[#bd6a57]">
                  - {money(discountPaise)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#e8ede9] pt-3 text-base font-bold text-[#26372d]">
                <span>Total</span>
                <span className="text-[#176b45]">{money(total)}</span>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-[#66736b]">
                Payment method
              </p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setPaymentMethod("cash")}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-semibold transition ${
                    paymentMethod === "cash"
                      ? "border-[#7eae8d] bg-[#eaf5ee] text-[#176b45]"
                      : "border-[#e5ebe6] bg-white text-[#758178]"
                  }`}
                >
                  <Banknote size={16} />
                  Cash
                </button>

                <button
                  onClick={() => setPaymentMethod("upi")}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-semibold transition ${
                    paymentMethod === "upi"
                      ? "border-[#7eae8d] bg-[#eaf5ee] text-[#176b45]"
                      : "border-[#e5ebe6] bg-white text-[#758178]"
                  }`}
                >
                  <Smartphone size={16} />
                  UPI
                </button>
              </div>
            </div>

            <button
              onClick={completeCheckout}
              disabled={cart.length === 0 || checkoutLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#176b45] py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#125737] disabled:cursor-not-allowed disabled:bg-[#b8c6bc]"
            >
              {checkoutLoading ? (
                <RefreshCw size={17} className="animate-spin" />
              ) : (
                <CreditCard size={17} />
              )}
              {checkoutLoading ? "Processing..." : "Complete Sale"}
            </button>
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#e9eeea] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#edf0ed] px-5 py-5 md:px-6">
          <div>
            <h2 className="text-[15px] font-bold text-[#26372d]">
              Recent Sales
            </h2>
            <p className="mt-1 text-xs text-[#96a198]">
              Select an invoice to view or print it again.
            </p>
          </div>
          <span className="rounded-lg bg-[#edf6ef] px-3 py-1.5 text-[11px] font-semibold text-[#34734d]">
            Latest 100
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="bg-[#fafcfb] text-[10px] uppercase tracking-wider text-[#9aa59d]">
              <tr>
                <th className="px-6 py-3 font-semibold">Invoice</th>
                <th className="px-6 py-3 font-semibold">Items</th>
                <th className="px-6 py-3 font-semibold">Payment</th>
                <th className="px-6 py-3 font-semibold">Date</th>
                <th className="px-6 py-3 text-right font-semibold">
                  Amount
                </th>
                <th className="px-6 py-3 text-center font-semibold">
                  Action
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#f0f3f0] text-xs">
              {sales.map((sale) => (
                <tr key={sale.invoice_number} className="text-[#526157]">
                  <td className="px-6 py-4 font-semibold text-[#2d4635]">
                    {sale.invoice_number}
                  </td>
                  <td className="px-6 py-4">
                    {sale.items?.length ?? 0}
                  </td>
                  <td className="px-6 py-4 capitalize">
                    {sale.payment_method}
                  </td>
                  <td className="px-6 py-4">
                    {formatDate(sale.created_at)}
                  </td>
                  <td className="px-6 py-4 text-right font-semibold">
                    {money(sale.total_paise)}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => viewInvoice(sale.invoice_number)}
                      disabled={invoiceLoading}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce9df] bg-[#f4faf5] px-3 py-2 text-[11px] font-semibold text-[#287448] transition hover:bg-[#eaf5ee] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {invoiceLoading ? (
                        <RefreshCw size={13} className="animate-spin" />
                      ) : (
                        <Eye size={13} />
                      )}
                      View Invoice
                    </button>
                  </td>
                </tr>
              ))}

              {!loadingSales && sales.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-[#9aa59d]"
                  >
                    No completed sales yet.
                  </td>
                </tr>
              )}

              {loadingSales && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-[#9aa59d]"
                  >
                    Loading sales history...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {completedSale && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/40 p-4 print-overlay">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl print-modal">
            <div className="no-print flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#eaf5ee] p-3 text-[#23734b]">
                  {isHistoricalInvoice ? (
                    <ReceiptText size={24} />
                  ) : (
                    <CheckCircle2 size={24} />
                  )}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#26372d]">
                    {isHistoricalInvoice
                      ? "Invoice details"
                      : "Sale completed!"}
                  </h2>
                  <p className="mt-1 text-xs text-[#8a968d]">
                    {isHistoricalInvoice
                      ? "View or print this previous transaction."
                      : "Your invoice has been generated."}
                  </p>
                </div>
              </div>

              <button
                onClick={closeReceipt}
                className="rounded-lg p-2 text-[#8a968d] hover:bg-[#f5f8f5]"
                aria-label="Close invoice"
              >
                <X size={18} />
              </button>
            </div>

            <div
              id="invoice-print"
              className="mt-6 rounded-xl border border-dashed border-[#dce6de] bg-white p-5"
            >
              <div className="text-center">
                <h3 className="text-lg font-bold text-[#176b45]">
                  FreshMart
                </h3>
                <p className="mt-1 text-[11px] text-[#8a968d]">
                  Supermarket Billing Invoice
                </p>
                <div className="my-4 border-t border-dashed border-[#dce6de]" />
              </div>

              <div className="flex justify-between gap-3 text-xs">
                <span className="text-[#8a968d]">Invoice number</span>
                <span className="font-semibold text-[#34483a]">
                  {completedSale.invoice_number}
                </span>
              </div>

              <div className="mt-2 flex justify-between gap-3 text-xs">
                <span className="text-[#8a968d]">Date</span>
                <span className="text-right font-medium text-[#34483a]">
                  {formatDate(completedSale.created_at)}
                </span>
              </div>

              <div className="my-4 border-t border-dashed border-[#dce6de]" />

              <div className="space-y-3">
                {completedSale.items.map((item, index) => (
                  <div
                    key={`${item.product_name}-${index}`}
                    className="flex justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#34483a]">
                        {item.product_name}
                      </p>
                      <p className="mt-1 text-[#8a968d]">
                        {item.quantity} × {money(item.unit_price_paise)}
                      </p>
                    </div>
                    <p className="font-semibold text-[#34483a]">
                      {money(item.line_total_paise)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="my-4 border-t border-dashed border-[#dce6de]" />

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-[#7e8a81]">
                  <span>Subtotal</span>
                  <span>{money(completedSale.subtotal_paise)}</span>
                </div>
                <div className="flex justify-between text-[#7e8a81]">
                  <span>Discount</span>
                  <span>- {money(completedSale.discount_paise)}</span>
                </div>
                <div className="flex justify-between border-t border-[#e8ede9] pt-3 text-base font-bold text-[#176b45]">
                  <span>Total paid</span>
                  <span>{money(completedSale.total_paise)}</span>
                </div>
                <div className="flex justify-between pt-2 text-[#7e8a81]">
                  <span>Payment method</span>
                  <span className="font-semibold capitalize">
                    {completedSale.payment_method}
                  </span>
                </div>
              </div>

              <p className="mt-6 text-center text-[11px] text-[#98a39b]">
                Thank you for shopping with FreshMart!
              </p>
            </div>

            <div className="no-print mt-5 flex gap-3">
              <button
                onClick={() => window.print()}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#dce6de] py-3 text-xs font-semibold text-[#526157] hover:bg-[#f7faf7]"
              >
                <Printer size={16} />
                Print Invoice
              </button>

              <button
                onClick={closeReceipt}
                className="flex-1 rounded-xl bg-[#176b45] py-3 text-xs font-semibold text-white hover:bg-[#125737]"
              >
                {isHistoricalInvoice ? "Close" : "New Bill"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
