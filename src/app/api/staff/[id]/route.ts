import { NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabaseServer';

type Params = { params: Promise<{ id: string }> };

// GET single staff by ID
export async function GET(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const supabase = getSupabaseServer();
    const { data, error } = await supabase
      .from('staff')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PUT - Update staff member
export async function PUT(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Build update object, only include PIN if provided
    const updateData: any = {
      name: body.name,
      base_salary: Math.round(Number(body.base_salary) || 0),
      salary_adjustment: Math.round(Number(body.salary_adjustment) || 0),
      role: body.role === 'HELPER' ? 'HELPER' : 'STAFF',
      team_id: body.team_id || null,
      shift_start_time: body.shift_start_time,
      shift_end_time: body.shift_end_time,
      grace_period_mins: Math.round(Number(body.grace_period_mins) || 0),
      late_interval_mins: Math.round(Number(body.late_interval_mins) || 10),
      late_penalty_per_interval: Math.round(Number(body.late_penalty_per_interval) || 0),
      overtime_rate_per_interval: Math.round(Number(body.overtime_rate_per_interval) || 0),
      overtime_interval_mins: Math.round(Number(body.overtime_interval_mins) || 60),
      updated_at: new Date().toISOString(),
    };

    // Only update is_active if explicitly provided
    if (typeof body.is_active === 'boolean') {
      updateData.is_active = body.is_active;
    }

    // Only update PIN if a new one was provided (non-empty)
    if (body.pin && body.pin.length === 4) {
      updateData.pin_hash = body.pin;
    }

    const supabase = getSupabaseServer();
    const { data, error } = await supabase
      .from('staff')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE - Soft delete (deactivate) or hard delete staff member
export async function DELETE(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const hardDelete = searchParams.get('hard') === 'true';
    
    const supabase = getSupabaseServer();
    
    if (hardDelete) {
      const { error } = await supabase.from('staff').delete().eq('id', id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('staff')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
