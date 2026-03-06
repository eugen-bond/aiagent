"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase, Job } from "@/lib/supabase";

function PriorityBadge({ priority }: { priority: string | null }) {
  if (!priority) return <span className="badge bg-gray-100 text-gray-500">—</span>;
  const map: Record<string, string> = {
    HIGH:   "bg-red-100 text-red-700",
    MEDIUM: "bg-orange-100 text-orange-700",
    LOW:    "bg-gray-100 text-gray-500",
  };
  return <span className={`badge ${map[priority] ?? "bg-gray-100 text-gray-500"}`}>{priority}</span>;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active:   "bg-emerald-100 text-emerald-700",
    filled:   "bg-blue-100 text-blue-600",
    expired:  "bg-gray-100 text-gray-500",
    rejected: "bg-red-50 text-red-400",
  };
  return <span className={`badge ${map[status] ?? "bg-gray-100 text-gray-500"}`}>{status}</span>;
}

export default function JobsPage() {
  const [jobs, setJobs]           = useState<Job[]>([]);
  const [loading, setLoading]     = useState(true);
  const [priority, setPriority]   = useState("all");
  const [status, setStatus]       = useState("all");
  const [search, setSearch]       = useState("");

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("jobs")
      .select("*, companies(name, domain)")
      .order("first_seen_at", { ascending: false });

    if (priority !== "all") query = query.eq("priority", priority);
    if (status   !== "all") query = query.eq("status", status);

    const { data, error } = await query;
    if (error) console.error(error);
    else setJobs(data ?? []);
    setLoading(false);
  }, [priority, status]);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  const filtered = jobs.filter((j) =>
    !search ||
    j.title?.toLowerCase().includes(search.toLowerCase()) ||
    j.companies?.name?.toLowerCase().includes(search.toLowerCase()) ||
    j.board?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="page-title">Jobs</h1>
          <p className="page-subtitle">{filtered.length} job postings tracked</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <input
          type="text"
          placeholder="Search title, company, board…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="select-input w-64"
        />
        <select value={priority} onChange={(e) => setPriority(e.target.value)} className="select-input">
          <option value="all">All priorities</option>
          <option value="HIGH">HIGH</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="LOW">LOW</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="select-input">
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="filled">Filled</option>
          <option value="expired">Expired</option>
          <option value="rejected">Rejected</option>
        </select>
        <button onClick={fetchJobs} className="select-input hover:bg-gray-50 cursor-pointer">
          Refresh
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: "High Priority", value: jobs.filter(j => j.priority === "HIGH").length, color: "text-red-600" },
          { label: "Medium Priority", value: jobs.filter(j => j.priority === "MEDIUM").length, color: "text-orange-500" },
          { label: "Active Jobs", value: jobs.filter(j => j.status === "active").length, color: "text-emerald-600" },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-200 px-5 py-4 shadow-sm">
            <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center h-48 text-gray-400 text-sm">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-gray-400 text-sm gap-2">
            <svg className="w-8 h-8 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0H4"/></svg>
            No jobs found. Run the scraper to populate this table.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {["Job Title", "Company", "Board", "Posted", "Days Open", "Priority", "Status"].map((h) => (
                    <th key={h} className="table-header">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((j) => (
                  <tr key={j.id} className="hover:bg-gray-50 transition-colors">
                    <td className="table-cell font-medium text-gray-900">
                      {j.url ? (
                        <a href={j.url} target="_blank" rel="noopener noreferrer"
                          className="hover:text-indigo-600 hover:underline">{j.title ?? "—"}</a>
                      ) : (j.title ?? "—")}
                    </td>
                    <td className="table-cell">
                      {j.companies ? (
                        <span className="font-medium text-gray-800">{j.companies.name}</span>
                      ) : "—"}
                    </td>
                    <td className="table-cell">
                      {j.board ? (
                        <span className="badge bg-slate-100 text-slate-600 capitalize">{j.board}</span>
                      ) : "—"}
                    </td>
                    <td className="table-cell text-gray-500">
                      {j.posted_date ? new Date(j.posted_date).toLocaleDateString("en-US", { month:"short", day:"numeric", year:"2-digit" }) : "—"}
                    </td>
                    <td className="table-cell">
                      {j.days_open != null ? (
                        <span className={`font-semibold ${j.days_open >= 90 ? "text-red-600" : j.days_open >= 30 ? "text-orange-500" : "text-gray-700"}`}>
                          {j.days_open}d
                        </span>
                      ) : "—"}
                    </td>
                    <td className="table-cell"><PriorityBadge priority={j.priority} /></td>
                    <td className="table-cell"><StatusBadge status={j.status} /></td>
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
