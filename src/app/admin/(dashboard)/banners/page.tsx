"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import ImageUploader from "@/components/admin/ImageUploader";
import { Plus, Pencil, Trash2, X, Loader2, Check } from "lucide-react";

interface AdminBannerRow {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  mobile_image: string | null;
  cta_text: string;
  cta_href: string;
  placement: "hero" | "announcement" | "promo";
  sort_order: number;
  is_active: boolean;
}

const EMPTY: Omit<AdminBannerRow, "id"> = {
  title: "",
  subtitle: "",
  image: "",
  mobile_image: "",
  cta_text: "SHOP OUR COLLECTIONS",
  cta_href: "/collections",
  placement: "hero",
  sort_order: 1,
  is_active: true,
};

export default function AdminBannersPage() {
  const [rows, setRows] = useState<AdminBannerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<AdminBannerRow, "id">>(EMPTY);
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
      .from("banners")
      .select("*")
      .order("placement", { ascending: true })
      .order("sort_order", { ascending: true });
    if (data) setRows(data as AdminBannerRow[]);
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
      if (!form.image.trim()) throw new Error("Banner image is required.");
      const supabase = createClient();
      const payload = {
        ...form,
        mobile_image: form.mobile_image?.trim() || null,
      };
      if (editingId) {
        const { error: err } = await supabase.from("banners").update(payload).eq("id", editingId);
        if (err) throw err;
        showToast("Banner updated!");
      } else {
        const { error: err } = await supabase.from("banners").insert(payload);
        if (err) throw err;
        showToast("Banner created!");
      }
      setModalOpen(false);
      fetchRows();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save banner.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (r: AdminBannerRow) => {
    if (!confirm(`Delete banner "${r.title}"?`)) return;
    const supabase = createClient();
    const { error: err } = await supabase.from("banners").delete().eq("id", r.id);
    if (err) alert(err.message);
    else {
      showToast("Banner deleted.");
      fetchRows();
    }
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
          <h1 className="font-serif text-3xl text-gray-900">Banners &amp; Hero Slider</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Update home page hero slides and promotional banners anytime.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setForm({ ...EMPTY, sort_order: rows.length + 1 });
            setError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0f2d1f] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#194531]"
        >
          <Plus className="w-4 h-4" /> Add Banner
        </button>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#0f2d1f]" />
        </div>
      ) : (
        <div className="space-y-4">
          {rows.map((r) => (
            <div
              key={r.id}
              className="bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col sm:flex-row"
            >
              <div className="sm:w-56 h-40 sm:h-auto bg-gray-100 shrink-0 relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.image} alt={r.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-[#0f2d1f]/10 text-[#0f2d1f]">
                      {r.placement}
                    </span>
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded ${
                        r.is_active ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {r.is_active ? "Active" : "Hidden"}
                    </span>
                    <span className="text-[11px] text-gray-400">Order: {r.sort_order}</span>
                  </div>
                  <h3 className="font-serif text-xl text-gray-900">{r.title}</h3>
                  <p className="text-sm text-gray-500 mt-1">{r.subtitle}</p>
                  <p className="text-xs text-gray-400 mt-2">
                    CTA: <strong>{r.cta_text}</strong> → <code>{r.cta_href}</code>
                  </p>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(r.id);
                      setForm({
                        title: r.title,
                        subtitle: r.subtitle,
                        image: r.image,
                        mobile_image: r.mobile_image || "",
                        cta_text: r.cta_text,
                        cta_href: r.cta_href,
                        placement: r.placement,
                        sort_order: r.sort_order,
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
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl my-8 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-serif text-2xl">{editingId ? "Edit Banner" : "New Banner"}</h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {error ? <p className="text-xs text-red-600 bg-red-50 p-3 rounded-lg">{error}</p> : null}
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Title *</label>
                <input
                  required
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Subtitle</label>
                <input
                  type="text"
                  value={form.subtitle}
                  onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <ImageUploader
                label="Banner Image *"
                value={form.image}
                onChange={(url) => setForm((prev) => ({ ...prev, image: url }))}
                folder="banners"
              />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Button Text</label>
                  <input
                    type="text"
                    value={form.cta_text}
                    onChange={(e) => setForm((prev) => ({ ...prev, cta_text: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Button Link</label>
                  <input
                    type="text"
                    value={form.cta_href}
                    onChange={(e) => setForm((prev) => ({ ...prev, cta_href: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Placement</label>
                  <select
                    value={form.placement}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        placement: e.target.value as AdminBannerRow["placement"],
                      }))
                    }
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    <option value="hero">Hero Slider</option>
                    <option value="promo">Promo Banner</option>
                    <option value="announcement">Announcement</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={form.sort_order}
                    onChange={(e) => setForm((prev) => ({ ...prev, sort_order: Number(e.target.value) }))}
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
                  {saving ? "Saving..." : "Save Banner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
