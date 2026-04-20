import { NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabaseServer';

// GET leaves (optionally filtered by staff_id and month)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const staffId = searchParams.get('staff_id');
    const month = searchParams.get('month'); // YYYY-MM

    const supabase = getSupabaseServer();
    let query = supabase.from('leaves').select('*, staff:staff_id(name)').order('date', { ascending: false });

    if (staffId) query = query.eq('staff_id', staffId);
    if (month) {
      const startDate = `${month}-01`;
      const [year, mon] = month.split('-').map(Number);
      const endDate = new Date(year, mon, 0).toISOString().split('T')[0]; // last day of month
      query = query.gte('date', startDate).lte('date', endDate);
    }

    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST - Mark a leave
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { staff_id, date, leave_type, note } = body;

    if (!staff_id || !date || !leave_type) {
      return NextResponse.json({ error: 'staff_id, date, and leave_type are required.' }, { status: 400 });
    }

    const supabase = getSupabaseServer();
    const { data, error } = await supabase
      .from('leaves')
      .insert([{ staff_id, date, leave_type, note: note || '' }])
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE - Remove a leave entry
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Leave ID is required.' }, { status: 400 });
    }

    const supabase = getSupabaseServer();
    const { error } = await supabase.from('leaves').delete().eq('id', id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
