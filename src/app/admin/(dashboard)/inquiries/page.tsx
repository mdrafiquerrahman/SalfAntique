"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Loader2, Download, Trash2 } from "lucide-react";
import type { InquiryRecord, SubscriberRecord } from "@/lib/types";

export default function AdminInquiriesPage() {
  const [tab, setTab] = useState<"inquiries" | "subscribers">("inquiries");
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [subscribers, setSubscribers] = useState<SubscriberRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const supabase = createClient();
      const [inqRes, subRes] = await Promise.all([
        supabase.from("inquiries").select("*").order("created_at", { ascending: false }),
        supabase
          .from("newsletter_subscribers")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);
      if (!active) return;
      if (inqRes.data) setInquiries(inqRes.data as InquiryRecord[]);
      if (subRes.data) setSubscribers(subRes.data as SubscriberRecord[]);
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const updateStatus = async (id: string, status: InquiryRecord["status"]) => {
    const supabase = createClient();
    const { error } = await supabase.from("inquiries").update({ status }).eq("id", id);
    if (!error) {
      setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
    }
  };

  const deleteInquiry = async (id: string) => {
    if (!confirm("Delete this inquiry?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("inquiries").delete().eq("id", id);
    if (!error) setInquiries((prev) => prev.filter((i) => i.id !== id));
  };

  const exportSubscribersCsv = () => {
    const csv = ["email,created_at"]
      .concat(subscribers.map((s) => `${s.email},${s.created_at}`))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ethenic-glitz-subscribers.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-gray-900">Inquiries &amp; Newsletter</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Customer appointments, support messages, and newsletter signups.
          </p>
        </div>
        {tab === "subscribers" && subscribers.length > 0 ? (
          <button
            type="button"
            onClick={exportSubscribersCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0f2d1f] text-white text-xs font-semibold uppercase tracking-wider"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        ) : null}
      </div>

      <div className="inline-flex bg-white border border-gray-200 rounded-xl p-1 gap-1">
        <button
          type="button"
          onClick={() => setTab("inquiries")}
          className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider ${
            tab === "inquiries" ? "bg-[#0f2d1f] text-white" : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          Inquiries ({inquiries.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("subscribers")}
          className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider ${
            tab === "subscribers" ? "bg-[#0f2d1f] text-white" : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          Subscribers ({subscribers.length})
        </button>
      </div>

      {loading ? (
        <div className="p-12 flex justify-center bg-white rounded-xl border border-gray-200">
          <Loader2 className="w-6 h-6 animate-spin text-[#0f2d1f]" />
        </div>
      ) : tab === "inquiries" ? (
        <div className="space-y-3">
          {inquiries.length === 0 ? (
            <p className="p-10 text-center text-sm text-gray-400 bg-white rounded-xl border border-gray-200">
              No inquiries yet.
            </p>
          ) : (
            inquiries.map((i) => (
              <div key={i.id} className="bg-white border border-gray-200 rounded-xl p-5 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900">{i.name}</p>
                    <p className="text-xs text-gray-500">
                      {i.email} • {i.phone} • {i.jewelry_type}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {i.purpose} • {new Date(i.created_at).toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={i.status}
                      onChange={(e) => updateStatus(i.id, e.target.value as InquiryRecord["status"])}
                      className="border border-gray-200 rounded-lg px-2.5 py-1 text-xs bg-white"
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="resolved">Resolved</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => deleteInquiry(i.id)}
                      className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {i.message ? (
                  <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">{i.message}</p>
                ) : null}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          {subscribers.length === 0 ? (
            <p className="p-10 text-center text-sm text-gray-400">No subscribers yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="text-left px-4 py-3">Email</th>
                  <th className="text-left px-4 py-3">Subscribed On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {subscribers.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-medium text-gray-900">{s.email}</td>
                    <td className="px-4 py-3 text-gray-500">
                      {new Date(s.created_at).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
