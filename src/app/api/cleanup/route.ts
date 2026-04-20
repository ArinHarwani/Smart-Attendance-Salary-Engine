import { NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabaseServer';

// DELETE - Purge logs and storage photos older than X days
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const supabase = getSupabaseServer();

    // 1. Get photo URLs to delete from storage
    const { data: oldLogs } = await supabase
      .from('attendance_logs')
      .select('photo_url')
      .lt('timestamp', cutoffDate.toISOString())
      .neq('photo_url', '');

    // 2. Delete photos from storage
    if (oldLogs && oldLogs.length > 0) {
      const filenames = oldLogs
        .map(log => log.photo_url.split('/').pop())
        .filter(Boolean) as string[];

      if (filenames.length > 0) {
        await supabase.storage.from('audits').remove(filenames);
      }
    }

    // 3. Delete old attendance logs
    const { error: logsErr, count: logsCount } = await supabase
      .from('attendance_logs')
      .delete({ count: 'exact' })
      .lt('timestamp', cutoffDate.toISOString());

    if (logsErr) throw logsErr;

    // 4. Delete old leaves
    const { error: leavesErr, count: leavesCount } = await supabase
      .from('leaves')
      .delete({ count: 'exact' })
      .lt('date', cutoffDate.toISOString().split('T')[0]);

    if (leavesErr) throw leavesErr;

    return NextResponse.json({
      success: true,
      purged: {
        logs: logsCount || 0,
        leaves: leavesCount || 0,
        photos: oldLogs?.length || 0,
      },
      olderThanDays: days,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
