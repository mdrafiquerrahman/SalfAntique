"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Lock, Loader2, ShieldAlert } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError || !data.user) {
        throw new Error(signInError?.message || "Invalid login credentials.");
      }

      // Check allowlist in public.admin_users
      const { data: adminRow } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (!adminRow) {
        await supabase.auth.signOut();
        throw new Error(
          "This account is not authorized as an admin. Ask the store owner to add your user ID to admin_users."
        );
      }

      const isSubdomain =
        typeof window !== "undefined" &&
        window.location.hostname.toLowerCase().startsWith("admin.");
      router.push(isSubdomain ? "/" : "/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f2d1f] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-[#141312] px-8 py-8 text-center border-b border-[#c5a059]/30">
          <div className="w-12 h-12 rounded-full bg-[#c5a059]/15 border border-[#c5a059]/40 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-5 h-5 text-[#c5a059]" />
          </div>
          <h1 className="font-serif text-3xl text-[#e5e5e1] tracking-wide">Ethenic Glitz</h1>
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#c5a059] mt-2">
            Admin Portal Sign In
          </p>
        </div>

        <form onSubmit={handleLogin} className="p-8 space-y-5">
          {error ? (
            <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-xs leading-relaxed">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@ethenicglitz.com"
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#0f2d1f] focus:ring-1 focus:ring-[#0f2d1f]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#0f2d1f] focus:ring-1 focus:ring-[#0f2d1f]/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0f2d1f] text-white py-3 rounded-lg text-xs font-bold uppercase tracking-[0.2em] hover:bg-[#194531] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {loading ? "Signing In..." : "Sign In to Admin Panel"}
          </button>

          <p className="text-[11px] text-gray-400 text-center pt-2">
            Protected by Supabase Auth &amp; Row Level Security.
          </p>
        </form>
      </div>
    </div>
  );
}
