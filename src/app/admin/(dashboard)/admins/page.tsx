"use client";

import { useEffect, useState } from "react";
import {
  ShieldCheck,
  UserPlus,
  Trash2,
  KeyRound,
  X,
  Loader2,
  Check,
  Copy,
  RefreshCw,
} from "lucide-react";

interface AdminRow {
  user_id: string;
  email: string;
  role: "owner" | "admin";
  created_at: string;
}

function generatePassword(length = 12) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$";
  let result = "";
  const arr = new Uint32Array(length);
  crypto.getRandomValues(arr);
  for (let i = 0; i < length; i++) {
    result += chars[arr[i] % chars.length];
  }
  return result;
}

export default function ManageAdminsPage() {
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<AdminRow | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const reloadAdmins = async () => {
    const res = await fetch("/api/admin/admins");
    const data = await res.json();
    if (!res.ok) {
      setPageError(data.error || "Could not load admins.");
    } else {
      setPageError(null);
      setAdmins(data.admins || []);
    }
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/admin/admins");
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setPageError(data.error || "Could not load admins.");
        } else {
          setAdmins(data.admins || []);
        }
      } catch {
        if (active) setPageError("Failed to fetch admin accounts.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const res = await fetch("/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to add admin.");
      }
      setAddOpen(false);
      setEmail("");
      setPassword("");
      showToast(`Admin added: ${data.admin?.email || email}`);
      await reloadAdmins();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to add admin.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setSaving(true);
    setFormError(null);
    try {
      const res = await fetch(`/api/admin/admins/${resetTarget.user_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reset password.");
      setResetTarget(null);
      setPassword("");
      showToast(`Password updated for ${resetTarget.email}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to reset password.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (row: AdminRow) => {
    if (
      !confirm(
        `Remove admin access for "${row.email}"?\nThey will immediately lose access to the Admin Panel.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/admins/${row.user_id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Failed to remove admin.");
    } else {
      showToast(`Removed access for ${row.email}`);
      await reloadAdmins();
    }
  };

  const copyPassword = async () => {
    if (!password) return;
    await navigator.clipboard.writeText(password);
    showToast("Password copied!");
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {toast ? (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0f2d1f] text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-2 text-sm">
          <Check className="w-4 h-4 text-[#c5a059]" /> {toast}
        </div>
      ) : null}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-gray-900">Manage Admins</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Add or remove client &amp; staff accounts for admin.ethenicglitz.com.
          </p>
        </div>
        {!pageError ? (
          <button
            type="button"
            onClick={() => {
              setEmail("");
              setPassword(generatePassword());
              setFormError(null);
              setAddOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0f2d1f] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#194531]"
          >
            <UserPlus className="w-4 h-4" /> Add Admin
          </button>
        ) : null}
      </div>

      {loading ? (
        <div className="bg-white border border-gray-200 rounded-xl p-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#0f2d1f]" />
        </div>
      ) : pageError ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-sm text-amber-900 space-y-2">
          <p className="font-semibold flex items-center gap-2">
            <ShieldCheck className="w-5 h-5" /> Cannot manage admins right now
          </p>
          <p>{pageError}</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="text-left px-5 py-3">Admin Email</th>
                  <th className="text-left px-5 py-3">Role</th>
                  <th className="text-left px-5 py-3">Added On</th>
                  <th className="text-right px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {admins.map((a) => (
                  <tr key={a.user_id}>
                    <td className="px-5 py-4 font-medium text-gray-900">{a.email}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          a.role === "owner"
                            ? "bg-[#c5a059]/20 text-[#7d5e1f]"
                            : "bg-[#0f2d1f]/10 text-[#0f2d1f]"
                        }`}
                      >
                        {a.role}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-500">
                      {new Date(a.created_at).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      {a.role === "owner" ? (
                        <span className="text-xs text-gray-400 italic">Protected</span>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setResetTarget(a);
                              setPassword(generatePassword());
                              setFormError(null);
                            }}
                            title="Reset password"
                            className="p-2 text-gray-600 hover:bg-gray-100 hover:text-[#0f2d1f] rounded-lg"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRemove(a)}
                            title="Remove admin"
                            className="p-2 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Admin Modal */}
      {addOpen ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-serif text-2xl">Add New Admin</h2>
              <button type="button" onClick={() => setAddOpen(false)}>
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              {formError ? (
                <p className="text-xs text-red-600 bg-red-50 p-3 rounded-lg">{formError}</p>
              ) : null}
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                  Admin Email *
                </label>
                <input
                  required
                  type="email"
                  placeholder="client@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0f2d1f]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                  Temporary Password (min 8 chars) *
                </label>
                <div className="flex gap-2">
                  <input
                    required
                    minLength={8}
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:border-[#0f2d1f]"
                  />
                  <button
                    type="button"
                    onClick={() => setPassword(generatePassword())}
                    title="Generate strong password"
                    className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50"
                  >
                    <RefreshCw className="w-4 h-4 text-gray-600" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyPassword()}
                    title="Copy password"
                    className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50"
                  >
                    <Copy className="w-4 h-4 text-gray-600" />
                  </button>
                </div>
                <p className="text-[11px] text-gray-400 mt-1">
                  Copy and share this password securely with the new admin.
                </p>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="px-4 py-2 text-xs uppercase border rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs uppercase font-semibold bg-[#0f2d1f] text-white rounded-lg inline-flex items-center gap-2"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {saving ? "Adding..." : "Create Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Reset Password Modal */}
      {resetTarget ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-serif text-xl">Reset Password</h2>
              <button type="button" onClick={() => setResetTarget(null)}>
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="p-6 space-y-4">
              <p className="text-xs text-gray-500">
                Set a new password for <strong>{resetTarget.email}</strong>
              </p>
              {formError ? (
                <p className="text-xs text-red-600 bg-red-50 p-3 rounded-lg">{formError}</p>
              ) : null}
              <div className="flex gap-2">
                <input
                  required
                  minLength={8}
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:border-[#0f2d1f]"
                />
                <button
                  type="button"
                  onClick={() => setPassword(generatePassword())}
                  className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <RefreshCw className="w-4 h-4 text-gray-600" />
                </button>
                <button
                  type="button"
                  onClick={() => void copyPassword()}
                  className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <Copy className="w-4 h-4 text-gray-600" />
                </button>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-4 py-2 text-xs uppercase border rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs uppercase font-semibold bg-[#0f2d1f] text-white rounded-lg inline-flex items-center gap-2"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
