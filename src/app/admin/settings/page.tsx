"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Trash2,
  AlertTriangle,
  ArrowLeft,
  CheckCircle,
  Loader2,
} from "lucide-react";

export default function SettingsPage() {
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState("");

  const handleCleanup = async () => {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch(`/api/cleanup?days=${days}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Cleanup failed.");
      const data = await res.json();
      setResult(data);
      setConfirmOpen(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };



  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-slate-900/80 border-b border-white/5">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center space-x-3">
          <Link href="/admin" className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition">
            <ArrowLeft className="w-4 h-4 text-slate-400" />
          </Link>
          <div className="flex items-center space-x-2">
            <Trash2 className="w-5 h-5 text-red-400" />
            <h1 className="text-lg font-bold text-white">Settings & Cleanup</h1>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Data Cleanup */}
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-white mb-1">Clear Old Data</h2>
            <p className="text-sm text-slate-400">
              Purge attendance logs, leave records, and audit photos older than the specified number of days. This helps manage your Supabase free tier 1GB storage limit.
            </p>
          </div>

          <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-400/80">
              This action is <strong>irreversible</strong>. Old attendance logs, leave entries, and stored photos will be permanently deleted. Make sure you have reviewed the payroll reports for those months.
            </p>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Delete data older than (days)</label>
            <input
              type="number"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              min={0}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 transition"
            />
          </div>

          <button
            onClick={() => setConfirmOpen(true)}
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-500 text-white py-3 rounded-xl font-medium transition shadow-lg shadow-red-500/20 disabled:opacity-50 flex items-center justify-center space-x-2"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear Old Logs & Photos</span>
          </button>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl text-sm">
              {error}
            </div>
          )}

          {result && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 space-y-2">
              <div className="flex items-center space-x-2 text-green-400">
                <CheckCircle className="w-5 h-5" />
                <span className="font-medium">Cleanup Complete</span>
              </div>
              <div className="text-xs text-slate-400 space-y-1">
                <p>Logs deleted: <span className="text-white font-medium">{result.purged?.logs}</span></p>
                <p>Leave entries deleted: <span className="text-white font-medium">{result.purged?.leaves}</span></p>
                <p>Photos deleted: <span className="text-white font-medium">{result.purged?.photos}</span></p>
              </div>
            </div>
          )}
        </div>

        {/* Confirmation Dialog */}
        {confirmOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
            <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 max-w-sm w-full text-center space-y-4">
              <div className="w-14 h-14 mx-auto bg-red-500/20 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-7 h-7 text-red-400" />
              </div>
              <h3 className="text-xl font-bold text-white">Are you sure?</h3>
              <p className="text-slate-400 text-sm">
                This will permanently delete all logs, leaves, and photos older than <strong className="text-white">{days} days</strong>.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setConfirmOpen(false)}
                  className="flex-1 bg-white/5 border border-white/10 text-slate-300 py-2.5 rounded-xl font-medium hover:bg-white/10 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCleanup}
                  disabled={loading}
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white py-2.5 rounded-xl font-medium transition shadow-lg shadow-red-500/20 disabled:opacity-50 flex items-center justify-center space-x-2"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  <span>{loading ? "Cleaning..." : "Delete"}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>


    </div>
  );
}
