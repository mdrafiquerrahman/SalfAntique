import Link from "next/link";
import { headers } from "next/headers";
import { verifyAdminSession } from "@/lib/supabase/data";
import {
  Gem,
  ShoppingBag,
  TicketPercent,
  Mail,
  AlertTriangle,
  IndianRupee,
  FolderTree,
  Users,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const headerStore = await headers();
  const host = (headerStore.get("host") || "").toLowerCase();
  const isSubdomain =
    host === "admin.ethenicglitz.com" ||
    host.startsWith("admin.localhost") ||
    host.startsWith("admin.");
  const prefix = isSubdomain ? "" : "/admin";

  const { supabase } = await verifyAdminSession();

  const [
    productsRes,
    categoriesRes,
    ordersRes,
    couponsRes,
    inquiriesRes,
    subscribersRes,
  ] = await Promise.all([
    supabase.from("products").select("id, name, price, is_active, stock_quantity, slug"),
    supabase.from("categories").select("id", { count: "exact", head: true }),
    supabase
      .from("orders")
      .select("id, order_number, customer_name, total_amount, payment_status, order_status, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.from("coupons").select("id, is_active"),
    supabase
      .from("inquiries")
      .select("id, name, purpose, status, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.from("newsletter_subscribers").select("id", { count: "exact", head: true }),
  ]);

  const allProducts = productsRes.data ?? [];
  const oneRupeeProducts = allProducts.filter((p) => p.price <= 1);
  const lowStockProducts = allProducts.filter((p) => p.stock_quantity <= 2);
  const recentOrders = ordersRes.data ?? [];
  const allCoupons = couponsRes.data ?? [];
  const recentInquiries = inquiriesRes.data ?? [];

  const paidRevenue = recentOrders
    .filter((o) => o.payment_status === "paid")
    .reduce((sum, o) => sum + (o.total_amount || 0), 0);

  const stats = [
    {
      label: "Total Products",
      value: allProducts.length,
      sub: `${allProducts.filter((p) => p.is_active).length} active`,
      icon: Gem,
      href: `${prefix}/products`,
    },
    {
      label: "Categories",
      value: categoriesRes.count ?? 0,
      sub: "Managed collections",
      icon: FolderTree,
      href: `${prefix}/categories`,
    },
    {
      label: "Recent Revenue",
      value: `₹${paidRevenue.toLocaleString("en-IN")}`,
      sub: `${recentOrders.filter((o) => o.payment_status === "paid").length} paid orders`,
      icon: IndianRupee,
      href: `${prefix}/orders`,
    },
    {
      label: "Active Coupons",
      value: allCoupons.filter((c) => c.is_active).length,
      sub: `${allCoupons.length} total`,
      icon: TicketPercent,
      href: `${prefix}/coupons`,
    },
    {
      label: "Recent Inquiries",
      value: recentInquiries.length,
      sub: `${recentInquiries.filter((i) => i.status === "new").length} unread`,
      icon: Mail,
      href: `${prefix}/inquiries`,
    },
    {
      label: "Subscribers",
      value: subscribersRes.count ?? 0,
      sub: "Newsletter audience",
      icon: Users,
      href: `${prefix}/inquiries`,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-gray-900">Dashboard Overview</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage products, prices, banners, coupons, orders, and store settings for ethenicglitz.com.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`${prefix}/categories`}
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-800 text-xs font-semibold uppercase tracking-wider hover:bg-gray-50 transition-colors"
          >
            Manage Categories
          </Link>
          <Link
            href={`${prefix}/products?new=1`}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#0f2d1f] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#194531] transition-colors"
          >
            + Add Product
          </Link>
        </div>
      </div>

      {oneRupeeProducts.length > 0 ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                {oneRupeeProducts.length} products are priced at ₹1 (test price)!
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                Update their real prices directly by clicking the price on the Products page.
              </p>
            </div>
          </div>
          <Link
            href={`${prefix}/products`}
            className="text-xs font-semibold uppercase tracking-wider text-amber-900 underline shrink-0"
          >
            Fix Prices →
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="bg-white border border-gray-200 rounded-xl p-5 hover:border-[#c5a059] hover:shadow-md transition-all flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {stat.label}
                </p>
                <p className="text-3xl font-serif text-gray-900 mt-2">{stat.value}</p>
                <p className="text-xs text-gray-400 mt-1">{stat.sub}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-[#0f2d1f]/10 text-[#0f2d1f] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#0f2d1f]" />
              <h2 className="text-sm font-semibold text-gray-900">Recent Orders</h2>
            </div>
            <Link href={`${prefix}/orders`} className="text-xs text-[#0f2d1f] font-medium hover:underline">
              View all
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="p-6 text-sm text-gray-400 text-center">No orders yet.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentOrders.map((order) => (
                <div key={order.id} className="px-5 py-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-gray-900">{order.order_number}</p>
                    <p className="text-xs text-gray-500">{order.customer_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">
                      ₹{(order.total_amount || 0).toLocaleString("en-IN")}
                    </p>
                    <p className="text-[11px] uppercase tracking-wider text-gray-400">
                      {order.payment_status} • {order.order_status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#0f2d1f]" />
              <h2 className="text-sm font-semibold text-gray-900">Recent Inquiries</h2>
            </div>
            <Link href={`${prefix}/inquiries`} className="text-xs text-[#0f2d1f] font-medium hover:underline">
              View all
            </Link>
          </div>
          {recentInquiries.length === 0 ? (
            <p className="p-6 text-sm text-gray-400 text-center">No inquiries yet.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentInquiries.map((inq) => (
                <div key={inq.id} className="px-5 py-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-gray-900">{inq.name}</p>
                    <p className="text-xs text-gray-500">{inq.purpose}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-gray-100 text-gray-600">
                    {inq.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {lowStockProducts.length > 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">Low Stock Alert (≤ 2 left)</h2>
          <div className="flex flex-wrap gap-2">
            {lowStockProducts.map((p) => (
              <span
                key={p.id}
                className="px-3 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs"
              >
                {p.name} ({p.stock_quantity})
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
