-- FEVER Staff Attendance & Payroll System
-- Full Production Schema
-- Run this in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. Staff Table - Complete payroll configuration per employee
-- ============================================================
CREATE TABLE IF NOT EXISTS public.staff (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    pin_hash TEXT NOT NULL,
    base_salary NUMERIC NOT NULL DEFAULT 0,
    
    -- Shift timing
    shift_start_time TIME NOT NULL DEFAULT '10:00:00',
    shift_end_time TIME NOT NULL DEFAULT '19:00:00',
    
    -- Late penalty configuration
    grace_period_mins INTEGER NOT NULL DEFAULT 5,
    late_interval_mins INTEGER NOT NULL DEFAULT 10,
    late_penalty_per_interval NUMERIC NOT NULL DEFAULT 50,
    
    -- Overtime configuration
    overtime_rate_per_hour NUMERIC NOT NULL DEFAULT 100,
    
    -- Status
    is_active BOOLEAN NOT NULL DEFAULT true,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- 2. Attendance Logs Table
-- ============================================================
CREATE TABLE IF NOT EXISTS public.attendance_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id UUID REFERENCES public.staff(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN ('ENTRY', 'BREAK_OUT', 'BREAK_IN', 'EXIT')),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    photo_url TEXT DEFAULT '',
    is_manual_override BOOLEAN DEFAULT false,
    override_note TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- 3. Leaves Table
-- ============================================================
CREATE TABLE IF NOT EXISTS public.leaves (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id UUID REFERENCES public.staff(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    leave_type TEXT NOT NULL CHECK (leave_type IN ('SICK', 'PAID', 'UNPAID')),
    note TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- 4. Row Level Security
-- ============================================================
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaves ENABLE ROW LEVEL SECURITY;

-- Kiosk (anon) can read active staff names/ids only
CREATE POLICY "anon_read_active_staff" ON public.staff
    FOR SELECT USING (is_active = true);

-- Kiosk (anon) can insert attendance logs
CREATE POLICY "anon_insert_logs" ON public.attendance_logs
    FOR INSERT WITH CHECK (true);

-- Kiosk (anon) can read today's logs to show current state
CREATE POLICY "anon_read_today_logs" ON public.attendance_logs
    FOR SELECT USING (timestamp >= date_trunc('day', NOW()));

-- Leaves: read-only for anon (admin uses service role which bypasses RLS)
CREATE POLICY "anon_read_leaves" ON public.leaves
    FOR SELECT USING (true);

-- ============================================================
-- 5. Indexes for performance
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_logs_staff_id ON public.attendance_logs(staff_id);
CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON public.attendance_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_leaves_staff_date ON public.leaves(staff_id, date);

-- ============================================================
-- NOTE: After running this, create a Storage bucket:
--   Name: audits
--   Public: Yes
-- ============================================================
