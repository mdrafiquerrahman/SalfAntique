"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Search, Loader2, Eye, X, Check } from "lucide-react";
import type { OrderRecord } from "@/lib/types";

const ORDER_STATUSES: OrderRecord["order_status"][] = [
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
];

const PAYMENT_COLORS: Record<OrderRecord["payment_status"], string> = {
  paid: "bg-green-100 text-green-800",
  pending: "bg-amber-100 text-amber-800",
  failed: "bg-red-100 text-red-800",
  refunded: "bg-gray-200 text-gray-700",
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<OrderRecord | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (!active) return;
      if (data) setOrders(data as OrderRecord[]);
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const updateOrderStatus = async (orderId: string, order_status: OrderRecord["order_status"]) => {
    const supabase = createClient();
    const { error } = await supabase.from("orders").update({ order_status }).eq("id", orderId);
    if (!error) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, order_status } : o)));
      if (selected?.id === orderId) setSelected({ ...selected, order_status });
      showToast("Order status updated!");
    }
  };

  const saveNotes = async () => {
    if (!selected) return;
    const supabase = createClient();
    const { error } = await supabase
      .from("orders")
      .update({ notes: notesDraft })
      .eq("id", selected.id);
    if (!error) {
      setOrders((prev) => prev.map((o) => (o.id === selected.id ? { ...o, notes: notesDraft } : o)));
      setSelected({ ...selected, notes: notesDraft });
      showToast("Notes saved!");
    }
  };

  const filtered = orders.filter((o) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.order_number.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.customer_email.toLowerCase().includes(q) ||
      o.customer_phone.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "all" || o.order_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {toast ? (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0f2d1f] text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-2 text-sm">
          <Check className="w-4 h-4 text-[#c5a059]" /> {toast}
        </div>
      ) : null}

      <div>
        <h1 className="font-serif text-3xl text-gray-900">Orders</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Track Razorpay orders, customer contact details, shipping status, and notes.
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, name, email, or phone..."
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="all">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s} className="capitalize">
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#0f2d1f]" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-400">No orders found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="text-left px-4 py-3">Order</th>
                  <th className="text-left px-4 py-3">Customer</th>
                  <th className="text-left px-4 py-3">Total</th>
                  <th className="text-left px-4 py-3">Payment</th>
                  <th className="text-left px-4 py-3">Fulfillment</th>
                  <th className="text-right px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-mono font-semibold text-gray-900">{o.order_number}</p>
                      <p className="text-[11px] text-gray-400">
                        {new Date(o.created_at).toLocaleString("en-IN")}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{o.customer_name}</p>
                      <p className="text-[11px] text-gray-500">{o.customer_phone || o.customer_email}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-semibold text-gray-900">
                        ₹{o.total_amount.toLocaleString("en-IN")}
                      </p>
                      {o.coupon_code ? (
                        <p className="text-[10px] text-green-700">
                          {o.coupon_code} (-₹{o.discount_amount})
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                          PAYMENT_COLORS[o.payment_status]
                        }`}
                      >
                        {o.payment_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <select
                        value={o.order_status}
                        onChange={(e) =>
                          updateOrderStatus(o.id, e.target.value as OrderRecord["order_status"])
                        }
                        className="border border-gray-200 rounded-lg px-2 py-1 text-xs bg-white capitalize"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(o);
                          setNotesDraft(o.notes || "");
                        }}
                        className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl my-8 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl">{selected.order_number}</h2>
                <p className="text-xs text-gray-400">
                  {new Date(selected.created_at).toLocaleString("en-IN")}
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)}>
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <div className="p-6 space-y-5 text-sm">
              <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-gray-400">Customer</p>
                  <p className="font-semibold">{selected.customer_name}</p>
                  <p className="text-xs text-gray-600">{selected.customer_email}</p>
                  <p className="text-xs text-gray-600">{selected.customer_phone}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-gray-400">Shipping</p>
                  <p className="text-xs text-gray-700">
                    {selected.shipping_address || "Not provided"}
                  </p>
                  {selected.shipping_pincode ? (
                    <p className="text-xs font-medium mt-1">PIN: {selected.shipping_pincode}</p>
                  ) : null}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">Items</p>
                <div className="border border-gray-200 rounded-xl divide-y divide-gray-100">
                  {(Array.isArray(selected.items) ? selected.items : []).map((item, idx) => (
                    <div key={`${item.slug}-${idx}`} className="px-4 py-2.5 flex justify-between">
                      <div>
                        <p className="font-medium text-gray-900">{item.name}</p>
                        <p className="text-xs text-gray-400">Qty: {item.quantity}</p>
                      </div>
                      <p className="font-medium">
                        ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 text-right space-y-1">
                  <p className="text-xs text-gray-500">
                    Subtotal: ₹{selected.subtotal.toLocaleString("en-IN")}
                  </p>
                  {selected.discount_amount > 0 ? (
                    <p className="text-xs text-green-700">
                      Discount ({selected.coupon_code}): -₹{selected.discount_amount.toLocaleString("en-IN")}
                    </p>
                  ) : null}
                  <p className="text-lg font-serif font-bold text-[#0f2d1f]">
                    Total: ₹{selected.total_amount.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              <div className="text-xs text-gray-400 space-y-0.5 bg-gray-50 p-3 rounded-lg">
                <p>Razorpay Order ID: {selected.razorpay_order_id || "—"}</p>
                <p>Razorpay Payment ID: {selected.razorpay_payment_id || "—"}</p>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Admin Notes (tracking ID, courier, remarks)
                </label>
                <textarea
                  rows={2}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={saveNotes}
                    className="px-4 py-2 rounded-lg bg-[#0f2d1f] text-white text-xs font-semibold uppercase tracking-wider"
                  >
                    Save Notes
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
