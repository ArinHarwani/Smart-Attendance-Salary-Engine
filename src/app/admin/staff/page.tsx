"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  UserPlus,
  Pencil,
  Trash2,
  X,
  Save,
  ArrowLeft,
  IndianRupee,
  Clock,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
} from "lucide-react";
import type { Staff, StaffFormData } from "@/lib/types";

const defaultForm: StaffFormData = {
  name: "",
  pin: "",
  base_salary: 0,
  salary_adjustment: 0,
  shift_start_time: "10:00",
  shift_end_time: "19:00",
  grace_period_mins: 5,
  late_interval_mins: 10,
  late_penalty_per_interval: 50,
  overtime_rate_per_interval: 100,
  overtime_interval_mins: 60,
  role: "STAFF",
  team_id: null,
};

export default function StaffManagement() {
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<StaffFormData>({ ...defaultForm });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [showPin, setShowPin] = useState(false);

  const [teams, setTeams] = useState<{ id: string; name: string }[]>([]);

  const fetchStaffData = async () => {
    setLoading(true);
    try {
      const [staffRes, teamsRes] = await Promise.all([
        fetch("/api/staff"),
        fetch("/api/teams")
      ]);
      const [staffData, teamsData] = await Promise.all([
        staffRes.json(),
        teamsRes.json()
      ]);
      setStaffList(staffData);
      setTeams(teamsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaffData();
  }, []);

  const resetForm = () => {
    setForm({ ...defaultForm });
    setEditingId(null);
    setShowForm(false);
    setError("");
    setShowPin(false);
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (staff: Staff) => {
    setForm({
      name: staff.name,
      pin: "", // Don't show existing PIN
      base_salary: staff.base_salary,
      salary_adjustment: staff.salary_adjustment || 0,
      shift_start_time: staff.shift_start_time?.slice(0, 5) || "10:00",
      shift_end_time: staff.shift_end_time?.slice(0, 5) || "19:00",
      grace_period_mins: staff.grace_period_mins,
      late_interval_mins: staff.late_interval_mins,
      late_penalty_per_interval: staff.late_penalty_per_interval,
      overtime_rate_per_interval: staff.overtime_rate_per_interval,
      overtime_interval_mins: staff.overtime_interval_mins,
      role: staff.role || "STAFF",
      team_id: staff.team_id || null,
    });
    setEditingId(staff.id);
    setShowForm(true);
    setError("");
  };

  const handleSave = async () => {
    setError("");
    if (!form.name.trim()) {
      setError("Name is required.");
      return;
    }
    if (!editingId && (!form.pin || form.pin.length !== 4)) {
      setError("A 4-digit PIN is required for new staff.");
      return;
    }
    if (form.pin && form.pin.length !== 4) {
      setError("PIN must be exactly 4 digits.");
      return;
    }

    setSaving(true);
    try {
      const url = editingId ? `/api/staff/${editingId}` : "/api/staff";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          shift_start_time: form.shift_start_time + ":00",
          shift_end_time: form.shift_end_time + ":00",
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to save.");
      }

      setSuccess(editingId ? "Staff updated successfully!" : "Staff added successfully!");
      setTimeout(() => setSuccess(""), 3000);
      resetForm();
      fetchStaffData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, hard = false) => {
    try {
      const url = hard ? `/api/staff/${id}?hard=true` : `/api/staff/${id}`;
      const res = await fetch(url, { method: "DELETE" });
      if (!res.ok) throw new Error(hard ? "Failed to permanently delete." : "Failed to deactivate.");
      setSuccess(hard ? "Staff permanently deleted." : "Staff deactivated successfully.");
      setTimeout(() => setSuccess(""), 3000);
      setConfirmDelete(null);
      fetchStaffData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleReactivate = async (staff: Staff) => {
    try {
      const res = await fetch(`/api/staff/${staff.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...staff, is_active: true }),
      });
      if (!res.ok) throw new Error("Failed to reactivate.");
      setSuccess("Staff reactivated successfully.");
      setTimeout(() => setSuccess(""), 3000);
      fetchStaffData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const activeStaff = staffList.filter((s) => s.is_active);
  const inactiveStaff = staffList.filter((s) => !s.is_active);



  return (
    <div className="min-h-screen pb-24 md:pb-8">
      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-slate-900/80 border-b border-white/5">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link href="/admin" className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition active:scale-95">
              <ArrowLeft className="w-4 h-4 text-slate-400" />
            </Link>
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-blue-400" />
              <h1 className="text-lg font-bold text-white">Staff Management</h1>
            </div>
          </div>
          <button
            onClick={openAddForm}
            className="flex items-center text-xs bg-green-600 hover:bg-green-500 text-white px-3 py-2 rounded-xl transition font-medium shadow-lg shadow-green-500/20 active:scale-95"
          >
            <UserPlus className="w-3.5 h-3.5 mr-1.5" />
            Add Staff
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Alerts */}
        {success && (
          <div className="bg-green-500/10 border border-green-500/30 text-green-400 px-4 py-3 rounded-xl text-sm font-medium animate-in fade-in">
            {success}
          </div>
        )}

        {/* Add/Edit Form Modal */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="w-full max-w-lg bg-slate-900 border border-white/10 rounded-t-3xl md:rounded-3xl max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-slate-900 border-b border-white/10 px-6 py-4 flex items-center justify-between rounded-t-3xl">
                <h2 className="text-lg font-bold text-white">
                  {editingId ? "Edit Staff" : "Add New Staff"}
                </h2>
                <button onClick={resetForm} className="p-2 hover:bg-white/10 rounded-full transition">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {error && (
                  <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl text-sm">
                    {error}
                  </div>
                )}

                {/* Basic Info */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Basic Info</h3>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">Full Name</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition"
                      placeholder="e.g. Rajesh Kumar"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      4-Digit PIN {editingId && "(leave blank to keep current)"}
                    </label>
                    <div className="relative">
                      <input
                        type={showPin ? "text" : "password"}
                        value={form.pin}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "").slice(0, 4);
                          setForm({ ...form, pin: val });
                        }}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition pr-12"
                        placeholder="0000"
                        maxLength={4}
                        inputMode="numeric"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPin(!showPin)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                      >
                        {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Role and Team Configuration */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-2">
                    <Users className="w-4 h-4" />
                    <span>Role & Team assignment</span>
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Role Category</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, role: "STAFF" })}
                          className={`py-2 rounded-xl text-sm font-medium border transition ${
                            form.role === "STAFF" ? "bg-blue-500/15 text-blue-400 border-blue-500/30" : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                          }`}
                        >
                          Staff
                        </button>
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, role: "HELPER" })}
                          className={`py-2 rounded-xl text-sm font-medium border transition ${
                            form.role === "HELPER" ? "bg-amber-500/15 text-amber-400 border-amber-500/30" : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                          }`}
                        >
                          Helper
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Assigned Team (Optional)</label>
                      <select
                        value={form.team_id || ""}
                        onChange={(e) => setForm({ ...form, team_id: e.target.value || null })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-[11px] text-white focus:outline-none focus:border-blue-500/50 appearance-none transition"
                      >
                        <option value="" className="bg-slate-800 text-slate-400">No Team</option>
                        {teams.map(t => (
                          <option key={t.id} value={t.id} className="bg-slate-800 text-white">{t.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Salary */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-2">
                    <IndianRupee className="w-4 h-4" />
                    <span>Salary Configuration</span>
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Monthly Base Salary (₹)</label>
                      <input
                        type="number"
                        value={form.base_salary}
                        onChange={(e) => setForm({ ...form, base_salary: Number(e.target.value) })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition"
                        placeholder="15000"
                        min={0}
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Manual Adjustment (₹)</label>
                      <input
                        type="number"
                        value={form.salary_adjustment}
                        onChange={(e) => setForm({ ...form, salary_adjustment: Number(e.target.value) })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition"
                        placeholder="0"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 px-1">
                    Use <strong className="text-white font-medium">Manual Adjustment</strong> to add or subtract from this month's final payout (e.g., negative for advance paid, positive for mid-month starting balance).
                  </p>
                </div>

                {/* Shift Timing */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-2">
                    <Clock className="w-4 h-4" />
                    <span>Shift Timing</span>
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Shift Start</label>
                      <input
                        type="time"
                        value={form.shift_start_time}
                        onChange={(e) => setForm({ ...form, shift_start_time: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Shift End</label>
                      <input
                        type="time"
                        value={form.shift_end_time}
                        onChange={(e) => setForm({ ...form, shift_end_time: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition"
                      />
                    </div>
                  </div>
                </div>

                {/* Late Penalty */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-2">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Late Penalty Rules</span>
                  </h3>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">Grace Period (minutes)</label>
                    <input
                      type="number"
                      value={form.grace_period_mins}
                      onChange={(e) => setForm({ ...form, grace_period_mins: Number(e.target.value) })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition"
                      placeholder="5"
                      min={0}
                    />
                    <p className="text-[11px] text-slate-600 mt-1">
                      No penalty will be charged if late by less than this.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Calculation Interval (mins)</label>
                      <input
                        type="number"
                        value={form.late_interval_mins}
                        onChange={(e) => setForm({ ...form, late_interval_mins: Number(e.target.value) })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition"
                        placeholder="10"
                        min={1}
                      />
                      <p className="text-[11px] text-slate-600 mt-1">e.g. 10 = per 10 mins</p>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Penalty per Interval (₹)</label>
                      <input
                        type="number"
                        value={form.late_penalty_per_interval}
                        onChange={(e) =>
                          setForm({ ...form, late_penalty_per_interval: Number(e.target.value) })
                        }
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition"
                        placeholder="50"
                        min={0}
                      />
                      <p className="text-[11px] text-slate-600 mt-1">₹ deducted per interval late</p>
                    </div>
                  </div>
                </div>

                {/* Overtime */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Overtime</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Overtime Interval (mins)</label>
                      <input
                        type="number"
                        value={form.overtime_interval_mins}
                        onChange={(e) => setForm({ ...form, overtime_interval_mins: Number(e.target.value) })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition"
                        placeholder="60"
                        min={1}
                      />
                      <p className="text-[11px] text-slate-600 mt-1">e.g. 60 = per hour, 30 = per 30 mins</p>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">₹ per Interval</label>
                      <input
                        type="number"
                        value={form.overtime_rate_per_interval}
                        onChange={(e) => setForm({ ...form, overtime_rate_per_interval: Number(e.target.value) })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition"
                        placeholder="100"
                        min={0}
                      />
                      <p className="text-[11px] text-slate-600 mt-1">₹ paid per overtime interval</p>
                    </div>
                  </div>
                </div>

                {/* Save/Cancel Buttons */}
                <div className="flex space-x-3 pt-2">
                  <button
                    onClick={resetForm}
                    className="flex-1 bg-white/5 border border-white/10 text-slate-300 py-3 rounded-xl font-medium hover:bg-white/10 transition active:scale-[0.98]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-xl font-medium transition shadow-lg shadow-blue-500/20 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center space-x-2"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? "Saving..." : editingId ? "Update" : "Add Staff"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation */}
        {confirmDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
            <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 max-w-sm w-full text-center space-y-4">
              <div className="w-14 h-14 mx-auto bg-red-500/20 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-7 h-7 text-red-400" />
              </div>
              <h3 className="text-xl font-bold text-white">Deactivate Staff?</h3>
              <p className="text-slate-400 text-sm">
                This will hide the staff from the kiosk. Their logs will be kept. You can reactivate them later.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setConfirmDelete(null)}
                  className="flex-1 bg-white/5 border border-white/10 text-slate-300 py-2.5 rounded-xl font-medium hover:bg-white/10 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(confirmDelete)}
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white py-2.5 rounded-xl font-medium transition shadow-lg shadow-red-500/20"
                >
                  Deactivate
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Active Staff List */}
        <section>
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">
            Active Staff ({activeStaff.length})
          </h2>

          {loading ? (
            <div className="glass-panel rounded-2xl p-8 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
            </div>
          ) : activeStaff.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center space-y-3">
              <Users className="w-12 h-12 text-slate-600 mx-auto" />
              <p className="text-slate-400">No staff added yet. Click "Add Staff" to get started.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeStaff.map((staff) => (
                <div key={staff.id} className="glass-panel rounded-2xl overflow-hidden">
                  <div
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-white/5 transition"
                    onClick={() => setExpandedId(expandedId === staff.id ? null : staff.id)}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
                        {staff.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .substring(0, 2)
                          .toUpperCase()}
                      </div>
                      <div>
                        <h3 className="text-white font-semibold text-sm flex items-center">
                          {staff.name}
                          {staff.role === "HELPER" && (
                            <span className="ml-2 px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-400 text-[9px] font-bold uppercase tracking-wider">
                              Helper
                            </span>
                          )}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 flex items-center space-x-2">
                          <span>₹{staff.base_salary?.toLocaleString()}/mo</span>
                          {staff.team_id && (
                            <span className="text-[10px] text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded-md">
                              {teams.find(t => t.id === staff.team_id)?.name || "Team"}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditForm(staff);
                        }}
                        className="p-2 bg-blue-500/10 rounded-lg hover:bg-blue-500/20 transition"
                      >
                        <Pencil className="w-3.5 h-3.5 text-blue-400" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDelete(staff.id);
                        }}
                        className="p-2 bg-red-500/10 rounded-lg hover:bg-red-500/20 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-red-400" />
                      </button>
                      {expandedId === staff.id ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {/* Expanded config details */}
                  {expandedId === staff.id && (
                    <div className="px-4 pb-4 pt-1 border-t border-white/5 grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-white/5 rounded-xl p-3">
                        <span className="text-slate-500">Shift</span>
                        <p className="text-slate-200 font-medium mt-0.5">
                          {staff.shift_start_time?.slice(0, 5)} – {staff.shift_end_time?.slice(0, 5)}
                        </p>
                      </div>
                      <div className="bg-white/5 rounded-xl p-3">
                        <span className="text-slate-500">Grace Period</span>
                        <p className="text-slate-200 font-medium mt-0.5">{staff.grace_period_mins} mins</p>
                      </div>
                      <div className="bg-white/5 rounded-xl p-3">
                        <span className="text-slate-500">Late Penalty</span>
                        <p className="text-slate-200 font-medium mt-0.5">
                          ₹{staff.late_penalty_per_interval} / {staff.late_interval_mins} mins
                        </p>
                      </div>
                      <div className="bg-white/5 rounded-xl p-3">
                        <span className="text-slate-500">Overtime Rate</span>
                        <p className="text-slate-200 font-medium mt-0.5">₹{staff.overtime_rate_per_interval} / {staff.overtime_interval_mins}m</p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Inactive Staff */}
        {inactiveStaff.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">
              Inactive Staff ({inactiveStaff.length})
            </h2>
            <div className="space-y-2">
              {inactiveStaff.map((staff) => (
                <div
                  key={staff.id}
                  className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex items-center justify-between opacity-60"
                >
                  <span className="text-slate-400 text-sm">{staff.name}</span>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => {
                        if (confirm("Are you sure? This will delete all their logs and leaves forever.")) {
                          handleDelete(staff.id, true);
                        }
                      }}
                      className="text-[10px] text-red-400 bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-lg hover:bg-red-500/20 transition"
                    >
                      Delete Forever
                    </button>
                    <button
                      onClick={() => handleReactivate(staff)}
                      className="text-[10px] text-green-400 bg-green-500/10 border border-green-500/20 px-3 py-1.5 rounded-lg hover:bg-green-500/20 transition"
                    >
                      Reactivate
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>


    </div>
  );
}
