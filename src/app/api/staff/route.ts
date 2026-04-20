import { NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabaseServer';

// GET all staff (active + inactive for admin)
export async function GET() {
  try {
    const supabase = getSupabaseServer();
    const { data, error } = await supabase
      .from('staff')
      .select('*')
      .order('name');

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST - Create new staff member
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, pin, base_salary, salary_adjustment, role, team_id, shift_start_time, shift_end_time, grace_period_mins, late_interval_mins, late_penalty_per_interval, overtime_rate_per_interval, overtime_interval_mins } = body;

    if (!name || !pin || pin.length !== 4) {
      return NextResponse.json({ error: 'Name and a 4-digit PIN are required.' }, { status: 400 });
    }

    const supabase = getSupabaseServer();
    const { data, error } = await supabase
      .from('staff')
      .insert([{
        name,
        pin_hash: pin, // In production, hash this
        base_salary: Math.round(Number(base_salary) || 0),
        salary_adjustment: Math.round(Number(salary_adjustment) || 0),
        role: role === 'HELPER' ? 'HELPER' : 'STAFF',
        team_id: team_id || null,
        shift_start_time: shift_start_time || '10:00:00',
        shift_end_time: shift_end_time || '19:00:00',
        grace_period_mins: Math.round(Number(grace_period_mins) ?? 5),
        late_interval_mins: Math.round(Number(late_interval_mins) ?? 10),
        late_penalty_per_interval: Math.round(Number(late_penalty_per_interval) ?? 50),
        overtime_rate_per_interval: Math.round(Number(overtime_rate_per_interval) ?? 100),
        overtime_interval_mins: Math.round(Number(overtime_interval_mins) ?? 60),
      }])
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
