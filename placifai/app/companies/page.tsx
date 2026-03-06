"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase, Company } from "@/lib/supabase";

const FUNDING_STAGES = ["Pre-seed", "Seed", "Series A", "Series B", "Series C+"];

function formatMoney(n: number | null) {
  if (!n) return "—";
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n}`;
}

function IcpBadge({ value }: { value: boolean }) {
  return value ? (
    <span className="badge bg-emerald-100 text-emerald-700">✓ ICP Match</span>
  ) : (
    <span className="badge bg-red-100 text-red-600">✗ No Match</span>
  );
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading]     = useState(true);
  const [icpFilter, setIcpFilter] = useState<string>("all");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [search, setSearch]       = useState("");

  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    let query = supabase.from("companies").select("*").order("created_at", { ascending: false });
    if (icpFilter === "true")  query = query.eq("icp_match", true);
    if (icpFilter === "false") query = query.eq("icp_match", false);
    if (stageFilter !== "all") query = query.eq("funding_stage", stageFilter);
    const { data, error } = await query;
    if (error) console.error(error);
    else setCompanies(data ?? []);
    setLoading(false);
  }, [icpFilter, stageFilter]);

  useEffect(() => { fetchCompanies(); }, [fetchCompanies]);

  const filtered = companies.filter((c) =>
    !search ||
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.domain?.toLowerCase().includes(search.toLowerCase()) ||
    c.location?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="page-title">Companies</h1>
          <p className="page-subtitle">{filtered.length} companies in database</p>
        </div>
        <a href="/import" className="btn-primary">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"/>
          </svg>
          Import CSV
        </a>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <input
          type="text"
          placeholder="Search name, domain, location…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="select-input w-64"
        />
        <select value={icpFilter} onChange={(e) => setIcpFilter(e.target.value)} className="select-input">
          <option value="all">All ICP status</option>
          <option value="true">ICP Match</option>
          <option value="false">No Match</option>
        </select>
        <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="select-input">
          <option value="all">All funding stages</option>
          {FUNDING_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={fetchCompanies} className="select-input hover:bg-gray-50 cursor-pointer">
          Refresh
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center h-48 text-gray-400 text-sm">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-gray-400 text-sm gap-2">
            <svg className="w-8 h-8 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0H4"/></svg>
            No companies found
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {["Company", "Domain", "Location", "Stage", "Funding", "Employees", "ICP Status"].map((h) => (
                    <th key={h} className="table-header">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                    <td className="table-cell font-medium text-gray-900">{c.name}</td>
                    <td className="table-cell">
                      {c.domain ? (
                        <a href={`https://${c.domain}`} target="_blank" rel="noopener noreferrer"
                          className="text-indigo-600 hover:underline">{c.domain}</a>
                      ) : "—"}
                    </td>
                    <td className="table-cell">{c.location ?? "—"}</td>
                    <td className="table-cell">
                      {c.funding_stage ? (
                        <span className="badge bg-indigo-50 text-indigo-700">{c.funding_stage}</span>
                      ) : "—"}
                    </td>
                    <td className="table-cell font-mono text-xs">{formatMoney(c.funding_amount_usd)}</td>
                    <td className="table-cell">{c.employee_count ?? "—"}</td>
                    <td className="table-cell"><IcpBadge value={c.icp_match} /></td>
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
