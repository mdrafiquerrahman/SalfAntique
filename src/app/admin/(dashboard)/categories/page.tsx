"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import ImageUploader from "@/components/admin/ImageUploader";
import { Plus, Pencil, Trash2, X, Loader2, Check } from "lucide-react";

interface AdminCategoryRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  count_label: string;
  show_in_quick_bar: boolean;
  show_in_shop_by: boolean;
  show_in_nav: boolean;
  sort_order: number;
  is_active: boolean;
}

const EMPTY: Omit<AdminCategoryRow, "id"> = {
  slug: "",
  name: "",
  description: "",
  image: "",
  count_label: "",
  show_in_quick_bar: false,
  show_in_shop_by: false,
  show_in_nav: true,
  sort_order: 0,
  is_active: true,
};

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function AdminCategoriesPage() {
  const [rows, setRows] = useState<AdminCategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<AdminCategoryRow, "id">>(EMPTY);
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
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });
    if (data) setRows(data as AdminCategoryRow[]);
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
      const supabase = createClient();
      const payload = { ...form, name: form.name.trim(), slug: slugify(form.slug || form.name) };
      if (editingId) {
        const { error: err } = await supabase.from("categories").update(payload).eq("id", editingId);
        if (err) throw err;
        showToast("Category updated!");
      } else {
        const { error: err } = await supabase.from("categories").insert(payload);
        if (err) throw err;
        showToast("Category created!");
      }
      setModalOpen(false);
      fetchRows();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save category.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (r: AdminCategoryRow) => {
    if (!confirm(`Delete category "${r.name}"?`)) return;
    const supabase = createClient();
    const { error: err } = await supabase.from("categories").delete().eq("id", r.id);
    if (err) alert(err.message);
    else {
      showToast("Category deleted.");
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
          <h1 className="font-serif text-3xl text-gray-900">Categories</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Control which categories appear in Quick Bar, Shop by Category, and Navigation.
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
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full py-12 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#0f2d1f]" />
          </div>
        ) : (
          rows.map((r) => (
            <div key={r.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col">
              <div className="h-36 bg-gray-100 relative">
                {r.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.image} alt={r.name} className="w-full h-full object-cover" />
                ) : null}
                <span
                  className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                    r.is_active ? "bg-green-600 text-white" : "bg-gray-700 text-white"
                  }`}
                >
                  {r.is_active ? "Active" : "Hidden"}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-serif text-lg text-gray-900">{r.name}</h3>
                  <p className="text-xs text-gray-400">/{r.slug} • Order {r.sort_order}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {r.show_in_quick_bar ? (
                      <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded">Quick Bar</span>
                    ) : null}
                    {r.show_in_shop_by ? (
                      <span className="text-[10px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded">Shop By</span>
                    ) : null}
                    {r.show_in_nav ? (
                      <span className="text-[10px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded">Nav</span>
                    ) : null}
                  </div>
                </div>
                <div className="flex justify-end gap-1 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(r.id);
                      setForm({
                        slug: r.slug,
                        name: r.name,
                        description: r.description,
                        image: r.image,
                        count_label: r.count_label,
                        show_in_quick_bar: r.show_in_quick_bar,
                        show_in_shop_by: r.show_in_shop_by,
                        show_in_nav: r.show_in_nav,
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
          ))
        )}
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl my-8 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-serif text-2xl">{editingId ? "Edit Category" : "New Category"}</h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {error ? <p className="text-xs text-red-600 bg-red-50 p-3 rounded-lg">{error}</p> : null}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Name *</label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        name: e.target.value,
                        slug: editingId ? prev.slug : slugify(e.target.value),
                      }))
                    }
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Slug *</label>
                  <input
                    required
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Subtitle / Count Label</label>
                  <input
                    type="text"
                    placeholder="e.g. 50+ Pieces"
                    value={form.count_label}
                    onChange={(e) => setForm((prev) => ({ ...prev, count_label: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  />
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
              <ImageUploader
                label="Category Image"
                value={form.image}
                onChange={(url) => setForm((prev) => ({ ...prev, image: url }))}
                folder="categories"
              />
              <div className="flex flex-wrap gap-4 pt-2 text-sm">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.show_in_quick_bar}
                    onChange={(e) => setForm((prev) => ({ ...prev, show_in_quick_bar: e.target.checked }))}
                  />
                  Quick Bar
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.show_in_shop_by}
                    onChange={(e) => setForm((prev) => ({ ...prev, show_in_shop_by: e.target.checked }))}
                  />
                  Shop by Category
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.show_in_nav}
                    onChange={(e) => setForm((prev) => ({ ...prev, show_in_nav: e.target.checked }))}
                  />
                  Nav Menu
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                  />
                  Active
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs uppercase border rounded-lg">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs uppercase font-semibold bg-[#0f2d1f] text-white rounded-lg"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
