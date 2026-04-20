"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  ArrowLeft,
  BarChart3,
  IndianRupee,
  TrendingUp,
  TrendingDown,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Timer,
  Coffee,
} from "lucide-react";

type DailyBreakdown = {
  date: string;
  entryTime: string | null;
  exitTime: string | null;
  totalWorkMins: number;
  totalBreakMins: number;
  netWorkMins: number;
  lateByMins: number;
  latePenalty: number;
  overtimeMins: number;
  overtimePay: number;
  isLeave: boolean;
  leaveType: string | null;
};

type StaffReport = {
  staffId: string;
  name: string;
  daysPresent: number;
  baseSalary: number;
  salaryAdjustment: number;
  totalLatePenalty: number;
  totalOvertimePay: number;
  unpaidLeaveDays: number;
  unpaidDeduction: number;
  unusedPaidLeaves: number;
  unusedLeaveBonus: number;
  finalPayout: number;
  totalLateByMins: number;
  totalOvertimeMins: number;
  totalBreakMins: number;
  config: {
    shiftStart: string;
    shiftEnd: string;
    grace: number;
    lateInterval: number;
    latePenaltyRate: number;
    overtimeRate: number;
    overtimeInterval: number;
  };
  dailyBreakdowns: DailyBreakdown[];
};

export default function ReportsPage() {
  const [reports, setReports] = useState<StaffReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), "yyyy-MM"));
  const [selectedStaff, setSelectedStaff] = useState<string | null>(null);
  const [expandedWeek, setExpandedWeek] = useState<number | null>(null);

  const fetchPayroll = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/payroll?month=${selectedMonth}`);
      const data = await res.json();
      setReports(data.reports || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayroll();
  }, [selectedMonth]);

  const formatMins = (mins: number) => {
    if (mins === 0) return "0m";
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };

  const getWeekNumber = (dateStr: string) => {
    const d = new Date(dateStr + "T00:00:00");
    return Math.ceil(d.getDate() / 7);
  };

  const groupByWeek = (breakdowns: DailyBreakdown[]) => {
    const weeks: Map<number, DailyBreakdown[]> = new Map();
    breakdowns.forEach((day) => {
      const w = getWeekNumber(day.date);
      if (!weeks.has(w)) weeks.set(w, []);
      weeks.get(w)!.push(day);
    });
    return weeks;
  };

  const getWeekStats = (days: DailyBreakdown[]) => {
    const daysWorked = days.filter((d) => d.entryTime !== null).length;
    const totalLate = days.reduce((s, d) => s + d.lateByMins, 0);
    const totalPenalty = days.reduce((s, d) => s + d.latePenalty, 0);
    const totalOT = days.reduce((s, d) => s + d.overtimeMins, 0);
    const totalOTPay = days.reduce((s, d) => s + d.overtimePay, 0);
    const totalWork = days.reduce((s, d) => s + d.netWorkMins, 0);
    const totalBreak = days.reduce((s, d) => s + d.totalBreakMins, 0);
    const leaves = days.filter((d) => d.isLeave).length;
    return { daysWorked, totalLate, totalPenalty, totalOT, totalOTPay, totalWork, totalBreak, leaves };
  };

  const activeReport = selectedStaff ? reports.find((r) => r.staffId === selectedStaff) : null;

  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-slate-900/80 border-b border-white/5">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link href="/admin" className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition">
              <ArrowLeft className="w-4 h-4 text-slate-400" />
            </Link>
            <div className="flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-cyan-400" />
              <h1 className="text-lg font-bold text-white">Staff Reports</h1>
            </div>
          </div>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500/50 transition"
          />
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {loading ? (
          <div className="glass-panel rounded-2xl p-12 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500" />
          </div>
        ) : reports.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-slate-500 space-y-3">
            <BarChart3 className="w-12 h-12 mx-auto text-slate-600" />
            <p>No data available for this month.</p>
          </div>
        ) : !selectedStaff ? (
          /* Staff Selection Grid */
          <div>
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">
              Select a staff member to view detailed report
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reports.map((report) => (
                <button
                  key={report.staffId}
                  onClick={() => setSelectedStaff(report.staffId)}
                  className="glass-panel rounded-2xl p-5 text-left hover:bg-white/5 transition-all hover:border-cyan-500/30 hover:shadow-lg hover:shadow-cyan-500/5 active:scale-[0.98] group"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-600 to-blue-600 flex items-center justify-center text-white font-bold text-sm">
                        {report.name.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="text-white font-semibold group-hover:text-cyan-300 transition">{report.name}</h3>
                        <p className="text-xs text-slate-500">
                          {report.config.shiftStart?.slice(0, 5)} – {report.config.shiftEnd?.slice(0, 5)} · {report.daysPresent} days
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xl font-bold text-green-400">₹{report.finalPayout.toLocaleString()}</div>
                      <div className="text-[10px] text-slate-500 uppercase">Final Payout</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="bg-white/5 rounded-lg p-2">
                      <div className="text-sm font-semibold text-red-400">{formatMins(report.totalLateByMins)}</div>
                      <div className="text-[9px] text-slate-500 uppercase">Late</div>
                    </div>
                    <div className="bg-white/5 rounded-lg p-2">
                      <div className="text-sm font-semibold text-green-400">{formatMins(report.totalOvertimeMins)}</div>
                      <div className="text-[9px] text-slate-500 uppercase">Overtime</div>
                    </div>
                    <div className="bg-white/5 rounded-lg p-2">
                      <div className="text-sm font-semibold text-orange-400">{formatMins(report.totalBreakMins || 0)}</div>
                      <div className="text-[9px] text-slate-500 uppercase">Breaks</div>
                    </div>
                    <div className="bg-white/5 rounded-lg p-2">
                      <div className="text-sm font-semibold text-amber-400">{report.unpaidLeaveDays}d</div>
                      <div className="text-[9px] text-slate-500 uppercase">Unpaid</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : activeReport ? (
          /* Detailed Staff Report */
          <div className="space-y-6">
            <button
              onClick={() => { setSelectedStaff(null); setExpandedWeek(null); }}
              className="flex items-center text-slate-400 hover:text-white transition text-sm"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to all staff
            </button>

            {/* Staff Header Card */}
            <div className="glass-panel rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-600 to-blue-600 flex items-center justify-center text-white font-bold text-xl">
                    {activeReport.name.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white">{activeReport.name}</h2>
                    <p className="text-sm text-slate-400">
                      {format(new Date(selectedMonth + "-01"), "MMMM yyyy")} · Shift: {activeReport.config.shiftStart?.slice(0, 5)} – {activeReport.config.shiftEnd?.slice(0, 5)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Config Summary */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
                <div className="bg-white/5 rounded-xl p-3 text-center">
                  <span className="text-slate-500">Grace</span>
                  <p className="text-white font-medium mt-0.5">{activeReport.config.grace}m</p>
                </div>
                <div className="bg-white/5 rounded-xl p-3 text-center">
                  <span className="text-slate-500">Late Penalty</span>
                  <p className="text-white font-medium mt-0.5">₹{activeReport.config.latePenaltyRate}/{activeReport.config.lateInterval}m</p>
                </div>
                <div className="bg-white/5 rounded-xl p-3 text-center">
                  <span className="text-slate-500">OT Rate</span>
                  <p className="text-white font-medium mt-0.5">₹{activeReport.config.overtimeRate}/{activeReport.config.overtimeInterval || 60}m</p>
                </div>
                <div className="bg-white/5 rounded-xl p-3 text-center">
                  <span className="text-slate-500">Days Present</span>
                  <p className="text-white font-medium mt-0.5">{activeReport.daysPresent}</p>
                </div>
                <div className="bg-white/5 rounded-xl p-3 text-center">
                  <span className="text-slate-500">Total Breaks</span>
                  <p className="text-orange-400 font-medium mt-0.5">{formatMins(activeReport.totalBreakMins || 0)}</p>
                </div>
              </div>
            </div>

            {/* Monthly Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
              <div className="glass-panel rounded-2xl p-4 text-center">
                <IndianRupee className="w-5 h-5 mx-auto mb-2 text-slate-400" />
                <div className="text-xl font-bold text-white">₹{activeReport.baseSalary.toLocaleString()}</div>
                <div className="text-[10px] text-slate-500 mt-1">Base Salary</div>
              </div>
              
              {activeReport.salaryAdjustment !== 0 && (
                <div className="glass-panel rounded-2xl p-4 text-center">
                  <TrendingUp className={`w-5 h-5 mx-auto mb-2 ${activeReport.salaryAdjustment > 0 ? "text-cyan-400" : "text-amber-400"}`} />
                  <div className={`text-xl font-bold ${activeReport.salaryAdjustment > 0 ? "text-cyan-400" : "text-amber-400"}`}>
                    {activeReport.salaryAdjustment > 0 ? "+" : ""}
                    ₹{activeReport.salaryAdjustment.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">Adjustment</div>
                </div>
              )}

              <div className="glass-panel rounded-2xl p-4 text-center">
                <TrendingDown className="w-5 h-5 mx-auto mb-2 text-red-400" />
                <div className="text-xl font-bold text-red-400">-₹{activeReport.totalLatePenalty.toLocaleString()}</div>
                <div className="text-[10px] text-slate-500 mt-1">Late Penalty</div>
                <div className="text-[9px] text-red-400/60">{formatMins(activeReport.totalLateByMins)}</div>
              </div>

              <div className="glass-panel rounded-2xl p-4 text-center">
                <TrendingUp className="w-5 h-5 mx-auto mb-2 text-green-400" />
                <div className="text-xl font-bold text-green-400">+₹{activeReport.totalOvertimePay.toLocaleString()}</div>
                <div className="text-[10px] text-slate-500 mt-1">Overtime</div>
                <div className="text-[9px] text-green-400/60">{formatMins(activeReport.totalOvertimeMins)}</div>
              </div>

              <div className="glass-panel rounded-2xl p-4 text-center">
                <Coffee className="w-5 h-5 mx-auto mb-2 text-orange-400" />
                <div className="text-xl font-bold text-orange-400">{formatMins(activeReport.totalBreakMins || 0)}</div>
                <div className="text-[10px] text-slate-500 mt-1">Total Breaks</div>
              </div>

              <div className="glass-panel rounded-2xl p-4 text-center">
                <CalendarDays className="w-5 h-5 mx-auto mb-2 text-amber-500" />
                <div className="text-xl font-bold text-amber-500">-₹{activeReport.unpaidDeduction.toLocaleString()}</div>
                <div className="text-[10px] text-slate-500 mt-1">Unpaid LV ({activeReport.unpaidLeaveDays}d)</div>
              </div>

              {activeReport.unusedLeaveBonus > 0 && (
                <div className="glass-panel rounded-2xl p-4 text-center">
                  <TrendingUp className="w-5 h-5 mx-auto mb-2 text-indigo-400" />
                  <div className="text-xl font-bold text-indigo-400">+₹{activeReport.unusedLeaveBonus.toLocaleString()}</div>
                  <div className="text-[10px] text-slate-500 mt-1">Leave Bonus</div>
                  <div className="text-[9px] text-indigo-400/60">{activeReport.unusedPaidLeaves}d unused</div>
                </div>
              )}
            </div>

            {/* Final Payout Banner */}
            <div className="glass-panel rounded-2xl p-6 bg-gradient-to-r from-green-600/10 to-emerald-600/10 border-green-500/20">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Final Monthly Payout</h3>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Base (₹{activeReport.baseSalary.toLocaleString()}) 
                    {activeReport.salaryAdjustment !== 0 && ` ${activeReport.salaryAdjustment > 0 ? "+" : "-"} Adj (₹${Math.abs(activeReport.salaryAdjustment).toLocaleString()})`} 
                    − Late (₹{activeReport.totalLatePenalty.toLocaleString()}) 
                    − Unpaid LV (₹{activeReport.unpaidDeduction.toLocaleString()}) 
                    + OT (₹{activeReport.totalOvertimePay.toLocaleString()})
                    {activeReport.unusedLeaveBonus > 0 && ` + Bonus (₹${activeReport.unusedLeaveBonus.toLocaleString()})`}
                  </p>
                </div>
                <div className="text-4xl font-bold text-green-400">
                  ₹{activeReport.finalPayout.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Weekly Breakdown */}
            <div>
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">
                Weekly Breakdown
              </h3>
              <div className="space-y-3">
                {Array.from(groupByWeek(activeReport.dailyBreakdowns)).map(([weekNum, days]) => {
                  const stats = getWeekStats(days);
                  const isExpanded = expandedWeek === weekNum;

                  if (stats.daysWorked === 0 && stats.leaves === 0) return null;

                  return (
                    <div key={weekNum} className="glass-panel rounded-2xl overflow-hidden">
                      <button
                        onClick={() => setExpandedWeek(isExpanded ? null : weekNum)}
                        className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center">
                            <span className="text-cyan-400 font-bold text-sm">W{weekNum}</span>
                          </div>
                          <div className="text-left">
                            <h4 className="text-white font-medium text-sm">Week {weekNum}</h4>
                            <p className="text-[11px] text-slate-500">
                              {stats.daysWorked}d · {formatMins(stats.totalWork)} work · {formatMins(stats.totalBreak)} break
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          <div className="hidden md:flex items-center space-x-2 text-xs">
                            {stats.totalLate > 0 && (
                              <span className="text-red-400 bg-red-500/10 px-2 py-1 rounded-lg">
                                Late: {formatMins(stats.totalLate)} (−₹{stats.totalPenalty})
                              </span>
                            )}
                            {stats.totalOT > 0 && (
                              <span className="text-green-400 bg-green-500/10 px-2 py-1 rounded-lg">
                                OT: {formatMins(stats.totalOT)} (+₹{Math.round(stats.totalOTPay)})
                              </span>
                            )}
                            {stats.leaves > 0 && (
                              <span className="text-amber-400 bg-amber-500/10 px-2 py-1 rounded-lg">
                                {stats.leaves} leave(s)
                              </span>
                            )}
                          </div>
                          {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                        </div>
                      </button>

                      {/* Mobile inline stats */}
                      {!isExpanded && (
                        <div className="md:hidden px-4 pb-3 flex flex-wrap gap-2 text-[10px]">
                          {stats.totalLate > 0 && <span className="text-red-400 bg-red-500/10 px-2 py-0.5 rounded-lg">Late: {formatMins(stats.totalLate)} (−₹{stats.totalPenalty})</span>}
                          {stats.totalOT > 0 && <span className="text-green-400 bg-green-500/10 px-2 py-0.5 rounded-lg">OT: {formatMins(stats.totalOT)} (+₹{Math.round(stats.totalOTPay)})</span>}
                          {stats.totalBreak > 0 && <span className="text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded-lg">Break: {formatMins(stats.totalBreak)}</span>}
                        </div>
                      )}

                      {/* Expanded Daily Details */}
                      {isExpanded && (
                        <div className="border-t border-white/5">
                          {/* Week stats mobile */}
                          <div className="md:hidden p-3 flex flex-wrap gap-2 text-[10px] border-b border-white/5">
                            {stats.totalLate > 0 && <span className="text-red-400 bg-red-500/10 px-2 py-0.5 rounded-lg">Late: {formatMins(stats.totalLate)} (−₹{stats.totalPenalty})</span>}
                            {stats.totalOT > 0 && <span className="text-green-400 bg-green-500/10 px-2 py-0.5 rounded-lg">OT: {formatMins(stats.totalOT)} (+₹{Math.round(stats.totalOTPay)})</span>}
                            {stats.totalBreak > 0 && <span className="text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded-lg">Break: {formatMins(stats.totalBreak)}</span>}
                          </div>

                          {/* Table header */}
                          <div className="hidden md:grid grid-cols-8 gap-2 px-4 py-2 text-[10px] text-slate-600 uppercase border-b border-white/5 font-semibold">
                            <span>Date</span>
                            <span>Entry</span>
                            <span>Exit</span>
                            <span>Work</span>
                            <span>Break</span>
                            <span>Net</span>
                            <span>Late</span>
                            <span>OT</span>
                          </div>

                          {days
                            .filter((day) => day.entryTime || day.exitTime || day.isLeave)
                            .map((day) => (
                              <div key={day.date} className="border-b border-white/[0.03] last:border-b-0">
                                {/* Desktop table row */}
                                <div className="hidden md:grid grid-cols-8 gap-2 px-4 py-3 items-center text-xs hover:bg-white/[0.02]">
                                  <div>
                                    <span className="text-slate-300">{format(new Date(day.date + "T00:00:00"), "MMM d")}</span>
                                    <span className="text-slate-600 ml-1">{format(new Date(day.date + "T00:00:00"), "EEE")}</span>
                                  </div>
                                  {day.isLeave ? (
                                    <div className="col-span-7">
                                      <span className={`text-xs font-bold px-3 py-1 rounded-lg ${day.leaveType === "SICK" ? "text-red-400 bg-red-500/10" : day.leaveType === "PAID" ? "text-green-400 bg-green-500/10" : "text-amber-400 bg-amber-500/10"}`}>
                                        {day.leaveType} LEAVE
                                      </span>
                                    </div>
                                  ) : (
                                    <>
                                      <span className="text-slate-300">{day.entryTime || "—"}</span>
                                      <span className="text-slate-300">{day.exitTime || "—"}</span>
                                      <span className="text-slate-400">{formatMins(day.totalWorkMins)}</span>
                                      <span className="text-orange-400">{day.totalBreakMins > 0 ? formatMins(day.totalBreakMins) : "—"}</span>
                                      <span className="text-slate-200 font-medium">{formatMins(day.netWorkMins)}</span>
                                      <span>{day.lateByMins > 0 ? <span className="text-red-400">{formatMins(day.lateByMins)} (−₹{day.latePenalty})</span> : <span className="text-slate-600">—</span>}</span>
                                      <span>{day.overtimeMins > 0 ? <span className="text-green-400">{formatMins(day.overtimeMins)} (+₹{Math.round(day.overtimePay)})</span> : <span className="text-slate-600">—</span>}</span>
                                    </>
                                  )}
                                </div>

                                {/* Mobile card */}
                                <div className="md:hidden px-4 py-3 hover:bg-white/[0.02]">
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs text-slate-300 font-medium">
                                      {format(new Date(day.date + "T00:00:00"), "MMM d")}
                                      <span className="text-slate-600 ml-1">{format(new Date(day.date + "T00:00:00"), "EEE")}</span>
                                    </span>
                                    {day.isLeave ? (
                                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${day.leaveType === "SICK" ? "text-red-400 bg-red-500/10" : day.leaveType === "PAID" ? "text-green-400 bg-green-500/10" : "text-amber-400 bg-amber-500/10"}`}>{day.leaveType}</span>
                                    ) : (
                                      <span className="text-xs text-slate-300 font-medium">{formatMins(day.netWorkMins)} net</span>
                                    )}
                                  </div>
                                  {!day.isLeave && (
                                    <div className="flex flex-wrap gap-2 text-[10px]">
                                      <span className="text-slate-400"><Timer className="w-3 h-3 inline mr-0.5" />{day.entryTime || "—"}→{day.exitTime || "—"}</span>
                                      {day.totalBreakMins > 0 && <span className="text-orange-400"><Coffee className="w-3 h-3 inline mr-0.5" />{formatMins(day.totalBreakMins)}</span>}
                                      {day.lateByMins > 0 && <span className="text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded">Late {formatMins(day.lateByMins)} (−₹{day.latePenalty})</span>}
                                      {day.overtimeMins > 0 && <span className="text-green-400 bg-green-500/10 px-1.5 py-0.5 rounded">OT {formatMins(day.overtimeMins)} (+₹{Math.round(day.overtimePay)})</span>}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}

                          {days.filter((d) => d.entryTime || d.exitTime || d.isLeave).length === 0 && (
                            <p className="text-center text-slate-600 text-xs py-4">No data this week.</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
