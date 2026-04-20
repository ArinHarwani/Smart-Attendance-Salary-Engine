"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  BarChart3,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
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
  totalLatePenalty: number;
  totalOvertimePay: number;
  unpaidLeaveDays: number;
  unpaidDeduction: number;
  finalPayout: number;
  totalLateByMins: number;
  totalOvertimeMins: number;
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

export default function PayrollPage() {
  const [reports, setReports] = useState<StaffReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), "yyyy-MM"));
  const [expandedStaff, setExpandedStaff] = useState<string | null>(null);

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
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    return `${h}h ${m}m`;
  };



  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-slate-900/80 border-b border-white/5">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link href="/admin" className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition">
              <ArrowLeft className="w-4 h-4 text-slate-400" />
            </Link>
            <div className="flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-green-400" />
              <h1 className="text-lg font-bold text-white">Payroll Reports</h1>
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

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {loading ? (
          <div className="glass-panel rounded-2xl p-12 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500" />
          </div>
        ) : reports.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-slate-500">
            <BarChart3 className="w-10 h-10 mx-auto mb-3 text-slate-600" />
            <p>No payroll data available. Add staff and their attendance logs to generate reports.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reports.map((report) => (
              <div key={report.staffId} className="glass-panel rounded-2xl overflow-hidden">
                {/* Summary Header */}
                <div
                  className="p-5 cursor-pointer hover:bg-white/5 transition"
                  onClick={() =>
                    setExpandedStaff(expandedStaff === report.staffId ? null : report.staffId)
                  }
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-600 to-emerald-600 flex items-center justify-center text-white font-bold text-sm">
                        {report.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .substring(0, 2)
                          .toUpperCase()}
                      </div>
                      <div>
                        <h3 className="text-white font-semibold">{report.name}</h3>
                        <p className="text-xs text-slate-500">
                          {report.config.shiftStart?.slice(0, 5)} – {report.config.shiftEnd?.slice(0, 5)} ·{" "}
                          {report.daysPresent} days present
                        </p>
                      </div>
                    </div>
                    <div className="text-right flex items-center space-x-3">
                      <div>
                        <div className="text-xl font-bold text-green-400">
                          ₹{report.finalPayout.toLocaleString()}
                        </div>
                        <div className="text-[10px] text-slate-500 uppercase">Final Payout</div>
                      </div>
                      {expandedStaff === report.staffId ? (
                        <ChevronUp className="w-5 h-5 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {/* Quick Stats */}
                  <div className="grid grid-cols-4 gap-2">
                    <div className="bg-white/5 rounded-xl p-3 text-center">
                      <div className="text-sm font-bold text-white">₹{report.baseSalary.toLocaleString()}</div>
                      <div className="text-[10px] text-slate-500">Base</div>
                    </div>
                    <div className="bg-red-500/5 rounded-xl p-3 text-center">
                      <div className="text-sm font-bold text-red-400">
                        -₹{report.totalLatePenalty.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-slate-500">Late Cuts</div>
                    </div>
                    <div className="bg-green-500/5 rounded-xl p-3 text-center">
                      <div className="text-sm font-bold text-green-400">
                        +₹{report.totalOvertimePay.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-slate-500">Overtime</div>
                    </div>
                    <div className="bg-amber-500/5 rounded-xl p-3 text-center">
                      <div className="text-sm font-bold text-amber-400">
                        -₹{report.unpaidDeduction.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-slate-500">Unpaid LV</div>
                    </div>
                  </div>
                </div>

                {/* Expanded Daily Breakdown */}
                {expandedStaff === report.staffId && (
                  <div className="border-t border-white/5 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">
                        Daily Breakdown
                      </h4>
                      <div className="text-[10px] text-slate-600">
                        Grace: {report.config.grace}m · Penalty: ₹{report.config.latePenaltyRate}/
                        {report.config.lateInterval}m · OT: ₹{report.config.overtimeRate}/{report.config.overtimeInterval}m
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-slate-500 border-b border-white/5">
                            <th className="text-left py-2 px-2">Date</th>
                            <th className="text-center py-2 px-2">In</th>
                            <th className="text-center py-2 px-2">Out</th>
                            <th className="text-center py-2 px-2">Work</th>
                            <th className="text-center py-2 px-2">Break</th>
                            <th className="text-center py-2 px-2">Late</th>
                            <th className="text-right py-2 px-2">Penalty</th>
                            <th className="text-center py-2 px-2">OT</th>
                            <th className="text-right py-2 px-2">OT Pay</th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.dailyBreakdowns
                            .filter(
                              (day) => day.entryTime || day.exitTime || day.isLeave
                            )
                            .map((day) => (
                              <tr
                                key={day.date}
                                className="border-b border-white/[0.03] hover:bg-white/[0.02]"
                              >
                                <td className="py-2 px-2 text-slate-300 font-medium">
                                  {format(new Date(day.date + "T00:00:00"), "MMM d")}
                                  <span className="text-slate-600 ml-1">
                                    {format(new Date(day.date + "T00:00:00"), "EEE")}
                                  </span>
                                </td>
                                {day.isLeave ? (
                                  <td
                                    colSpan={8}
                                    className={`py-2 px-2 text-center font-medium ${
                                      day.leaveType === "SICK"
                                        ? "text-red-400"
                                        : day.leaveType === "PAID"
                                        ? "text-green-400"
                                        : "text-amber-400"
                                    }`}
                                  >
                                    {day.leaveType} LEAVE
                                  </td>
                                ) : (
                                  <>
                                    <td className="py-2 px-2 text-center text-slate-300">
                                      {day.entryTime || "—"}
                                    </td>
                                    <td className="py-2 px-2 text-center text-slate-300">
                                      {day.exitTime || "—"}
                                    </td>
                                    <td className="py-2 px-2 text-center text-slate-400">
                                      {day.netWorkMins > 0 ? formatMins(day.netWorkMins) : "—"}
                                    </td>
                                    <td className="py-2 px-2 text-center text-slate-500">
                                      {day.totalBreakMins > 0 ? formatMins(day.totalBreakMins) : "—"}
                                    </td>
                                    <td
                                      className={`py-2 px-2 text-center ${
                                        day.lateByMins > 0 ? "text-red-400" : "text-slate-600"
                                      }`}
                                    >
                                      {day.lateByMins > 0 ? formatMins(day.lateByMins) : "—"}
                                    </td>
                                    <td
                                      className={`py-2 px-2 text-right ${
                                        day.latePenalty > 0 ? "text-red-400 font-medium" : "text-slate-600"
                                      }`}
                                    >
                                      {day.latePenalty > 0 ? `-₹${day.latePenalty}` : "—"}
                                    </td>
                                    <td
                                      className={`py-2 px-2 text-center ${
                                        day.overtimeMins > 0 ? "text-green-400" : "text-slate-600"
                                      }`}
                                    >
                                      {day.overtimeMins > 0 ? formatMins(day.overtimeMins) : "—"}
                                    </td>
                                    <td
                                      className={`py-2 px-2 text-right ${
                                        day.overtimePay > 0 ? "text-green-400 font-medium" : "text-slate-600"
                                      }`}
                                    >
                                      {day.overtimePay > 0
                                        ? `+₹${Math.round(day.overtimePay)}`
                                        : "—"}
                                    </td>
                                  </>
                                )}
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>

                    {report.dailyBreakdowns.filter(
                      (d) => d.entryTime || d.exitTime || d.isLeave
                    ).length === 0 && (
                      <p className="text-center text-slate-600 text-sm py-4">
                        No attendance data for this month.
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>


    </div>
  );
}
