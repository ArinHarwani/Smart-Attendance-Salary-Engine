import { NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabaseServer';

// GET /api/activity?staff_id=xxx&days=3
// Returns raw attendance logs for a specific staff member for the past N days
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const staffId = searchParams.get('staff_id');
    const days = parseInt(searchParams.get('days') || '3', 10);

    if (!staffId) {
      return NextResponse.json({ error: 'staff_id is required' }, { status: 400 });
    }

    const supabase = getSupabaseServer();

    // Calculate the start date (N days ago at midnight)
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - (days - 1));
    startDate.setHours(0, 0, 0, 0);

    const { data: logs, error } = await supabase
      .from('attendance_logs')
      .select('*')
      .eq('staff_id', staffId)
      .gte('timestamp', startDate.toISOString())
      .order('timestamp', { ascending: true });

    if (error) throw error;

    // Group logs by date
    const grouped: Record<string, any[]> = {};
    (logs || []).forEach((log: any) => {
      const date = new Date(log.timestamp).toLocaleDateString('en-CA'); // yyyy-mm-dd
      if (!grouped[date]) grouped[date] = [];
      grouped[date].push({
        id: log.id,
        action: log.action,
        timestamp: log.timestamp,
        photo_url: log.photo_url,
        is_manual_override: log.is_manual_override,
        override_note: log.override_note,
      });
    });

    return NextResponse.json({ staffId, days, logs: grouped });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
