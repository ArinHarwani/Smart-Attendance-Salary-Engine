import { NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabaseServer';

export async function POST(request: Request) {
  try {
    const { imageBase64, staffId } = await request.json();

    if (!imageBase64 || !staffId) {
      return NextResponse.json({ error: 'Missing image or staffId' }, { status: 400 });
    }

    // Convert base64 to buffer
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    const supabase = getSupabaseServer();
    
    // Generate unique filename
    const timestamp = Date.now();
    const filename = `${staffId}_${timestamp}_${crypto.randomUUID().substring(0, 8)}.jpg`;

    // Upload using service role key (bypasses RLS)
    const { data: uploadData, error: uploadErr } = await supabase.storage
      .from('audits')
      .upload(filename, buffer, {
        contentType: 'image/jpeg',
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadErr) {
      console.error('Storage upload error:', uploadErr);
      throw uploadErr;
    }

    // Get public URL
    const { data: publicUrlData } = supabase.storage
      .from('audits')
      .getPublicUrl(filename);

    return NextResponse.json({ url: publicUrlData.publicUrl });
  } catch (err: any) {
    console.error('API Upload Exception:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
