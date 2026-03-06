"use client";

import { useState, useRef, useCallback } from "react";
import Papa from "papaparse";
import { supabase } from "@/lib/supabase";

// Expected CSV columns (case-insensitive, trimmed)
const EXPECTED_COLS = [
  "name", "domain", "linkedin_url", "location",
  "employee_count", "funding_stage", "funding_amount_usd", "crunchbase_url",
];

interface ParsedRow {
  name: string;
  domain?: string;
  linkedin_url?: string;
  location?: string;
  employee_count?: number | null;
  funding_stage?: string;
  funding_amount_usd?: number | null;
  crunchbase_url?: string;
}

interface ImportResult {
  inserted: number;
  skipped: number;
  errors: string[];
}

function normalizeRow(raw: Record<string, string>): ParsedRow | null {
  // Normalize keys: lowercase + trim
  const row: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    row[k.toLowerCase().trim()] = (v ?? "").trim();
  }
  if (!row.name) return null;
  return {
    name:               row.name,
    domain:             row.domain || undefined,
    linkedin_url:       row.linkedin_url || undefined,
    location:           row.location || undefined,
    employee_count:     row.employee_count ? parseInt(row.employee_count, 10) || null : null,
    funding_stage:      row.funding_stage || undefined,
    funding_amount_usd: row.funding_amount_usd
      ? parseFloat(row.funding_amount_usd.replace(/[$,]/g, "")) || null
      : null,
    crunchbase_url:     row.crunchbase_url || undefined,
  };
}

export default function ImportPage() {
  const [dragging, setDragging]       = useState(false);
  const [file, setFile]               = useState<File | null>(null);
  const [preview, setPreview]         = useState<ParsedRow[]>([]);
  const [importing, setImporting]     = useState(false);
  const [result, setResult]           = useState<ImportResult | null>(null);
  const [parseError, setParseError]   = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback((f: File) => {
    setFile(f);
    setResult(null);
    setParseError(null);
    Papa.parse<Record<string, string>>(f, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        if (res.errors.length > 0) {
          setParseError(`CSV parse error: ${res.errors[0].message}`);
          return;
        }
        const rows = res.data
          .map(normalizeRow)
          .filter((r): r is ParsedRow => r !== null);
        setPreview(rows.slice(0, 5));
      },
    });
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f && f.name.endsWith(".csv")) processFile(f);
  }, [processFile]);

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) processFile(f);
  };

  const handleImport = async () => {
    if (!file) return;
    setImporting(true);
    setResult(null);

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (res) => {
        const rows = res.data
          .map(normalizeRow)
          .filter((r): r is ParsedRow => r !== null);

        const result: ImportResult = { inserted: 0, skipped: 0, errors: [] };
        const BATCH = 50;

        for (let i = 0; i < rows.length; i += BATCH) {
          const batch = rows.slice(i, i + BATCH);
          const { data, error } = await supabase
            .from("companies")
            .upsert(batch, { onConflict: "domain", ignoreDuplicates: false })
            .select("id");

          if (error) {
            result.errors.push(`Batch ${Math.floor(i / BATCH) + 1}: ${error.message}`);
          } else {
            result.inserted += data?.length ?? 0;
          }
        }
        result.skipped = rows.length - result.inserted;
        setResult(result);
        setImporting(false);
      },
    });
  };

  const reset = () => {
    setFile(null);
    setPreview([]);
    setResult(null);
    setParseError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="page-title">Import Companies</h1>
        <p className="page-subtitle">Upload a CSV file to bulk-import target companies into the database.</p>
      </div>

      {/* Expected columns info */}
      <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 mb-6">
        <p className="text-xs font-semibold text-indigo-700 mb-2 uppercase tracking-wide">Expected CSV columns</p>
        <div className="flex flex-wrap gap-2">
          {EXPECTED_COLS.map((col) => (
            <code key={col} className="text-xs bg-white border border-indigo-200 text-indigo-700 px-2 py-0.5 rounded">
              {col}
            </code>
          ))}
        </div>
        <p className="text-xs text-indigo-500 mt-2">
          Only <code className="bg-white px-1 rounded">name</code> is required. All other columns are optional.
          If a company with the same domain already exists, it will be updated (upsert).
        </p>
      </div>

      {/* Drop zone */}
      {!file ? (
        <div
          onDrop={onDrop}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${
            dragging
              ? "border-indigo-400 bg-indigo-50"
              : "border-gray-200 hover:border-indigo-300 hover:bg-gray-50"
          }`}
        >
          <svg className="w-10 h-10 text-gray-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"/>
          </svg>
          <p className="text-sm font-medium text-gray-700">Drop your CSV file here</p>
          <p className="text-xs text-gray-400 mt-1">or click to browse</p>
          <input ref={inputRef} type="file" accept=".csv" className="hidden" onChange={onFileInput} />
        </div>
      ) : (
        <div className="space-y-5">
          {/* File info */}
          <div className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-emerald-100 rounded-lg flex items-center justify-center shrink-0">
                <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">{file.name}</p>
                <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(1)} KB</p>
              </div>
            </div>
            <button onClick={reset} className="text-xs text-gray-400 hover:text-red-500 transition-colors">
              Remove
            </button>
          </div>

          {/* Parse error */}
          {parseError && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
              {parseError}
            </div>
          )}

          {/* Preview */}
          {preview.length > 0 && !parseError && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Preview — first {preview.length} rows
              </p>
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        {["Name", "Domain", "Location", "Stage", "Funding", "Employees"].map((h) => (
                          <th key={h} className="table-header text-xs">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {preview.map((row, i) => (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="table-cell font-medium">{row.name}</td>
                          <td className="table-cell text-gray-500">{row.domain ?? "—"}</td>
                          <td className="table-cell text-gray-500">{row.location ?? "—"}</td>
                          <td className="table-cell text-gray-500">{row.funding_stage ?? "—"}</td>
                          <td className="table-cell text-gray-500 font-mono">
                            {row.funding_amount_usd ? `$${(row.funding_amount_usd/1_000_000).toFixed(1)}M` : "—"}
                          </td>
                          <td className="table-cell text-gray-500">{row.employee_count ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Result */}
          {result && (
            <div className={`rounded-xl border p-4 ${result.errors.length === 0 ? "bg-emerald-50 border-emerald-200" : "bg-yellow-50 border-yellow-200"}`}>
              <p className={`text-sm font-semibold mb-1 ${result.errors.length === 0 ? "text-emerald-700" : "text-yellow-700"}`}>
                {result.errors.length === 0 ? "✓ Import complete" : "⚠ Import completed with errors"}
              </p>
              <p className="text-xs text-gray-600">
                {result.inserted} rows inserted / updated · {result.skipped} skipped
              </p>
              {result.errors.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {result.errors.map((e, i) => (
                    <li key={i} className="text-xs text-red-600">{e}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Actions */}
          {!result && !parseError && (
            <div className="flex gap-3">
              <button
                onClick={handleImport}
                disabled={importing}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {importing ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                    </svg>
                    Importing…
                  </>
                ) : "Import to Supabase"}
              </button>
              <button onClick={reset} className="select-input hover:bg-gray-50 cursor-pointer">
                Cancel
              </button>
            </div>
          )}
          {result && (
            <button onClick={reset} className="btn-primary">Import another file</button>
          )}
        </div>
      )}
    </div>
  );
}
