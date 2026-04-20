-- FEVER Staff Attendance & Payroll System
-- MIGRATION v2 & v3 & v4

-- MIGRATION v2: Run this after the initial schema or migrate.sql
-- This replaces overtime_rate_per_hour with customizable overtime interval

-- Add new overtime columns
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS overtime_rate_per_interval NUMERIC NOT NULL DEFAULT 100;
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS overtime_interval_mins INTEGER NOT NULL DEFAULT 60;

-- Copy existing overtime_rate_per_hour data to overtime_rate_per_interval if it exists
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='staff' AND column_name='overtime_rate_per_hour') THEN
    UPDATE public.staff SET overtime_rate_per_interval = overtime_rate_per_hour WHERE overtime_rate_per_interval = 100;
  END IF;
END $$;

-- Add other missing columns from initial migration (safe to re-run)
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS shift_start_time TIME NOT NULL DEFAULT '10:00:00';
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS shift_end_time TIME NOT NULL DEFAULT '19:00:00';
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS late_interval_mins INTEGER NOT NULL DEFAULT 10;
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS late_penalty_per_interval NUMERIC NOT NULL DEFAULT 50;
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE public.attendance_logs ADD COLUMN IF NOT EXISTS override_note TEXT DEFAULT '';
ALTER TABLE public.leaves ADD COLUMN IF NOT EXISTS note TEXT DEFAULT '';

-- Indexes
CREATE INDEX IF NOT EXISTS idx_logs_staff_id ON public.attendance_logs(staff_id);
CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON public.attendance_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_leaves_staff_date ON public.leaves(staff_id, date);

-- MIGRATION v3: Add custom salary adjustment to handle mid-month starts and past balances
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS salary_adjustment NUMERIC NOT NULL DEFAULT 0;

-- MIGRATION v4: Teams and Roles (Helpers vs Staff)
CREATE TABLE IF NOT EXISTS public.teams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'STAFF' CHECK (role IN ('STAFF', 'HELPER'));
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL;

-- Enable RLS on teams table
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_read_teams" ON public.teams FOR SELECT USING (true);