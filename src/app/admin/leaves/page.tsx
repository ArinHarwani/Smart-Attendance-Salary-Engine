"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  CalendarOff,
  Plus,
  X,
  Save,
  ArrowLeft,
  Trash2,
} from "lucide-react";
import type { Staff, Leave } from "@/lib/types";

export default function LeavesPage() {
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [leaves, setLeaves] = useState<(Leave & { staff?: { name: string } })[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), "yyyy-MM"));

  const [form, setForm] = useState({
    staff_id: "",
    date: format(new Date(), "yyyy-MM-dd"),
    leave_type: "SICK" as "SICK" | "PAID" | "UNPAID",
    note: "",
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [staffRes, leavesRes] = await Promise.all([
        fetch("/api/staff"),
        fetch(`/api/leaves?month=${selectedMonth}`),
      ]);
      const staffData = await staffRes.json();
      const leavesData = await leavesRes.json();
      setStaffList(staffData.filter((s: Staff) => s.is_active));
      setLeaves(leavesData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedMonth]);

  const handleSave = async () => {
    if (!form.staff_id || !form.date || !form.leave_type) {
      setError("All fields are required.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/leaves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Failed to add leave.");
      setSuccess("Leave added successfully!");
      setTimeout(() => setSuccess(""), 3000);
      setShowForm(false);
      setForm({ staff_id: "", date: format(new Date(), "yyyy-MM-dd"), leave_type: "SICK", note: "" });
      fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/leaves?id=${id}`, { method: "DELETE" });
      setSuccess("Leave removed.");
      setTimeout(() => setSuccess(""), 3000);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const getLeaveTypeStyle = (type: string) => {
    switch (type) {
      case "SICK":
        return "text-red-400 bg-red-500/15 border-red-500/30";
      case "PAID":
        return "text-green-400 bg-green-500/15 border-green-500/30";
      case "UNPAID":
        return "text-amber-400 bg-amber-500/15 border-amber-500/30";
      default:
        return "text-slate-400";
    }
  };



  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-slate-900/80 border-b border-white/5">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link href="/admin" className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition">
              <ArrowLeft className="w-4 h-4 text-slate-400" />
            </Link>
            <div className="flex items-center space-x-2">
              <CalendarOff className="w-5 h-5 text-amber-400" />
              <h1 className="text-lg font-bold text-white">Leave Management</h1>
            </div>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center text-xs bg-amber-600 hover:bg-amber-500 text-white px-3 py-2 rounded-xl transition font-medium shadow-lg shadow-amber-500/20 active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Add Leave
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {success && (
          <div className="bg-green-500/10 border border-green-500/30 text-green-400 px-4 py-3 rounded-xl text-sm">
            {success}
          </div>
        )}

        {/* Month Picker */}
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between">
          <span className="text-slate-400 text-sm">Showing leaves for:</span>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500/50 transition"
          />
        </div>

        {/* Add Leave Modal */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="w-full max-w-md bg-slate-900 border border-white/10 rounded-t-3xl md:rounded-3xl">
              <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">Mark Leave</h2>
                <button onClick={() => setShowForm(false)} className="p-2 hover:bg-white/10 rounded-full">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                {error && (
                  <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl text-sm">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Staff Member</label>
                  <select
                    value={form.staff_id}
                    onChange={(e) => setForm({ ...form, staff_id: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 transition appearance-none"
                  >
                    <option value="" className="bg-slate-900">Select staff...</option>
                    {staffList.map((s) => (
                      <option key={s.id} value={s.id} className="bg-slate-900">
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Date</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Leave Type</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["SICK", "PAID", "UNPAID"] as const).map((type) => (
                      <button
                        key={type}
                        onClick={() => setForm({ ...form, leave_type: type })}
                        className={`py-3 rounded-xl text-sm font-medium border transition ${
                          form.leave_type === type
                            ? getLeaveTypeStyle(type)
                            : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Note (optional)</label>
                  <input
                    type="text"
                    value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 transition"
                    placeholder="e.g. Fever, family emergency..."
                  />
                </div>

                <div className="flex space-x-3 pt-2">
                  <button
                    onClick={() => setShowForm(false)}
                    className="flex-1 bg-white/5 border border-white/10 text-slate-300 py-3 rounded-xl font-medium hover:bg-white/10 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex-1 bg-amber-600 hover:bg-amber-500 text-white py-3 rounded-xl font-medium transition shadow-lg shadow-amber-500/20 disabled:opacity-50 flex items-center justify-center space-x-2"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? "Saving..." : "Save"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Leaves List */}
        {loading ? (
          <div className="glass-panel rounded-2xl p-8 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500" />
          </div>
        ) : leaves.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-slate-500 space-y-2">
            <CalendarOff className="w-10 h-10 mx-auto text-slate-600" />
            <p>No leaves recorded for this month.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {leaves.map((leave) => (
              <div key={leave.id} className="glass-panel rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center space-x-3 min-w-0">
                  <div
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase border ${getLeaveTypeStyle(
                      leave.leave_type
                    )}`}
                  >
                    {leave.leave_type}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-white text-sm font-medium truncate">
                      {(leave as any).staff?.name || "Unknown"}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {format(new Date(leave.date + "T00:00:00"), "EEE, MMM d, yyyy")}
                      {leave.note && ` · ${leave.note}`}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(leave.id)}
                  className="p-2 bg-red-500/10 rounded-lg hover:bg-red-500/20 transition flex-shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-400" />
                </button>
              </div>
            ))}
          </div>
        )}
      </main>


    </div>
  );
}
