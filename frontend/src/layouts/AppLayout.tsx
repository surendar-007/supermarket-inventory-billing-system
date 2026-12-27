
import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Truck,
  ReceiptText,
  Store,
  Search,
  Bell,
  Menu,
  X,
  ClipboardList,
  History,
  ChartLine,
} from "lucide-react";
import { useState } from "react";

const navigation = [
  { label: "Dashboard", path: "/", icon: LayoutDashboard },
  { label: "Products & Inventory", path: "/products", icon: Package },
  { label: "Suppliers", path: "/suppliers", icon: Truck },
  { label: "Purchase Orders", path: "/purchase-orders", icon: ClipboardList },
  { label: "Stock Movements", path: "/stock-movements", icon: History },
  { label: "Billing & Sales", path: "/billing", icon: ReceiptText },
  { label: "Reports & Analytics", path: "/reports", icon: ChartLine },
];

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f6f8f6] lg:flex">
      {mobileOpen && (
        <button
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#e8ede9] bg-white transition-transform lg:sticky lg:inset-y-auto lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center gap-3 border-b border-[#edf0ed] px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#176b45] text-white">
            <Store size={21} />
          </div>

          <div>
            <p className="text-[15px] font-bold tracking-tight text-[#17211c]">
              FreshMart
            </p>
            <p className="text-xs text-[#87938b]">
              Management System
            </p>
          </div>

          <button
            className="ml-auto lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <div className="px-4 pt-7">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#a0aaa3]">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map(({ label, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                end={path === "/"}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition ${
                    isActive
                      ? "bg-[#eaf5ee] text-[#176b45]"
                      : "text-[#66736b] hover:bg-[#f5f8f5] hover:text-[#24352b]"
                  }`
                }
              >
                <Icon size={18} strokeWidth={1.8} />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="mt-auto border-t border-[#edf0ed] p-5">
          <div className="rounded-xl bg-[#f5f8f5] p-4">
            <p className="text-xs font-semibold text-[#34483a]">
              Store Admin
            </p>
            <p className="mt-1 text-[11px] text-[#87938b]">
              Administrator account
            </p>
          </div>

          <p className="mt-4 text-center text-[10px] text-[#a0aaa3]">
            FreshMart v1.0
          </p>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[#e8ede9] bg-white/95 px-5 backdrop-blur md:px-8">
          <div className="flex items-center gap-3">
            <button
              className="text-[#526157] lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            <div>
              <p className="text-sm font-semibold text-[#26372d]">
                Supermarket Management
              </p>
              <p className="hidden text-xs text-[#98a39b] sm:block">
                Manage your store operations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-[#e8ede9] bg-[#fafcfb] px-3 py-2 md:flex">
              <Search size={15} className="text-[#9aa59d]" />
              <input
                placeholder="Search anything..."
                className="w-36 bg-transparent text-xs outline-none placeholder:text-[#aab3ac]"
              />
            </div>

            <button
              aria-label="Notifications"
              className="relative rounded-xl border border-[#e8ede9] p-2.5 text-[#718077] hover:bg-[#f7faf7]"
            >
              <Bell size={17} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#e58b45]" />
            </button>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e5f1e9] text-xs font-bold text-[#176b45]">
              SA
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] p-5 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
