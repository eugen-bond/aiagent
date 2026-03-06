"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase, Contact } from "@/lib/supabase";

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState("");
  const [verified, setVerified] = useState("all");

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("contacts")
      .select("*, companies(name)")
      .order("created_at", { ascending: false });
    if (verified === "true")  query = query.eq("email_verified", true);
    if (verified === "false") query = query.eq("email_verified", false);
    const { data, error } = await query;
    if (error) console.error(error);
    else setContacts(data ?? []);
    setLoading(false);
  }, [verified]);

  useEffect(() => { fetchContacts(); }, [fetchContacts]);

  const filtered = contacts.filter((c) =>
    !search ||
    c.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase()) ||
    c.companies?.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.title?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="page-title">Contacts</h1>
          <p className="page-subtitle">{filtered.length} contacts enriched</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-5">
        <input
          type="text"
          placeholder="Search name, email, company…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="select-input w-64"
        />
        <select value={verified} onChange={(e) => setVerified(e.target.value)} className="select-input">
          <option value="all">All email status</option>
          <option value="true">Verified only</option>
          <option value="false">Unverified</option>
        </select>
        <button onClick={fetchContacts} className="select-input hover:bg-gray-50 cursor-pointer">
          Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: "Total Contacts", value: contacts.length, color: "text-indigo-600" },
          { label: "Verified Emails", value: contacts.filter(c => c.email_verified).length, color: "text-emerald-600" },
          { label: "With LinkedIn", value: contacts.filter(c => c.linkedin_url).length, color: "text-blue-600" },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 px-5 py-4 shadow-sm">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center h-48 text-gray-400 text-sm">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-gray-400 text-sm gap-2">
            <svg className="w-8 h-8 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            No contacts yet. Run the enrichment step to populate this table.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {["Name", "Title", "Company", "Email", "LinkedIn", "Email Status", "Source"].map((h) => (
                    <th key={h} className="table-header">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                    <td className="table-cell font-medium text-gray-900">{c.full_name ?? "—"}</td>
                    <td className="table-cell text-gray-600">{c.title ?? "—"}</td>
                    <td className="table-cell">
                      <span className="font-medium text-gray-800">{c.companies?.name ?? "—"}</span>
                    </td>
                    <td className="table-cell">
                      {c.email ? (
                        <a href={`mailto:${c.email}`} className="text-indigo-600 hover:underline font-mono text-xs">
                          {c.email}
                        </a>
                      ) : "—"}
                    </td>
                    <td className="table-cell">
                      {c.linkedin_url ? (
                        <a href={c.linkedin_url} target="_blank" rel="noopener noreferrer"
                          className="text-blue-600 hover:underline text-xs">View →</a>
                      ) : "—"}
                    </td>
                    <td className="table-cell">
                      {c.email_verified ? (
                        <span className="badge bg-emerald-100 text-emerald-700">✓ Verified</span>
                      ) : (
                        <span className="badge bg-yellow-100 text-yellow-700">Unverified</span>
                      )}
                    </td>
                    <td className="table-cell">
                      {c.enrichment_source ? (
                        <span className="badge bg-slate-100 text-slate-600 capitalize">{c.enrichment_source}</span>
                      ) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
