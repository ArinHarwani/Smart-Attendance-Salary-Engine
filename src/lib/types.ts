// Shared types for the FEVER system

export type Team = {
  id: string;
  name: string;
  created_at: string;
};

export type Staff = {
  id: string;
  name: string;
  pin_hash: string;
  base_salary: number;
  salary_adjustment: number;
  role: 'STAFF' | 'HELPER';
  team_id: string | null;
  shift_start_time: string; // HH:MM:SS format
  shift_end_time: string;
  grace_period_mins: number;
  late_interval_mins: number;
  late_penalty_per_interval: number;
  overtime_rate_per_interval: number;
  overtime_interval_mins: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type AttendanceLog = {
  id: string;
  staff_id: string;
  action: 'ENTRY' | 'BREAK_OUT' | 'BREAK_IN' | 'EXIT';
  timestamp: string;
  photo_url: string;
  is_manual_override: boolean;
  override_note: string;
  created_at: string;
};

export type Leave = {
  id: string;
  staff_id: string;
  date: string;
  leave_type: 'SICK' | 'PAID' | 'UNPAID';
  note: string;
  created_at: string;
};

export type StaffFormData = {
  name: string;
  pin: string;
  base_salary: number;
  salary_adjustment: number;
  role: 'STAFF' | 'HELPER';
  team_id: string | null;
  shift_start_time: string;
  shift_end_time: string;
  grace_period_mins: number;
  late_interval_mins: number;
  late_penalty_per_interval: number;
  overtime_rate_per_interval: number;
  overtime_interval_mins: number;
};
