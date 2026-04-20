import { NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabaseServer';
import { differenceInMinutes, parseISO, format } from 'date-fns';

type LogEntry = {
  id: string;
  staff_id: string;
  action: string;
  timestamp: string;
  is_manual_override: boolean;
};

type StaffConfig = {
  id: string;
  name: string;
  base_salary: number;
  salary_adjustment: number;
  shift_start_time: string;
  shift_end_time: string;
  grace_period_mins: number;
  late_interval_mins: number;
  late_penalty_per_interval: number;
  overtime_rate_per_interval: number;
  overtime_interval_mins: number;
};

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

function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const month = searchParams.get('month') || format(new Date(), 'yyyy-MM');
    const staffId = searchParams.get('staff_id'); // optional filter

    const supabase = getSupabaseServer();

    // 1. Get staff configs
    let staffQuery = supabase.from('staff').select('*');
    if (staffId) staffQuery = staffQuery.eq('id', staffId);
    const { data: staffList, error: staffErr } = await staffQuery;
    if (staffErr) throw staffErr;
    if (!staffList || staffList.length === 0) {
      return NextResponse.json({ month, reports: [] });
    }

    // 2. Get all logs for the month
    const [year, mon] = month.split('-').map(Number);
    const startDate = new Date(year, mon - 1, 1);
    const endDate = new Date(year, mon, 0, 23, 59, 59);

    const { data: logs, error: logsErr } = await supabase
      .from('attendance_logs')
      .select('*')
      .gte('timestamp', startDate.toISOString())
      .lte('timestamp', endDate.toISOString())
      .order('timestamp', { ascending: true });
    if (logsErr) throw logsErr;

    // 3. Get leaves for the month
    const startDateStr = format(startDate, 'yyyy-MM-dd');
    const endDateStr = format(endDate, 'yyyy-MM-dd');
    const { data: leaves, error: leavesErr } = await supabase
      .from('leaves')
      .select('*')
      .gte('date', startDateStr)
      .lte('date', endDateStr);
    if (leavesErr) throw leavesErr;

    // 4. Process each staff member
    const reports = staffList.map((staff: StaffConfig) => {
      const staffLogs = (logs || []).filter((l: LogEntry) => l.staff_id === staff.id);
      const staffLeaves = (leaves || []).filter((l: any) => l.staff_id === staff.id);

      // Group logs by day
      const logsByDay = new Map<string, LogEntry[]>();
      staffLogs.forEach((log: LogEntry) => {
        const day = format(parseISO(log.timestamp), 'yyyy-MM-dd');
        if (!logsByDay.has(day)) logsByDay.set(day, []);
        logsByDay.get(day)!.push(log);
      });

      // Create leave lookup
      const leaveLookup = new Map<string, string>();
      staffLeaves.forEach((l: any) => leaveLookup.set(l.date, l.leave_type));

      const shiftStartMins = timeToMinutes(staff.shift_start_time);
      const shiftEndMins = timeToMinutes(staff.shift_end_time);
      const expectedShiftDurationMins = shiftEndMins - shiftStartMins;

      // Use customizable overtime interval (default 60 mins = per hour)
      const otIntervalMins = staff.overtime_interval_mins || 60;
      const otRatePerInterval = staff.overtime_rate_per_interval || 0;

      let totalLatePenalty = 0;
      let totalOvertimePay = 0;
      let daysPresent = 0;
      let totalLateByMins = 0;
      let totalOvertimeMins = 0;
      let totalBreakMinsAll = 0;
      const dailyBreakdowns: DailyBreakdown[] = [];

      // Iterate over every day in the month
      const daysInMonth = endDate.getDate();
      for (let d = 1; d <= daysInMonth; d++) {
        const dayStr = format(new Date(year, mon - 1, d), 'yyyy-MM-dd');
        const isLeave = leaveLookup.has(dayStr);
        const leaveType = leaveLookup.get(dayStr) || null;

        if (isLeave) {
          dailyBreakdowns.push({
            date: dayStr,
            entryTime: null,
            exitTime: null,
            totalWorkMins: 0,
            totalBreakMins: 0,
            netWorkMins: 0,
            lateByMins: 0,
            latePenalty: 0,
            overtimeMins: 0,
            overtimePay: 0,
            isLeave: true,
            leaveType,
          });
          continue;
        }

        const dailyLogs = logsByDay.get(dayStr) || [];
        if (dailyLogs.length === 0) {
          dailyBreakdowns.push({
            date: dayStr,
            entryTime: null,
            exitTime: null,
            totalWorkMins: 0,
            totalBreakMins: 0,
            netWorkMins: 0,
            lateByMins: 0,
            latePenalty: 0,
            overtimeMins: 0,
            overtimePay: 0,
            isLeave: false,
            leaveType: null,
          });
          continue;
        }

        // Only count as present if there's an actual ENTRY
        const firstEntry = dailyLogs.find(l => l.action === 'ENTRY');
        if (!firstEntry) {
          // Logs exist but no ENTRY — ignore (broken data like break without entry)
          dailyBreakdowns.push({
            date: dayStr,
            entryTime: null,
            exitTime: null,
            totalWorkMins: 0,
            totalBreakMins: 0,
            netWorkMins: 0,
            lateByMins: 0,
            latePenalty: 0,
            overtimeMins: 0,
            overtimePay: 0,
            isLeave: false,
            leaveType: null,
          });
          continue;
        }

        daysPresent++;

        const lastExit = [...dailyLogs].reverse().find(l => l.action === 'EXIT');

        const entryTime = parseISO(firstEntry.timestamp);
        const exitTime = lastExit ? parseISO(lastExit.timestamp) : null;

        // Calculate total work minutes (ENTRY to EXIT)
        let totalWorkMins = 0;
        if (exitTime) {
          totalWorkMins = Math.max(0, differenceInMinutes(exitTime, entryTime));
        }

        // Calculate total break minutes (BREAK_OUT to BREAK_IN pairs)
        let totalBreakMins = 0;
        let breakOutTime: Date | null = null;
        for (const log of dailyLogs) {
          if (log.action === 'BREAK_OUT') {
            breakOutTime = parseISO(log.timestamp);
          } else if (log.action === 'BREAK_IN' && breakOutTime) {
            totalBreakMins += differenceInMinutes(parseISO(log.timestamp), breakOutTime);
            breakOutTime = null;
          }
        }

        const netWorkMins = Math.max(0, totalWorkMins - totalBreakMins);

        // Late calculation — compare actual entry time against shift start
        let lateByMins = 0;
        let latePenalty = 0;
        const entryMins = entryTime.getHours() * 60 + entryTime.getMinutes();
        lateByMins = Math.max(0, entryMins - shiftStartMins);

        if (lateByMins > staff.grace_period_mins) {
          // Penalty: round up total late minutes to intervals
          const intervals = Math.ceil(lateByMins / staff.late_interval_mins);
          latePenalty = intervals * staff.late_penalty_per_interval;
        } else {
          lateByMins = 0; // Within grace, show as "on time"
        }

        // Overtime calculation — if net work exceeds expected shift duration
        let overtimeMins = 0;
        let overtimePay = 0;
        if (netWorkMins > expectedShiftDurationMins) {
          overtimeMins = netWorkMins - expectedShiftDurationMins;
          // Calculate pay based on customizable interval
          const otIntervals = Math.floor(overtimeMins / otIntervalMins);
          overtimePay = otIntervals * otRatePerInterval;
        }

        totalLatePenalty += latePenalty;
        totalOvertimePay += overtimePay;
        totalLateByMins += lateByMins;
        totalOvertimeMins += overtimeMins;
        totalBreakMinsAll += totalBreakMins;

        dailyBreakdowns.push({
          date: dayStr,
          entryTime: format(entryTime, 'HH:mm'),
          exitTime: exitTime ? format(exitTime, 'HH:mm') : null,
          totalWorkMins,
          totalBreakMins,
          netWorkMins,
          lateByMins,
          latePenalty,
          overtimeMins,
          overtimePay,
          isLeave: false,
          leaveType: null,
        });
      }

      // Precise Leave Math (based on 2 allowed paid leaves)
      const unpaidLeaveDays = staffLeaves.filter((l: any) => l.leave_type === 'UNPAID').length;
      const paidLeaveDays = staffLeaves.filter((l: any) => l.leave_type === 'PAID').length;

      // Deduction Rate: total salary / (days based minus the 2 paid leaves)
      const deductionRate = staff.base_salary / Math.max(1, daysInMonth - 2);
      const unpaidDeduction = Math.round(unpaidLeaveDays * deductionRate);

      // Unused paid leave bonus: if no paid leaves were taken, they get wage of those extra 2 days
      const unusedPaidLeaves = Math.max(0, 2 - paidLeaveDays);
      const bonusRate = staff.base_salary / daysInMonth;
      const unusedLeaveBonus = Math.round(unusedPaidLeaves * bonusRate);

      // Final payout calculation
      const base = staff.base_salary;
      const adjustment = staff.salary_adjustment || 0;
      const finalPayout = Math.round(base + adjustment - totalLatePenalty - unpaidDeduction + unusedLeaveBonus + totalOvertimePay);

      return {
        staffId: staff.id,
        name: staff.name,
        daysPresent,
        baseSalary: base,
        salaryAdjustment: adjustment,
        totalLatePenalty: Math.round(totalLatePenalty),
        totalOvertimePay: Math.round(totalOvertimePay),
        unpaidLeaveDays,
        unpaidDeduction,
        unusedPaidLeaves,
        unusedLeaveBonus,
        finalPayout,
        totalLateByMins,
        totalOvertimeMins,
        totalBreakMins: totalBreakMinsAll,
        config: {
          shiftStart: staff.shift_start_time,
          shiftEnd: staff.shift_end_time,
          grace: staff.grace_period_mins,
          lateInterval: staff.late_interval_mins,
          latePenaltyRate: staff.late_penalty_per_interval,
          overtimeRate: staff.overtime_rate_per_interval,
          overtimeInterval: staff.overtime_interval_mins,
        },
        dailyBreakdowns,
      };
    });

    return NextResponse.json({ month, reports });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
