"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  ArrowLeft,
  Activity,
  LogIn,
  LogOut,
  Coffee,
  CoffeeIcon,
  Clock,
  Camera,
  X,
  AlertTriangle,
  User,
} from "lucide-react";

type StaffMember = {
  id: string;
  name: string;
  is_active: boolean;
  shift_start_time: string;
  shift_end_time: string;
};

type LogEntry = {
  id: string;
  action: string;
  timestamp: string;
  photo_url: string;
  is_manual_override: boolean;
  override_note: string;
};

const actionConfig: Record<string, { label: string; icon: any; color: string; bg: string }> = {
  ENTRY: { label: "Entry", icon: LogIn, color: "text-green-400", bg: "bg-green-500/10 border-green-500/20" },
  BREAK_OUT: { label: "Break Out", icon: Coffee, color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" },
  BREAK_IN: { label: "Break In", icon: CoffeeIcon, color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20" },
  EXIT: { label: "Exit", icon: LogOut, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" },
};

export default function ActivityPage() {
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<string | null>(null);
  const [selectedName, setSelectedName] = useState("");
  const [logs, setLogs] = useState<Record<string, LogEntry[]>>({});
  const [loading, setLoading] = useState(true);
  const [logsLoading, setLogsLoading] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<{ url: string; action: string; time: string } | null>(null);
  const [daysBack, setDaysBack] = useState(3);

  useEffect(() => {
    async function fetchStaff() {
      try {
        const res = await fetch("/api/staff");
        const data = await res.json();
        setStaffList(data.filter((s: StaffMember) => s.is_active));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchStaff();
  }, []);

  const fetchActivity = async (staffId: string) => {
    setLogsLoading(true);
    try {
      const res = await fetch(`/api/activity?staff_id=${staffId}&days=${daysBack}`);
      const data = await res.json();
      setLogs(data.logs || {});
    } catch (err) {
      console.error(err);
    } finally {
      setLogsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedStaff) fetchActivity(selectedStaff);
  }, [selectedStaff, daysBack]);

  const selectStaff = (staff: StaffMember) => {
    setSelectedStaff(staff.id);
    setSelectedName(staff.name);
  };

  // Generate sorted dates descending
  const sortedDates = Object.keys(logs).sort((a, b) => b.localeCompare(a));

  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-slate-900/80 border-b border-white/5">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link href="/admin" className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition">
              <ArrowLeft className="w-4 h-4 text-slate-400" />
            </Link>
            <div className="flex items-center space-x-2">
              <Activity className="w-5 h-5 text-purple-400" />
              <h1 className="text-lg font-bold text-white">Daily Activity</h1>
            </div>
          </div>
          {selectedStaff && (
            <select
              value={daysBack}
              onChange={(e) => setDaysBack(Number(e.target.value))}
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500/50 transition"
            >
              <option value={1}>Today</option>
              <option value={3}>3 Days</option>
              <option value={7}>7 Days</option>
              <option value={14}>14 Days</option>
              <option value={30}>30 Days</option>
            </select>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {loading ? (
          <div className="glass-panel rounded-2xl p-12 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500" />
          </div>
        ) : !selectedStaff ? (
          /* Staff Selection */
          <div>
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">
              Select staff to view daily activity
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {staffList.map((staff) => (
                <button
                  key={staff.id}
                  onClick={() => selectStaff(staff)}
                  className="glass-panel rounded-2xl p-5 text-center hover:bg-white/5 transition group active:scale-[0.98]"
                >
                  <div className="w-14 h-14 rounded-full mx-auto mb-3 bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-white font-bold group-hover:scale-110 transition-transform">
                    {staff.name.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase()}
                  </div>
                  <h3 className="text-white font-medium text-sm">{staff.name}</h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Shift: {staff.shift_start_time?.slice(0, 5)} – {staff.shift_end_time?.slice(0, 5)}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Activity Logs */
          <div className="space-y-6">
            <button
              onClick={() => { setSelectedStaff(null); setLogs({}); }}
              className="flex items-center text-slate-400 hover:text-white transition text-sm"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to all staff
            </button>

            {/* Staff Header */}
            <div className="glass-panel rounded-2xl p-5 flex items-center space-x-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-white font-bold">
                {selectedName.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase()}
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">{selectedName}</h2>
                <p className="text-xs text-slate-500">Last {daysBack} day(s) activity log</p>
              </div>
            </div>

            {logsLoading ? (
              <div className="glass-panel rounded-2xl p-12 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500" />
              </div>
            ) : sortedDates.length === 0 ? (
              <div className="glass-panel rounded-2xl p-8 text-center text-slate-500 space-y-3">
                <AlertTriangle className="w-10 h-10 mx-auto text-slate-600" />
                <p>No activity found for the last {daysBack} days.</p>
              </div>
            ) : (
              sortedDates.map((dateStr) => {
                const dayLogs = logs[dateStr];
                const isToday = dateStr === new Date().toLocaleDateString("en-CA");

                return (
                  <div key={dateStr} className="glass-panel rounded-2xl overflow-hidden">
                    {/* Day Header */}
                    <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isToday ? "bg-purple-500/20" : "bg-white/5"}`}>
                          <Clock className={`w-5 h-5 ${isToday ? "text-purple-400" : "text-slate-400"}`} />
                        </div>
                        <div>
                          <h3 className="text-white font-semibold text-sm">
                            {isToday ? "Today" : format(new Date(dateStr + "T00:00:00"), "EEEE")}
                          </h3>
                          <p className="text-xs text-slate-500">{format(new Date(dateStr + "T00:00:00"), "MMMM d, yyyy")}</p>
                        </div>
                      </div>
                      <span className="text-xs text-slate-500">{dayLogs.length} event(s)</span>
                    </div>

                    {/* Timeline */}
                    <div className="relative px-5 py-4">
                      {/* Vertical line */}
                      <div className="absolute left-[39px] top-4 bottom-4 w-px bg-white/5" />

                      <div className="space-y-0">
                        {dayLogs.map((log, idx) => {
                          const cfg = actionConfig[log.action] || actionConfig.ENTRY;
                          const Icon = cfg.icon;
                          const time = format(new Date(log.timestamp), "hh:mm:ss a");

                          return (
                            <div key={log.id} className="flex items-start space-x-4 py-3 group relative">
                              {/* Timeline dot */}
                              <div className={`w-8 h-8 rounded-full border flex items-center justify-center flex-shrink-0 z-10 bg-slate-900 ${cfg.bg}`}>
                                <Icon className={`w-4 h-4 ${cfg.color}`} />
                              </div>

                              {/* Content */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-2">
                                    <span className={`font-semibold text-sm ${cfg.color}`}>{cfg.label}</span>
                                    {log.is_manual_override && (
                                      <span className="text-[9px] bg-purple-500/20 text-purple-400 px-1.5 py-0.5 rounded-full border border-purple-500/30">
                                        OVERRIDE
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-xs text-slate-500 font-mono">{time}</span>
                                </div>

                                {log.override_note && log.is_manual_override && (
                                  <p className="text-[11px] text-slate-500 mt-1 italic">"{log.override_note}"</p>
                                )}

                                {/* Photo thumbnail */}
                                {log.photo_url && log.photo_url !== "" && (
                                  <button
                                    onClick={() => setPhotoPreview({ url: log.photo_url, action: cfg.label, time })}
                                    className="mt-2 w-12 h-12 rounded-lg overflow-hidden border border-white/10 hover:ring-2 hover:ring-purple-500/50 transition-all"
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={log.photo_url} alt="Audit" className="w-full h-full object-cover" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </main>

      {/* Photo Preview Modal */}
      {photoPreview && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm px-4" onClick={() => setPhotoPreview(null)}>
          <div className="relative max-w-lg w-full bg-slate-900 border border-white/10 rounded-3xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-3 flex items-center justify-between border-b border-white/10">
              <div>
                <h3 className="text-white font-semibold text-sm">{selectedName} — {photoPreview.action}</h3>
                <p className="text-xs text-slate-500">{photoPreview.time}</p>
              </div>
              <button onClick={() => setPhotoPreview(null)} className="p-2 hover:bg-white/10 rounded-full transition">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoPreview.url} alt="Audit photo" className="w-full h-auto max-h-[70vh] object-contain bg-black" />
          </div>
        </div>
      )}
    </div>
  );
}
