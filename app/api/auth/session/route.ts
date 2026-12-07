import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getSupabaseClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ user: null });
    }

    const supabase = getSupabaseClient();
    let empresa = null;
    let candidato = null;

    if (session.rol === 'empresa' && session.empresa_id) {
      const { data } = await supabase
        .from('empresas')
        .select('*')
        .eq('id', session.empresa_id)
        .single();
      empresa = data ?? null;
    }

    if (session.rol === 'candidato' && session.candidato_id) {
      const { data } = await supabase
        .from('candidatos')
        .select('*')
        .eq('id', session.candidato_id)
        .single();
      candidato = data ?? null;
    }

    return NextResponse.json({
      user: session,
      empresa,
      candidato,
    });
  } catch {
    return NextResponse.json({ user: null });
  }
}
