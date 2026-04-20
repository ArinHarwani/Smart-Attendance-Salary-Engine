import { NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabaseServer';

// POST - Manually insert an attendance log on behalf of a staff member
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { staff_id, action, timestamp, note } = body;

    if (!staff_id || !action) {
      return NextResponse.json({ error: 'staff_id and action are required.' }, { status: 400 });
    }

    const supabase = getSupabaseServer();
    const { data, error } = await supabase
      .from('attendance_logs')
      .insert([{
        staff_id,
        action,
        timestamp: timestamp || new Date().toISOString(),
        photo_url: '',
        is_manual_override: true,
        override_note: note || 'Manual override by admin',
      }])
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
