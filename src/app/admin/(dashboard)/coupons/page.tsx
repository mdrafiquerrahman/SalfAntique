"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Plus, Pencil, Trash2, X, Loader2, Check } from "lucide-react";
import type { CouponRecord } from "@/lib/types";

type CouponForm = {
  code: string;
  description: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_discount: number | "";
  usage_limit: number | "";
  expires_at: string;
  is_active: boolean;
};

const EMPTY: CouponForm = {
  code: "",
  description: "",
  discount_type: "percent",
  discount_value: 10,
  min_order_amount: 0,
  max_discount: "",
  usage_limit: "",
  expires_at: "",
  is_active: true,
};

export default function AdminCouponsPage() {
  const [rows, setRows] = useState<CouponRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CouponForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const fetchRows = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("coupons")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setRows(data as CouponRecord[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const code = form.code.trim().toUpperCase().replace(/\s+/g, "");
      if (!code) throw new Error("Coupon code is required.");
      const payload = {
        code,
        description: form.description.trim(),
        discount_type: form.discount_type,
        discount_value: Math.max(1, Math.round(Number(form.discount_value) || 0)),
        min_order_amount: Math.max(0, Math.round(Number(form.min_order_amount) || 0)),
        max_discount: form.max_discount === "" ? null : Math.max(0, Math.round(Number(form.max_discount))),
        usage_limit: form.usage_limit === "" ? null : Math.max(1, Math.round(Number(form.usage_limit))),
        expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
        is_active: form.is_active,
      };
      const supabase = createClient();
      if (editingId) {
        const { error: err } = await supabase.from("coupons").update(payload).eq("id", editingId);
        if (err) throw err;
        showToast("Coupon updated!");
      } else {
        const { error: err } = await supabase.from("coupons").insert(payload);
        if (err) throw err;
        showToast("Coupon created!");
      }
      setModalOpen(false);
      fetchRows();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save coupon.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (r: CouponRecord) => {
    if (!confirm(`Delete coupon "${r.code}"?`)) return;
    const supabase = createClient();
    const { error: err } = await supabase.from("coupons").delete().eq("id", r.id);
    if (err) alert(err.message);
    else {
      showToast("Coupon deleted.");
      fetchRows();
    }
  };

  const toggleActive = async (r: CouponRecord) => {
    const supabase = createClient();
    await supabase.from("coupons").update({ is_active: !r.is_active }).eq("id", r.id);
    setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, is_active: !x.is_active } : x)));
  };

  return (
    <div className="space-y-6">
      {toast ? (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0f2d1f] text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-2 text-sm">
          <Check className="w-4 h-4 text-[#c5a059]" /> {toast}
        </div>
      ) : null}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-gray-900">Coupons &amp; Discounts</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Customers can apply active coupons directly at checkout (validated server-side).
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setForm(EMPTY);
            setError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0f2d1f] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#194531]"
        >
          <Plus className="w-4 h-4" /> Create Coupon
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#0f2d1f]" />
          </div>
        ) : rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-400">No coupons yet. Create your first promo code!</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="text-left px-4 py-3">Code</th>
                  <th className="text-left px-4 py-3">Discount</th>
                  <th className="text-left px-4 py-3">Min Order</th>
                  <th className="text-left px-4 py-3">Usage</th>
                  <th className="text-left px-4 py-3">Expires</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-right px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3">
                      <span className="font-mono font-bold text-[#0f2d1f] bg-[#0f2d1f]/5 px-2.5 py-1 rounded">
                        {r.code}
                      </span>
                      {r.description ? (
                        <p className="text-[11px] text-gray-400 mt-1">{r.description}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {r.discount_type === "percent"
                        ? `${r.discount_value}%${r.max_discount ? ` (max ₹${r.max_discount})` : ""}`
                        : `₹${r.discount_value}`}
                    </td>
                    <td className="px-4 py-3">₹{r.min_order_amount.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3">
                      {r.used_count} / {r.usage_limit ?? "∞"}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {r.expires_at ? new Date(r.expires_at).toLocaleDateString("en-IN") : "Never"}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleActive(r)}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                          r.is_active ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {r.is_active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(r.id);
                          setForm({
                            code: r.code,
                            description: r.description,
                            discount_type: r.discount_type,
                            discount_value: r.discount_value,
                            min_order_amount: r.min_order_amount,
                            max_discount: r.max_discount ?? "",
                            usage_limit: r.usage_limit ?? "",
                            expires_at: r.expires_at ? r.expires_at.slice(0, 10) : "",
                            is_active: r.is_active,
                          });
                          setError(null);
                          setModalOpen(true);
                        }}
                        className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(r)}
                        className="p-2 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-serif text-2xl">{editingId ? "Edit Coupon" : "New Coupon"}</h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {error ? <p className="text-xs text-red-600 bg-red-50 p-3 rounded-lg">{error}</p> : null}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Code *</label>
                  <input
                    required
                    type="text"
                    placeholder="WELCOME10"
                    value={form.code}
                    onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Type</label>
                  <select
                    value={form.discount_type}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, discount_type: e.target.value as "percent" | "fixed" }))
                    }
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Description</label>
                <input
                  type="text"
                  placeholder="10% off on your first order"
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                    {form.discount_type === "percent" ? "Percent %" : "Amount ₹"} *
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={form.discount_value}
                    onChange={(e) => setForm((prev) => ({ ...prev, discount_value: Number(e.target.value) }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Min Order ₹</label>
                  <input
                    type="number"
                    min={0}
                    value={form.min_order_amount}
                    onChange={(e) => setForm((prev) => ({ ...prev, min_order_amount: Number(e.target.value) }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Max Discount</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="Optional"
                    value={form.max_discount}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        max_discount: e.target.value === "" ? "" : Number(e.target.value),
                      }))
                    }
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Usage Limit</label>
                  <input
                    type="number"
                    min={1}
                    placeholder="Unlimited"
                    value={form.usage_limit}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        usage_limit: e.target.value === "" ? "" : Number(e.target.value),
                      }))
                    }
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={form.expires_at}
                    onChange={(e) => setForm((prev) => ({ ...prev, expires_at: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                />
                Active
              </label>
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs uppercase border rounded-lg">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs uppercase font-semibold bg-[#0f2d1f] text-white rounded-lg"
                >
                  {saving ? "Saving..." : "Save Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
