"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save, CheckCircle, PenLine } from "lucide-react";

type StaffMember = { id: string; name: string; is_active: boolean };

function OverrideContent() {
  const searchParams = useSearchParams();
  const presetStaffId = searchParams.get("staff_id") || "";
  const presetName = searchParams.get("name") || "";

  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState(presetStaffId);
  const [selectedName, setSelectedName] = useState(presetName);
  const [action, setAction] = useState<string>("ENTRY");
  const [timestamp, setTimestamp] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(!presetStaffId);

  useEffect(() => {
    if (!presetStaffId) {
      fetch("/api/staff")
        .then((r) => r.json())
        .then((data) => setStaffList(data.filter((s: StaffMember) => s.is_active)))
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [presetStaffId]);

  const handleSubmit = async () => {
    if (!selectedStaffId) {
      setError("Please select a staff member.");
      return;
    }
    if (!action) {
      setError("Select an action.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const body: any = { staff_id: selectedStaffId, action, note };
      if (timestamp) body.timestamp = new Date(timestamp).toISOString();

      const res = await fetch("/api/override", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Override failed.");
      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="glass-panel p-10 rounded-3xl flex flex-col items-center max-w-md w-full text-center space-y-5">
          <CheckCircle className="w-20 h-20 text-green-400" />
          <h1 className="text-2xl font-bold text-white">Override Logged!</h1>
          <p className="text-slate-400 text-sm">
            {selectedName || "Staff"}&apos;s {action.replace("_", " ")} has been recorded.
          </p>
          <div className="flex space-x-3">
            <Link
              href="/admin"
              className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl font-medium transition"
            >
              Dashboard
            </Link>
            <button
              onClick={() => { setSuccess(false); setAction("ENTRY"); setTimestamp(""); setNote(""); }}
              className="bg-white/5 border border-white/10 text-slate-300 px-6 py-3 rounded-xl font-medium hover:bg-white/10 transition"
            >
              Add Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  const actionOptions = [
    { value: "ENTRY", label: "Entry", color: "border-green-500/30 bg-green-500/10 text-green-400" },
    { value: "BREAK_OUT", label: "Break Out", color: "border-amber-500/30 bg-amber-500/10 text-amber-400" },
    { value: "BREAK_IN", label: "Break In", color: "border-blue-500/30 bg-blue-500/10 text-blue-400" },
    { value: "EXIT", label: "Exit", color: "border-red-500/30 bg-red-500/10 text-red-400" },
  ];

  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-slate-900/80 border-b border-white/5">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center space-x-3">
          <Link href="/admin" className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition">
            <ArrowLeft className="w-4 h-4 text-slate-400" />
          </Link>
          <div className="flex items-center space-x-2">
            <PenLine className="w-5 h-5 text-purple-400" />
            <h1 className="text-lg font-bold text-white">Manual Override</h1>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6">
        <div className="glass-panel p-6 rounded-3xl space-y-6">
          {/* Staff Selection */}
          {!presetStaffId ? (
            <div>
              <label className="block text-xs text-slate-400 mb-2">Staff Member</label>
              {loading ? (
                <div className="bg-white/5 rounded-xl p-3 text-center text-slate-500 text-sm">Loading...</div>
              ) : (
                <select
                  value={selectedStaffId}
                  onChange={(e) => {
                    setSelectedStaffId(e.target.value);
                    const s = staffList.find((s) => s.id === e.target.value);
                    setSelectedName(s?.name || "");
                  }}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 transition"
                >
                  <option value="" className="bg-slate-900">Select staff...</option>
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id} className="bg-slate-900">{s.name}</option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <div>
              <p className="text-slate-400 text-sm">
                Recording action for <span className="text-white font-medium">{selectedName}</span>
              </p>
            </div>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl text-sm">{error}</div>
          )}

          {/* Action */}
          <div>
            <label className="block text-xs text-slate-400 mb-2">Action</label>
            <div className="grid grid-cols-2 gap-2">
              {actionOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setAction(opt.value)}
                  className={`py-3 rounded-xl text-sm font-medium border transition ${
                    action === opt.value ? opt.color : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Timestamp */}
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Timestamp (leave blank for &quot;right now&quot;)
            </label>
            <input
              type="datetime-local"
              value={timestamp}
              onChange={(e) => setTimestamp(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 transition"
            />
          </div>

          {/* Note */}
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Note</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 transition"
              placeholder="e.g. Forgot to punch in at 10am"
            />
          </div>

          <button
            onClick={handleSubmit}
            disabled={saving}
            className="w-full bg-purple-600 hover:bg-purple-500 text-white py-3 rounded-xl font-medium transition shadow-lg shadow-purple-500/20 disabled:opacity-50 flex items-center justify-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving..." : "Submit Override"}</span>
          </button>
        </div>
      </main>
    </div>
  );
}

export default function OverridePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-900"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500" /></div>}>
      <OverrideContent />
    </Suspense>
  );
}
