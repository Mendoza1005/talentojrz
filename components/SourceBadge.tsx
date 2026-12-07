'use client';

import { Database, Layers, Leaf } from 'lucide-react';

export type DbSource = 'supabase' | 'mongodb' | 'hybrid';

interface SourceBadgeProps {
  source: DbSource;
  detail?: string;
}

export function SourceBadge({ source, detail }: SourceBadgeProps) {
  if (source === 'supabase') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#BDD3C7] bg-[#ECF3EF] px-2 py-0.5 text-[11px] font-medium tracking-tight text-[#164232]">
        <Database className="h-3 w-3" aria-hidden="true" />
        Supabase SQL{detail ? ` · ${detail}` : ''}
      </span>
    );
  }

  if (source === 'mongodb') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E6C2C4] bg-[#FBF0F0] px-2 py-0.5 text-[11px] font-medium tracking-tight text-[#8F1D21]">
        <Leaf className="h-3 w-3" aria-hidden="true" />
        MongoDB NoSQL{detail ? ` · ${detail}` : ''}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#DFCCA3] bg-[#FAF4E6] px-2 py-0.5 text-[11px] font-medium tracking-tight text-[#7A5918]">
      <Layers className="h-3 w-3" aria-hidden="true" />
      Híbrido SQL + NoSQL{detail ? ` · ${detail}` : ''}
    </span>
  );
}
