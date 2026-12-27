
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Plus, Search, Truck, Pencil, Trash2, X, RefreshCw } from "lucide-react";
import api from "../services/api";

type Supplier = {
  id: string;
  name: string;
  phone: string;
  address: string;
  active: boolean;
};

const emptyForm = { name: "", phone: "", address: "" };

function getError(error: unknown) {
  const err = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return err.response?.data?.message || err.message || "Something went wrong.";
}

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSuppliers = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/suppliers");
      setSuppliers(response.data.data || []);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSuppliers();
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return suppliers;
    return suppliers.filter((supplier) =>
      [supplier.name, supplier.phone, supplier.address]
        .some((value) => value?.toLowerCase().includes(query))
    );
  }, [suppliers, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (supplier: Supplier) => {
    setEditing(supplier);
    setForm({
      name: supplier.name,
      phone: supplier.phone || "",
      address: supplier.address || "",
    });
    setError("");
    setModalOpen(true);
  };

  const saveSupplier = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      if (editing) {
        await api.put(`/suppliers/${editing.id}`, form);
        setNotice("Supplier updated successfully.");
      } else {
        await api.post("/suppliers", form);
        setNotice("Supplier added successfully.");
      }
      setModalOpen(false);
      await loadSuppliers();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const deactivateSupplier = async (supplier: Supplier) => {
    if (!window.confirm(`Deactivate supplier "${supplier.name}"?`)) return;
    setError("");
    try {
      await api.delete(`/suppliers/${supplier.id}`);
      setNotice(`${supplier.name} was deactivated.`);
      await loadSuppliers();
    } catch (err) {
      setError(getError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8b978e]">WORKSPACE</p>
          <h1 className="mt-1 text-2xl font-bold text-[#1c2c21]">Suppliers</h1>
          <p className="mt-1 text-sm text-[#8a968d]">Manage supplier details and relationships.</p>
        </div>
        <button onClick={openCreate} className="flex items-center justify-center gap-2 rounded-xl bg-[#176b45] px-4 py-3 text-sm font-semibold text-white hover:bg-[#125638]">
          <Plus size={17} /> Add Supplier
        </button>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {notice}
          <button onClick={() => setNotice("")}><X size={16} /></button>
        </div>
      )}

      {error && !modalOpen && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#e8ede9] bg-white p-5">
          <p className="text-sm text-[#87938b]">Active Suppliers</p>
          <p className="mt-3 text-2xl font-bold text-[#203329]">{suppliers.length}</p>
        </div>
        <div className="rounded-2xl border border-[#e8ede9] bg-white p-5">
          <p className="text-sm text-[#87938b]">Suppliers with Contact Numbers</p>
          <p className="mt-3 text-2xl font-bold text-[#203329]">{suppliers.filter((s) => s.phone).length}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e8ede9] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf0ed] p-4">
          <div className="relative w-full max-w-md">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9aa59d]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search suppliers..." className="w-full rounded-xl border border-[#e5ebe6] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#176b45]" />
          </div>
          <button onClick={() => void loadSuppliers()} className="flex items-center gap-2 text-xs text-[#718077] hover:text-[#176b45]">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-[#87938b]">Loading suppliers...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Truck size={32} className="mx-auto text-[#a8b5ab]" />
            <p className="mt-3 font-semibold text-[#34483a]">No suppliers found</p>
            <p className="mt-1 text-sm text-[#87938b]">Add your suppliers to link them with products.</p>
            <button onClick={openCreate} className="mt-4 rounded-xl bg-[#176b45] px-4 py-2.5 text-sm font-semibold text-white">Add your first supplier</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-[#fafcfb] text-xs uppercase tracking-wide text-[#87938b]">
                <tr>
                  <th className="px-5 py-4">Supplier</th>
                  <th className="px-5 py-4">Phone</th>
                  <th className="px-5 py-4">Address</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0ed]">
                {filtered.map((supplier) => (
                  <tr key={supplier.id} className="hover:bg-[#fbfdfb]">
                    <td className="px-5 py-4 font-semibold text-[#293b30]">{supplier.name}</td>
                    <td className="px-5 py-4 text-[#65736a]">{supplier.phone || "—"}</td>
                    <td className="px-5 py-4 text-[#65736a]">{supplier.address || "—"}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openEdit(supplier)} title="Edit supplier" className="rounded-lg border border-[#e5ebe6] p-2 text-[#64736a] hover:bg-[#eaf5ee] hover:text-[#176b45]">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => void deactivateSupplier(supplier)} title="Deactivate supplier" className="rounded-lg border border-[#f1e2e0] p-2 text-red-500 hover:bg-red-50">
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
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#edf0ed] px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[#203329]">{editing ? "Edit Supplier" : "Add New Supplier"}</h2>
                <p className="mt-1 text-xs text-[#87938b]">Enter supplier contact details.</p>
              </div>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-2 text-[#87938b] hover:bg-[#f5f8f5]"><X size={19} /></button>
            </div>
            <form onSubmit={saveSupplier} className="space-y-4 p-6">
              <label className="block text-xs font-semibold text-[#526157]">
                Supplier Name *
                <input required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-2 w-full rounded-xl border border-[#dfe7e1] px-3 py-3 text-sm font-normal outline-none focus:border-[#176b45]" placeholder="e.g. ABC Distributors" />
              </label>
              <label className="block text-xs font-semibold text-[#526157]">
                Phone Number
                <input maxLength={20} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-2 w-full rounded-xl border border-[#dfe7e1] px-3 py-3 text-sm font-normal outline-none focus:border-[#176b45]" placeholder="Supplier contact number" />
              </label>
              <label className="block text-xs font-semibold text-[#526157]">
                Address
                <textarea rows={3} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-2 w-full resize-none rounded-xl border border-[#dfe7e1] px-3 py-3 text-sm font-normal outline-none focus:border-[#176b45]" placeholder="Supplier address" />
              </label>
              {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
              <div className="flex justify-end gap-3 border-t border-[#edf0ed] pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-[#dfe7e1] px-4 py-2.5 text-sm font-semibold text-[#526157]">Cancel</button>
                <button disabled={saving} className="rounded-xl bg-[#176b45] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                  {saving ? "Saving..." : editing ? "Save Changes" : "Create Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
