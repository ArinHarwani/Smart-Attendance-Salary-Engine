"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  ShieldCheck,
  RefreshCw,
  LogIn,
  Users,
  Clock,
  X,
  Camera,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Staff, AttendanceLog } from "@/lib/types";

type StaffWithLog = Staff & { lastLog?: AttendanceLog };

export default function AdminDashboard() {
  const [loggedStaff, setLoggedStaff] = useState<StaffWithLog[]>([]);
  const [loggedHelpers, setLoggedHelpers] = useState<StaffWithLog[]>([]);
  const [missingStaff, setMissingStaff] = useState<Staff[]>([]);
  const [missingHelpers, setMissingHelpers] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [photoPreview, setPhotoPreview] = useState<{ url: string; name: string; time: string } | null>(null);

  // Live clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const staffRes = await fetch("/api/staff");
      const staffList: Staff[] = await staffRes.json();
      const activeStaff = staffList.filter((s) => s.is_active);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const { data: logsData, error: logsErr } = await supabase
        .from("attendance_logs")
        .select("*")
        .gte("timestamp", today.toISOString())
        .order("timestamp", { ascending: false });

      if (logsErr) throw logsErr;

      const logs: AttendanceLog[] = logsData || [];

      const latestMap = new Map<string, AttendanceLog>();
      logs.forEach((log) => {
        if (!latestMap.has(log.staff_id)) latestMap.set(log.staff_id, log);
      });

      const lStaff: StaffWithLog[] = [];
      const lHelpers: StaffWithLog[] = [];
      const mStaff: Staff[] = [];
      const mHelpers: Staff[] = [];

      activeStaff.forEach((staff) => {
        const last = latestMap.get(staff.id);
        const isHelper = staff.role === 'HELPER';
        
        if (last) {
          if (isHelper) lHelpers.push({ ...staff, lastLog: last });
          else lStaff.push({ ...staff, lastLog: last });
        } else {
          if (isHelper) mHelpers.push(staff);
          else mStaff.push(staff);
        }
      });

      setLoggedStaff(lStaff);
      setLoggedHelpers(lHelpers);
      setMissingStaff(mStaff);
      setMissingHelpers(mHelpers);
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 60000);
    return () => clearInterval(interval);
  }, []);

  const getActionStyle = (action: string) => {
    switch (action) {
      case "ENTRY":
        return "text-green-400 bg-green-500/15 border-green-500/30";
      case "BREAK_OUT":
        return "text-amber-400 bg-amber-500/15 border-amber-500/30";
      case "BREAK_IN":
        return "text-blue-400 bg-blue-500/15 border-blue-500/30";
      case "EXIT":
        return "text-red-400 bg-red-500/15 border-red-500/30";
      default:
        return "text-slate-400 bg-slate-500/15 border-slate-500/30";
    }
  };

  const getActionDot = (action: string) => {
    switch (action) {
      case "ENTRY":
        return "bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.6)]";
      case "BREAK_OUT":
        return "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]";
      case "BREAK_IN":
        return "bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.6)]";
      case "EXIT":
        return "bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.6)]";
      default:
        return "bg-slate-400";
    }
  };

  const renderLoggedItem = (staff: StaffWithLog) => (
    <div
      key={staff.id}
      className="glass-panel rounded-2xl p-4 flex items-center space-x-4"
    >
      <div
        className={`w-12 h-12 rounded-xl overflow-hidden bg-slate-800 border border-white/10 flex-shrink-0 ${
          staff.lastLog?.photo_url && staff.lastLog.photo_url !== ""
            ? "cursor-pointer hover:ring-2 hover:ring-blue-500/50 transition-all"
            : ""
        }`}
        onClick={() => {
          if (staff.lastLog?.photo_url && staff.lastLog.photo_url !== "") {
            setPhotoPreview({
              url: staff.lastLog.photo_url,
              name: staff.name,
              time: format(new Date(staff.lastLog.timestamp), "h:mm a"),
            });
          }
        }}
      >
        {staff.lastLog?.photo_url && staff.lastLog.photo_url !== "" ? (
          <img
            src={staff.lastLog.photo_url}
            alt={staff.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-700 to-slate-800 text-white font-bold text-sm">
            {staff.name.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase()}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <h3 className="text-white font-semibold text-sm truncate">{staff.name}</h3>
        {staff.lastLog && (
          <div className="flex items-center space-x-2 mt-1.5 flex-wrap">
            <div className={`w-2 h-2 rounded-full ${getActionDot(staff.lastLog.action)}`} />
            <span
              className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${getActionStyle(
                staff.lastLog.action
              )}`}
            >
              {staff.lastLog.action.replace("_", " ")}
            </span>
            <span className="text-[11px] text-slate-500">
              {format(new Date(staff.lastLog.timestamp), "h:mm a")}
            </span>
            {staff.lastLog.photo_url && staff.lastLog.photo_url !== "" && (
              <Camera className="w-3 h-3 text-blue-400/50" />
            )}
            {staff.lastLog.is_manual_override && (
              <span className="text-[9px] bg-purple-500/20 text-purple-400 px-1.5 py-0.5 rounded-full border border-purple-500/30">
                OVERRIDE
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );

  const renderMissingItem = (staff: Staff) => (
    <div
      key={staff.id}
      className="glass-panel rounded-2xl p-4 flex items-center justify-between"
    >
      <div className="flex items-center space-x-3">
        <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-500 text-xs font-bold">
          {staff.name.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase()}
        </div>
        <span className="text-slate-300 text-sm font-medium">{staff.name}</span>
      </div>
      <Link
        href={`/admin/override?staff_id=${staff.id}&name=${encodeURIComponent(staff.name)}`}
        className="text-[10px] text-purple-400 bg-purple-500/10 border border-purple-500/20 px-3 py-1.5 rounded-lg hover:bg-purple-500/20 transition flex items-center space-x-1"
      >
        <LogIn className="w-3 h-3" />
        <span>Override</span>
      </Link>
    </div>
  );

  return (
    <div className="min-h-screen pb-24 md:pb-8">
      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-slate-900/80 border-b border-white/5">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-500/20 rounded-xl md:hidden">
              <ShieldCheck className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">Dashboard</h1>
              <p className="text-xs text-slate-500">
                {format(currentTime, "EEE, MMM d")} · {format(currentTime, "h:mm:ss a")}
              </p>
            </div>
          </div>
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="flex items-center text-xs bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 rounded-xl transition font-medium shadow-lg shadow-blue-500/20 disabled:opacity-50 active:scale-95"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3">
          <div className="glass-panel rounded-2xl p-4 text-center border border-blue-500/10">
            <div className="text-2xl font-bold text-green-400">{loggedStaff.length + loggedHelpers.length}</div>
            <div className="text-xs text-slate-400 mt-1">Logged In</div>
          </div>
          <div className="glass-panel rounded-2xl p-4 text-center border border-amber-500/10">
            <div className="text-2xl font-bold text-slate-400">{missingStaff.length + missingHelpers.length}</div>
            <div className="text-xs text-slate-400 mt-1">Absent</div>
          </div>
          <div className="glass-panel rounded-2xl p-4 text-center">
            <div className="text-2xl font-bold text-blue-400">{loggedStaff.length + loggedHelpers.length + missingStaff.length + missingHelpers.length}</div>
            <div className="text-xs text-slate-400 mt-1">Total</div>
          </div>
        </div>

        {/* Logged In Today: Staff */}
        <section>
          <div className="flex items-center space-x-2 mb-4">
            <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
            <h2 className="text-lg font-bold text-white">Logged In Today (Staff)</h2>
          </div>

          {loading && loggedStaff.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
            </div>
          ) : loggedStaff.length === 0 ? (
            <div className="glass-panel rounded-2xl p-6 text-center text-slate-500 text-sm">
              No staff logged in yet today.
            </div>
          ) : (
            <div className="space-y-3">
              {loggedStaff.map((staff) => renderLoggedItem(staff))}
            </div>
          )}
        </section>

        {/* Logged In Today: Helpers */}
        <section>
          <div className="flex items-center space-x-2 mb-4">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
            <h2 className="text-lg font-bold text-white">Logged In Today (Helpers)</h2>
          </div>

          {loading && loggedHelpers.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
            </div>
          ) : loggedHelpers.length === 0 ? (
            <div className="glass-panel rounded-2xl p-6 text-center text-slate-500 text-sm">
              No helpers logged in yet today.
            </div>
          ) : (
            <div className="space-y-3">
              {loggedHelpers.map((staff) => renderLoggedItem(staff))}
            </div>
          )}
        </section>

        {/* Yet to Log In: Staff */}
        <section>
          <div className="flex items-center space-x-2 mb-4">
            <div className="w-2.5 h-2.5 rounded-full bg-slate-600" />
            <h2 className="text-lg font-bold text-white">Yet to Log In (Staff)</h2>
          </div>

          {missingStaff.length === 0 ? (
            <div className="glass-panel rounded-2xl p-6 text-center text-green-400 text-sm">
              🎉 All staff are logged in!
            </div>
          ) : (
            <div className="space-y-2">
              {missingStaff.map((staff) => renderMissingItem(staff))}
            </div>
          )}
        </section>

        {/* Yet to Log In: Helpers */}
        <section>
          <div className="flex items-center space-x-2 mb-4">
            <div className="w-2.5 h-2.5 rounded-full bg-slate-600" />
            <h2 className="text-lg font-bold text-white">Yet to Log In (Helpers)</h2>
          </div>

          {missingHelpers.length === 0 ? (
            <div className="glass-panel rounded-2xl p-6 text-center text-green-400 text-sm">
              🎉 All helpers are logged in!
            </div>
          ) : (
            <div className="space-y-2">
              {missingHelpers.map((staff) => renderMissingItem(staff))}
            </div>
          )}
        </section>
      </main>

      {/* Photo Preview Modal */}
      {photoPreview && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm px-4"
          onClick={() => setPhotoPreview(null)}
        >
          <div
            className="relative max-w-lg w-full bg-slate-900 border border-white/10 rounded-3xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 flex items-center justify-between border-b border-white/10">
              <div>
                <h3 className="text-white font-semibold text-sm">{photoPreview.name}</h3>
                <p className="text-xs text-slate-500">Audit photo · {photoPreview.time}</p>
              </div>
              <button
                onClick={() => setPhotoPreview(null)}
                className="p-2 hover:bg-white/10 rounded-full transition"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoPreview.url}
              alt={`Audit photo of ${photoPreview.name}`}
              className="w-full h-auto max-h-[70vh] object-contain bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}
