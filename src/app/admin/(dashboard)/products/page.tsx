"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ImageUploader from "@/components/admin/ImageUploader";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
  Loader2,
  Check,
  Copy,
  ExternalLink,
  Minus,
} from "lucide-react";
import type { EraTimeline, Gemstone, ProductSpecs } from "@/lib/types";

interface AdminProductRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  era: string;
  price: number;
  compare_at_price: number | null;
  story: string;
  curator_note: string | null;
  gemstones: Gemstone[];
  image: string | null;
  secondary_images: string[];
  hallmark_image: string | null;
  timeline: EraTimeline[];
  is_ready_to_ship: boolean;
  is_featured: boolean;
  stock_quantity: number;
  specs: ProductSpecs;
  is_active: boolean;
  sort_order: number;
}

interface CategoryOption {
  slug: string;
  name: string;
}

const ERAS = ["Victorian", "Art Deco", "Edwardian", "Georgian", "Retro"];

const EMPTY_FORM: Omit<AdminProductRow, "id"> = {
  slug: "",
  name: "",
  category: "necklace",
  era: "Victorian",
  price: 1999,
  compare_at_price: null,
  story: "",
  curator_note: "",
  gemstones: [],
  image: "",
  secondary_images: [],
  hallmark_image: "",
  timeline: [],
  is_ready_to_ship: true,
  is_featured: false,
  stock_quantity: 10,
  specs: { metal: "", weight: "", condition: "New Antique Style", origin: "India" },
  is_active: true,
  sort_order: 0,
};

function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function AdminProductsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "all";
  const shouldOpenNew = searchParams.get("new") === "1";

  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState(initialCategory);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Omit<AdminProductRow, "id">>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newGalleryUrl, setNewGalleryUrl] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [inlinePriceId, setInlinePriceId] = useState<string | null>(null);
  const [inlinePriceVal, setInlinePriceVal] = useState<string>("");
  const [handledAutoNew, setHandledAutoNew] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const reloadData = async () => {
    const supabase = createClient();
    const [prodRes, catRes] = await Promise.all([
      supabase
        .from("products")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
      supabase.from("categories").select("slug, name").order("sort_order", { ascending: true }),
    ]);
    if (prodRes.data) setProducts(prodRes.data as AdminProductRow[]);
    if (catRes.data) setCategories(catRes.data as CategoryOption[]);
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      const supabase = createClient();
      const [prodRes, catRes] = await Promise.all([
        supabase
          .from("products")
          .select("*")
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false }),
        supabase.from("categories").select("slug, name").order("sort_order", { ascending: true }),
      ]);
      if (!active) return;
      const loadedProducts = (prodRes.data as AdminProductRow[]) || [];
      const loadedCategories = (catRes.data as CategoryOption[]) || [];
      setProducts(loadedProducts);
      setCategories(loadedCategories);
      setLoading(false);

      if (shouldOpenNew && !handledAutoNew) {
        setHandledAutoNew(true);
        const preselectedCategory =
          initialCategory !== "all"
            ? initialCategory
            : loadedCategories[0]?.slug || "necklace";
        setEditingId(null);
        setForm({
          ...EMPTY_FORM,
          category: preselectedCategory,
          sort_order: loadedProducts.length,
        });
        setError(null);
        setModalOpen(true);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [initialCategory, shouldOpenNew, handledAutoNew]);

  const openCreate = (presetCategory?: string) => {
    setEditingId(null);
    const chosenCat =
      presetCategory && presetCategory !== "all"
        ? presetCategory
        : catFilter !== "all"
          ? catFilter
          : categories[0]?.slug || "necklace";
    setForm({
      ...EMPTY_FORM,
      category: chosenCat,
      sort_order: products.length,
    });
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (p: AdminProductRow) => {
    setEditingId(p.id);
    setForm({
      slug: p.slug,
      name: p.name,
      category: p.category,
      era: p.era,
      price: p.price,
      compare_at_price: p.compare_at_price,
      story: p.story || "",
      curator_note: p.curator_note || "",
      gemstones: Array.isArray(p.gemstones) ? p.gemstones : [],
      image: p.image || "",
      secondary_images: Array.isArray(p.secondary_images) ? p.secondary_images : [],
      hallmark_image: p.hallmark_image || "",
      timeline: Array.isArray(p.timeline) ? p.timeline : [],
      is_ready_to_ship: p.is_ready_to_ship,
      is_featured: p.is_featured,
      stock_quantity: p.stock_quantity,
      specs: p.specs || { metal: "", weight: "", condition: "", origin: "" },
      is_active: p.is_active,
      sort_order: p.sort_order,
    });
    setError(null);
    setModalOpen(true);
  };

  const openDuplicate = (p: AdminProductRow) => {
    const suffix = Math.random().toString(36).slice(2, 5);
    setEditingId(null);
    setForm({
      slug: `${p.slug}-copy-${suffix}`,
      name: `${p.name} (Copy)`,
      category: p.category,
      era: p.era,
      price: p.price,
      compare_at_price: p.compare_at_price,
      story: p.story || "",
      curator_note: p.curator_note || "",
      gemstones: Array.isArray(p.gemstones) ? p.gemstones : [],
      image: p.image || "",
      secondary_images: Array.isArray(p.secondary_images) ? p.secondary_images : [],
      hallmark_image: p.hallmark_image || "",
      timeline: Array.isArray(p.timeline) ? p.timeline : [],
      is_ready_to_ship: p.is_ready_to_ship,
      is_featured: false,
      stock_quantity: p.stock_quantity,
      specs: p.specs || { metal: "", weight: "", condition: "", origin: "" },
      is_active: true,
      sort_order: products.length,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const supabase = createClient();
      const payload = {
        ...form,
        slug: slugify(form.slug || form.name),
        name: form.name.trim(),
        price: Math.max(0, Math.round(Number(form.price) || 0)),
        compare_at_price:
          form.compare_at_price && Number(form.compare_at_price) > 0
            ? Math.round(Number(form.compare_at_price))
            : null,
        stock_quantity: Math.max(0, Math.round(Number(form.stock_quantity) || 0)),
        sort_order: Math.round(Number(form.sort_order) || 0),
        image: form.image?.trim() || null,
        curator_note: form.curator_note?.trim() || null,
        hallmark_image: form.hallmark_image?.trim() || null,
        currency: "INR",
      };

      if (!payload.name || !payload.slug) {
        throw new Error("Product name and slug are required.");
      }

      if (editingId) {
        const { error: err } = await supabase.from("products").update(payload).eq("id", editingId);
        if (err) throw err;
        showToast("Product updated!");
      } else {
        const { error: err } = await supabase.from("products").insert(payload);
        if (err) throw err;
        showToast("Product created!");
      }

      setModalOpen(false);
      await reloadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save product.");
    } finally {
      setSaving(false);
    }
  };

  const saveInlinePrice = async (p: AdminProductRow) => {
    const newPrice = Math.max(0, Math.round(Number(inlinePriceVal) || 0));
    setInlinePriceId(null);
    if (newPrice === p.price) return;
    const supabase = createClient();
    const { error: err } = await supabase.from("products").update({ price: newPrice }).eq("id", p.id);
    if (!err) {
      setProducts((prev) =>
        prev.map((item) => (item.id === p.id ? { ...item, price: newPrice } : item))
      );
      showToast(`Price updated to ₹${newPrice.toLocaleString("en-IN")}`);
    }
  };

  const adjustStock = async (p: AdminProductRow, delta: number) => {
    const next = Math.max(0, p.stock_quantity + delta);
    if (next === p.stock_quantity) return;
    const supabase = createClient();
    const { error: err } = await supabase
      .from("products")
      .update({ stock_quantity: next })
      .eq("id", p.id);
    if (!err) {
      setProducts((prev) =>
        prev.map((item) => (item.id === p.id ? { ...item, stock_quantity: next } : item))
      );
    }
  };

  const handleDelete = async (p: AdminProductRow) => {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    const supabase = createClient();
    const { error: err } = await supabase.from("products").delete().eq("id", p.id);
    if (err) {
      alert(err.message);
    } else {
      showToast("Product deleted.");
      await reloadData();
    }
  };

  const toggleFlag = async (
    p: AdminProductRow,
    field: "is_active" | "is_ready_to_ship" | "is_featured"
  ) => {
    const supabase = createClient();
    const { error: err } = await supabase
      .from("products")
      .update({ [field]: !p[field] })
      .eq("id", p.id);
    if (!err) {
      setProducts((prev) =>
        prev.map((item) => (item.id === p.id ? { ...item, [field]: !p[field] } : item))
      );
    }
  };

  const activeCategoryName =
    catFilter === "all"
      ? null
      : categories.find((c) => c.slug === catFilter)?.name || catFilter;

  const filtered = products.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.slug.toLowerCase().includes(search.toLowerCase());
    const matchesCat = catFilter === "all" || p.category === catFilter;
    return matchesSearch && matchesCat;
  });

  const clearCategoryFilter = () => {
    setCatFilter("all");
    const isSubdomain =
      typeof window !== "undefined" &&
      window.location.hostname.toLowerCase().startsWith("admin.");
    router.replace(isSubdomain ? "/products" : "/admin/products");
  };

  return (
    <div className="space-y-6">
      {toast ? (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0f2d1f] text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-2 text-sm">
          <Check className="w-4 h-4 text-[#c5a059]" />
          {toast}
        </div>
      ) : null}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-gray-900">
            {activeCategoryName ? `${activeCategoryName} Products` : "Products"}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {filtered.length} shown of {products.length} total. Click any price to quick-edit!
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreate(catFilter)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0f2d1f] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#194531] transition-colors"
        >
          <Plus className="w-4 h-4" />
          {activeCategoryName ? `Add to ${activeCategoryName}` : "Add Product"}
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name or slug..."
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#0f2d1f]"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0f2d1f]"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        {catFilter !== "all" ? (
          <button
            type="button"
            onClick={clearCategoryFilter}
            className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200"
          >
            <X className="w-3.5 h-3.5" /> Show All
          </button>
        ) : null}
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#0f2d1f]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-4">
            <p className="text-sm text-gray-500">
              {activeCategoryName
                ? `No products in "${activeCategoryName}" yet.`
                : "No products match your search."}
            </p>
            <button
              type="button"
              onClick={() => openCreate(catFilter)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0f2d1f] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#194531]"
            >
              <Plus className="w-4 h-4" />
              {activeCategoryName ? `Add First Product in ${activeCategoryName}` : "Add Product"}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="text-left px-4 py-3">Product</th>
                  <th className="text-left px-4 py-3">Category / Era</th>
                  <th className="text-left px-4 py-3">Price (Click to edit)</th>
                  <th className="text-left px-4 py-3">Stock</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-right px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <div className="w-12 h-12 rounded-lg bg-gray-100 overflow-hidden shrink-0 border border-gray-200">
                          {p.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 truncate max-w-[240px]">{p.name}</p>
                          <p className="text-[11px] text-gray-400 truncate max-w-[240px]">{p.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-gray-800 capitalize">{p.category}</span>
                      <p className="text-[11px] text-gray-400">{p.era}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {inlinePriceId === p.id ? (
                        <div className="inline-flex items-center gap-1">
                          <span className="text-gray-500">₹</span>
                          <input
                            type="number"
                            min={0}
                            autoFocus
                            value={inlinePriceVal}
                            onChange={(e) => setInlinePriceVal(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") void saveInlinePrice(p);
                              if (e.key === "Escape") setInlinePriceId(null);
                            }}
                            className="w-20 border border-[#0f2d1f] rounded px-2 py-1 text-xs focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => void saveInlinePrice(p)}
                            className="p-1 bg-[#0f2d1f] text-white rounded"
                            title="Save price"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setInlinePriceId(p.id);
                            setInlinePriceVal(String(p.price));
                          }}
                          title="Click to quick-edit price"
                          className="text-left hover:bg-amber-50 px-1.5 py-0.5 rounded -ml-1.5 transition-colors"
                        >
                          <span
                            className={`font-semibold ${p.price <= 1 ? "text-amber-600" : "text-gray-900"}`}
                          >
                            ₹{p.price.toLocaleString("en-IN")}
                          </span>
                          {p.price <= 1 ? (
                            <span className="ml-1.5 text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-semibold">
                              TEST
                            </span>
                          ) : null}
                          {p.compare_at_price ? (
                            <p className="text-[11px] text-gray-400 line-through">
                              ₹{p.compare_at_price.toLocaleString("en-IN")}
                            </p>
                          ) : null}
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 border border-gray-200 rounded-lg bg-white px-1 py-0.5">
                        <button
                          type="button"
                          onClick={() => void adjustStock(p, -1)}
                          className="p-1 text-gray-500 hover:text-gray-900"
                          title="Decrease stock"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span
                          className={`min-w-[24px] text-center text-xs font-semibold ${
                            p.stock_quantity <= 2 ? "text-red-600" : "text-gray-800"
                          }`}
                        >
                          {p.stock_quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => void adjustStock(p, 1)}
                          className="p-1 text-gray-500 hover:text-gray-900"
                          title="Increase stock"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => void toggleFlag(p, "is_active")}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                            p.is_active
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-200 text-gray-600"
                          }`}
                        >
                          {p.is_active ? "Active" : "Hidden"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleFlag(p, "is_ready_to_ship")}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                            p.is_ready_to_ship
                              ? "bg-blue-100 text-blue-800"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {p.is_ready_to_ship ? "Ready" : "Order"}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-0.5">
                        <a
                          href={`https://ethenicglitz.com/products/${p.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 text-gray-500 hover:bg-gray-100 hover:text-[#0f2d1f] rounded-lg"
                          title="View live product"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => openDuplicate(p)}
                          className="p-2 text-gray-600 hover:bg-gray-100 hover:text-[#0f2d1f] rounded-lg"
                          title="Duplicate product"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-2 text-gray-600 hover:bg-gray-100 hover:text-[#0f2d1f] rounded-lg"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(p)}
                          className="p-2 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-lg"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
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

      {/* Add / Edit Modal */}
      {modalOpen ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl my-8 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="font-serif text-2xl text-gray-900">
                {editingId ? "Edit Product" : "Add New Product"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-6">
              {error ? (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-lg">
                  {error}
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    Product Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        name,
                        slug: editingId ? prev.slug : slugify(name),
                      }));
                    }}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0f2d1f]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    URL Slug *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0f2d1f]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    Price (₹) *
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm((prev) => ({ ...prev, price: Number(e.target.value) }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0f2d1f]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    MRP (Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.compare_at_price ?? ""}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        compare_at_price: e.target.value ? Number(e.target.value) : null,
                      }))
                    }
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0f2d1f]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    Stock Qty
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.stock_quantity}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, stock_quantity: Number(e.target.value) }))
                    }
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0f2d1f]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={form.sort_order}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, sort_order: Number(e.target.value) }))
                    }
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0f2d1f]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0f2d1f]"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name} ({c.slug})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    Era / Style
                  </label>
                  <select
                    value={form.era}
                    onChange={(e) => setForm((prev) => ({ ...prev, era: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0f2d1f]"
                  >
                    {ERAS.map((era) => (
                      <option key={era} value={era}>
                        {era}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <ImageUploader
                label="Main Product Photo"
                value={form.image || ""}
                onChange={(url) => setForm((prev) => ({ ...prev, image: url }))}
                folder="products"
              />

              {/* Gallery images */}
              <div className="space-y-2">
                <ImageUploader
                  label="Add Gallery Photo (Optional)"
                  value={newGalleryUrl}
                  onChange={(url) => {
                    if (url) {
                      setForm((prev) => ({
                        ...prev,
                        secondary_images: [...prev.secondary_images, url],
                      }));
                      setNewGalleryUrl("");
                    }
                  }}
                  folder="products/gallery"
                  placeholder="Upload or paste URL to add to gallery"
                />
                {form.secondary_images.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {form.secondary_images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Gallery ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              secondary_images: prev.secondary_images.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    Story / Description
                  </label>
                  <textarea
                    rows={3}
                    value={form.story}
                    onChange={(e) => setForm((prev) => ({ ...prev, story: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0f2d1f]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    Curator Note (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={form.curator_note || ""}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, curator_note: e.target.value }))
                    }
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0f2d1f]"
                  />
                </div>
              </div>

              {/* Specs */}
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Specifications
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(["metal", "weight", "condition", "origin"] as const).map((field) => (
                    <input
                      key={field}
                      type="text"
                      placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
                      value={form.specs[field] || ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          specs: { ...prev.specs, [field]: e.target.value },
                        }))
                      }
                      className="border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#0f2d1f]"
                    />
                  ))}
                </div>
              </div>

              {/* Flags */}
              <div className="flex flex-wrap gap-6 pt-2">
                <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                    className="rounded border-gray-300"
                  />
                  Active (visible on store)
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_ready_to_ship}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, is_ready_to_ship: e.target.checked }))
                    }
                    className="rounded border-gray-300"
                  />
                  Ready to Ship badge
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, is_featured: e.target.checked }))
                    }
                    className="rounded border-gray-300"
                  />
                  Featured
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-lg border border-gray-200 text-xs font-semibold uppercase tracking-wider text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-lg bg-[#0f2d1f] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#194531] disabled:opacity-60 inline-flex items-center gap-2"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {editingId ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#0f2d1f]" />
        </div>
      }
    >
      <AdminProductsContent />
    </Suspense>
  );
}
