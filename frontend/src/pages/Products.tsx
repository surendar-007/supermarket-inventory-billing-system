
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Plus, Search, Package, Tags, Pencil, Trash2, X,
  RefreshCw, AlertTriangle
} from "lucide-react";
import api from "../services/api";

type Category = {
  id: string;
  name: string;
  description: string;
  active: boolean;
};

type Supplier = {
  id: string;
  name: string;
  phone: string;
  active: boolean;
};

type Product = {
  id: string;
  name: string;
  sku: string;
  category_id: string;
  category_name: string;
  supplier_id: string;
  supplier_name: string;
  purchase_price_paise: number;
  selling_price_paise: number;
  stock_quantity: number;
  min_stock_level: number;
  active: boolean;
};

type Tab = "products" | "categories";

const emptyProduct = {
  name: "",
  sku: "",
  category_id: "",
  supplier_id: "",
  purchase_price: "",
  selling_price: "",
  stock_quantity: "0",
  min_stock_level: "5",
};

const emptyCategory = { name: "", description: "" };

function money(paise: number) {
  return `₹${(paise / 100).toFixed(2)}`;
}

function errorMessage(error: unknown) {
  const err = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return err.response?.data?.message || err.message || "Something went wrong.";
}

export default function Products() {
  const [tab, setTab] = useState<Tab>("products");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState<"product" | "category" | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [categoryForm, setCategoryForm] = useState(emptyCategory);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [productRes, categoryRes, supplierRes] = await Promise.all([
        api.get("/products"),
        api.get("/categories"),
        api.get("/suppliers"),
      ]);
      setProducts(productRes.data.data || []);
      setCategories(categoryRes.data.data || []);
      setSuppliers(supplierRes.data.data || []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return products;
    return products.filter((product) =>
      [product.name, product.sku, product.category_name, product.supplier_name]
        .some((value) => value?.toLowerCase().includes(query))
    );
  }, [products, search]);

  const lowStockCount = products.filter(
    (product) => product.stock_quantity <= product.min_stock_level
  ).length;

  const openNewProduct = () => {
    setEditingProduct(null);
    setProductForm(emptyProduct);
    setError("");
    setNotice("");
    setModal("product");
  };

  const openEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      sku: product.sku,
      category_id: product.category_id,
      supplier_id: product.supplier_id,
      purchase_price: (product.purchase_price_paise / 100).toFixed(2),
      selling_price: (product.selling_price_paise / 100).toFixed(2),
      stock_quantity: String(product.stock_quantity),
      min_stock_level: String(product.min_stock_level),
    });
    setError("");
    setModal("product");
  };

  const saveProduct = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    const purchasePrice = Number(productForm.purchase_price);
    const sellingPrice = Number(productForm.selling_price);
    const stock = Number(productForm.stock_quantity);
    const minimum = Number(productForm.min_stock_level);

    if (
      !Number.isFinite(purchasePrice) || purchasePrice < 0 ||
      !Number.isFinite(sellingPrice) || sellingPrice < 0 ||
      !Number.isInteger(stock) || stock < 0 ||
      !Number.isInteger(minimum) || minimum < 0
    ) {
      setError("Enter valid prices and non-negative whole-number stock quantities.");
      setSaving(false);
      return;
    }

    const payload = {
      name: productForm.name.trim(),
      sku: productForm.sku.trim(),
      category_id: productForm.category_id,
      supplier_id: productForm.supplier_id,
      purchase_price_paise: Math.round(purchasePrice * 100),
      selling_price_paise: Math.round(sellingPrice * 100),
      stock_quantity: stock,
      min_stock_level: minimum,
    };

    try {
      if (editingProduct) {
        await api.put(`/products/${editingProduct.id}`, payload);
        setNotice("Product updated successfully.");
      } else {
        await api.post("/products", payload);
        setNotice("Product added successfully.");
      }
      setModal(null);
      await loadData();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deactivateProduct = async (product: Product) => {
    if (!window.confirm(`Deactivate "${product.name}"?`)) return;
    setError("");
    try {
      await api.delete(`/products/${product.id}`);
      setNotice(`${product.name} was deactivated.`);
      await loadData();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const openNewCategory = () => {
    setEditingCategory(null);
    setCategoryForm(emptyCategory);
    setError("");
    setModal("category");
  };

  const openEditCategory = (category: Category) => {
    setEditingCategory(category);
    setCategoryForm({
      name: category.name,
      description: category.description || "",
    });
    setError("");
    setModal("category");
  };

  const saveCategory = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (editingCategory) {
        await api.put(`/categories/${editingCategory.id}`, categoryForm);
        setNotice("Category updated successfully.");
      } else {
        await api.post("/categories", categoryForm);
        setNotice("Category added successfully.");
      }
      setModal(null);
      await loadData();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deactivateCategory = async (category: Category) => {
    if (!window.confirm(`Deactivate category "${category.name}"?`)) return;
    setError("");
    try {
      await api.delete(`/categories/${category.id}`);
      setNotice(`${category.name} was deactivated.`);
      await loadData();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const closeModal = () => {
    setModal(null);
    setError("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8b978e]">WORKSPACE</p>
          <h1 className="mt-1 text-2xl font-bold text-[#1c2c21]">Products & Inventory</h1>
          <p className="mt-1 text-sm text-[#8a968d]">Manage your products, categories and stock.</p>
        </div>
        <button
          onClick={tab === "products" ? openNewProduct : openNewCategory}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#176b45] px-4 py-3 text-sm font-semibold text-white hover:bg-[#125638]"
        >
          <Plus size={17} />
          {tab === "products" ? "Add Product" : "Add Category"}
        </button>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {notice}
          <button onClick={() => setNotice("")}><X size={16} /></button>
        </div>
      )}

      {error && !modal && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#e8ede9] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#87938b]">Active Products</span>
            <Package size={19} className="text-[#176b45]" />
          </div>
          <p className="mt-3 text-2xl font-bold text-[#203329]">{products.length}</p>
        </div>
        <div className="rounded-2xl border border-[#e8ede9] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#87938b]">Categories</span>
            <Tags size={19} className="text-[#176b45]" />
          </div>
          <p className="mt-3 text-2xl font-bold text-[#203329]">{categories.length}</p>
        </div>
        <div className="rounded-2xl border border-[#e8ede9] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#87938b]">Low Stock Items</span>
            <AlertTriangle size={19} className="text-orange-500" />
          </div>
          <p className="mt-3 text-2xl font-bold text-[#203329]">{lowStockCount}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#e8ede9] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf0ed] px-5 pt-4">
          <div className="flex gap-6">
            <button
              onClick={() => setTab("products")}
              className={`border-b-2 pb-4 text-sm font-semibold ${tab === "products" ? "border-[#176b45] text-[#176b45]" : "border-transparent text-[#89958d]"}`}
            >
              Products
            </button>
            <button
              onClick={() => setTab("categories")}
              className={`border-b-2 pb-4 text-sm font-semibold ${tab === "categories" ? "border-[#176b45] text-[#176b45]" : "border-transparent text-[#89958d]"}`}
            >
              Categories
            </button>
          </div>
          <button onClick={() => void loadData()} className="mb-3 flex items-center gap-2 text-xs text-[#718077] hover:text-[#176b45]">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {tab === "products" ? (
          <>
            <div className="border-b border-[#edf0ed] p-4">
              <div className="relative max-w-md">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9aa59d]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search product, SKU, category or supplier..."
                  className="w-full rounded-xl border border-[#e5ebe6] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#176b45]"
                />
              </div>
            </div>
            {loading ? (
              <div className="p-12 text-center text-sm text-[#87938b]">Loading products...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-12 text-center">
                <Package className="mx-auto text-[#a8b5ab]" size={32} />
                <p className="mt-3 font-semibold text-[#34483a]">No products found</p>
                <p className="mt-1 text-sm text-[#87938b]">Add your first product to start managing inventory.</p>
                <button onClick={openNewProduct} className="mt-4 rounded-xl bg-[#176b45] px-4 py-2.5 text-sm font-semibold text-white">
                  Add your first product
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-[#fafcfb] text-xs uppercase tracking-wide text-[#87938b]">
                    <tr>
                      <th className="px-5 py-4">Product</th>
                      <th className="px-5 py-4">Category</th>
                      <th className="px-5 py-4">Supplier</th>
                      <th className="px-5 py-4">Selling Price</th>
                      <th className="px-5 py-4">Stock</th>
                      <th className="px-5 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf0ed]">
                    {filteredProducts.map((product) => (
                      <tr key={product.id} className="hover:bg-[#fbfdfb]">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-[#293b30]">{product.name}</p>
                          <p className="mt-1 text-xs text-[#929e95]">{product.sku}</p>
                        </td>
                        <td className="px-5 py-4 text-[#65736a]">{product.category_name}</td>
                        <td className="px-5 py-4 text-[#65736a]">{product.supplier_name}</td>
                        <td className="px-5 py-4 font-semibold text-[#34483a]">{money(product.selling_price_paise)}</td>
                        <td className="px-5 py-4">
                          <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${product.stock_quantity <= product.min_stock_level ? "bg-orange-50 text-orange-700" : "bg-green-50 text-green-700"}`}>
                            {product.stock_quantity} units
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button onClick={() => openEditProduct(product)} title="Edit product" className="rounded-lg border border-[#e5ebe6] p-2 text-[#64736a] hover:bg-[#eaf5ee] hover:text-[#176b45]">
                              <Pencil size={15} />
                            </button>
                            <button onClick={() => void deactivateProduct(product)} title="Deactivate product" className="rounded-lg border border-[#f1e2e0] p-2 text-red-500 hover:bg-red-50">
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          loading ? (
            <div className="p-12 text-center text-sm text-[#87938b]">Loading categories...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-[#fafcfb] text-xs uppercase tracking-wide text-[#87938b]">
                  <tr>
                    <th className="px-5 py-4">Category</th>
                    <th className="px-5 py-4">Description</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf0ed]">
                  {categories.map((category) => (
                    <tr key={category.id}>
                      <td className="px-5 py-4 font-semibold text-[#293b30]">{category.name}</td>
                      <td className="px-5 py-4 text-[#65736a]">{category.description || "—"}</td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => openEditCategory(category)} title="Edit category" className="rounded-lg border border-[#e5ebe6] p-2 text-[#64736a] hover:bg-[#eaf5ee] hover:text-[#176b45]">
                            <Pencil size={15} />
                          </button>
                          <button onClick={() => void deactivateCategory(category)} title="Deactivate category" className="rounded-lg border border-[#f1e2e0] p-2 text-red-500 hover:bg-red-50">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {categories.length === 0 && (
                    <tr><td colSpan={3} className="p-10 text-center text-sm text-[#87938b]">No categories yet. Add your first category.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#edf0ed] px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[#203329]">
                  {modal === "product"
                    ? editingProduct ? "Edit Product" : "Add New Product"
                    : editingCategory ? "Edit Category" : "Add New Category"}
                </h2>
                <p className="mt-1 text-xs text-[#87938b]">Enter the details below.</p>
              </div>
              <button onClick={closeModal} className="rounded-lg p-2 text-[#87938b] hover:bg-[#f5f8f5]"><X size={19} /></button>
            </div>

            {modal === "product" ? (
              <form onSubmit={saveProduct} className="space-y-4 p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-[#526157] sm:col-span-2">
                    Product Name *
                    <input required maxLength={120} value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} className="mt-2 w-full rounded-xl border border-[#dfe7e1] px-3 py-3 text-sm font-normal outline-none focus:border-[#176b45]" placeholder="e.g. Aavin Toned Milk" />
                  </label>
                  <label className="text-xs font-semibold text-[#526157]">
                    SKU *
                    <input required maxLength={40} value={productForm.sku} onChange={(e) => setProductForm({ ...productForm, sku: e.target.value.toUpperCase() })} className="mt-2 w-full rounded-xl border border-[#dfe7e1] px-3 py-3 text-sm font-normal outline-none focus:border-[#176b45]" placeholder="e.g. DAIRY001" />
                  </label>
                  <label className="text-xs font-semibold text-[#526157]">
                    Category *
                    <select required value={productForm.category_id} onChange={(e) => setProductForm({ ...productForm, category_id: e.target.value })} className="mt-2 w-full rounded-xl border border-[#dfe7e1] bg-white px-3 py-3 text-sm font-normal outline-none focus:border-[#176b45]">
                      <option value="">Select category</option>
                      {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-[#526157] sm:col-span-2">
                    Supplier *
                    <select required value={productForm.supplier_id} onChange={(e) => setProductForm({ ...productForm, supplier_id: e.target.value })} className="mt-2 w-full rounded-xl border border-[#dfe7e1] bg-white px-3 py-3 text-sm font-normal outline-none focus:border-[#176b45]">
                      <option value="">Select supplier</option>
                      {suppliers.map((item) => <option key={item.id} value={item.id}>{item.name}{item.phone ? ` — ${item.phone}` : ""}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-[#526157]">
                    Purchase Price (₹) *
                    <input required type="number" min="0" step="0.01" value={productForm.purchase_price} onChange={(e) => setProductForm({ ...productForm, purchase_price: e.target.value })} className="mt-2 w-full rounded-xl border border-[#dfe7e1] px-3 py-3 text-sm font-normal outline-none focus:border-[#176b45]" placeholder="0.00" />
                  </label>
                  <label className="text-xs font-semibold text-[#526157]">
                    Selling Price (₹) *
                    <input required type="number" min="0" step="0.01" value={productForm.selling_price} onChange={(e) => setProductForm({ ...productForm, selling_price: e.target.value })} className="mt-2 w-full rounded-xl border border-[#dfe7e1] px-3 py-3 text-sm font-normal outline-none focus:border-[#176b45]" placeholder="0.00" />
                  </label>
                  <label className="text-xs font-semibold text-[#526157]">
                    Initial Stock *
                    <input required type="number" min="0" step="1" value={productForm.stock_quantity} onChange={(e) => setProductForm({ ...productForm, stock_quantity: e.target.value })} className="mt-2 w-full rounded-xl border border-[#dfe7e1] px-3 py-3 text-sm font-normal outline-none focus:border-[#176b45]" />
                  </label>
                  <label className="text-xs font-semibold text-[#526157]">
                    Minimum Stock Alert *
                    <input required type="number" min="0" step="1" value={productForm.min_stock_level} onChange={(e) => setProductForm({ ...productForm, min_stock_level: e.target.value })} className="mt-2 w-full rounded-xl border border-[#dfe7e1] px-3 py-3 text-sm font-normal outline-none focus:border-[#176b45]" />
                  </label>
                </div>

                {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
                {categories.length === 0 || suppliers.length === 0 ? (
                  <p className="rounded-lg bg-orange-50 p-3 text-sm text-orange-800">Add at least one category and one supplier before creating a product.</p>
                ) : null}
                <div className="flex justify-end gap-3 border-t border-[#edf0ed] pt-4">
                  <button type="button" onClick={closeModal} className="rounded-xl border border-[#dfe7e1] px-4 py-2.5 text-sm font-semibold text-[#526157]">Cancel</button>
                  <button disabled={saving || categories.length === 0 || suppliers.length === 0} className="rounded-xl bg-[#176b45] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                    {saving ? "Saving..." : editingProduct ? "Save Changes" : "Create Product"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={saveCategory} className="space-y-4 p-6">
                <label className="block text-xs font-semibold text-[#526157]">
                  Category Name *
                  <input required maxLength={60} value={categoryForm.name} onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })} className="mt-2 w-full rounded-xl border border-[#dfe7e1] px-3 py-3 text-sm font-normal outline-none focus:border-[#176b45]" placeholder="e.g. Dairy Products" />
                </label>
                <label className="block text-xs font-semibold text-[#526157]">
                  Description
                  <textarea rows={3} value={categoryForm.description} onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })} className="mt-2 w-full resize-none rounded-xl border border-[#dfe7e1] px-3 py-3 text-sm font-normal outline-none focus:border-[#176b45]" placeholder="Brief category description" />
                </label>
                {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
                <div className="flex justify-end gap-3 border-t border-[#edf0ed] pt-4">
                  <button type="button" onClick={closeModal} className="rounded-xl border border-[#dfe7e1] px-4 py-2.5 text-sm font-semibold text-[#526157]">Cancel</button>
                  <button disabled={saving} className="rounded-xl bg-[#176b45] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                    {saving ? "Saving..." : editingCategory ? "Save Changes" : "Create Category"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
