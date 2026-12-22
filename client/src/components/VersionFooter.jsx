import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';

export default function VersionFooter() {
  const [meta, setMeta] = useState(null);

  useEffect(() => {
    apiFetch('/api/meta/version')
      .then(setMeta)
      .catch(() => {});
  }, []);

  return (
    <footer className="no-print mt-14 border-t border-[#F7A600]/25 bg-[#090612]/90">
      <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-white/50">
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 bg-[#F7A600] inline-block" />
          <span className="font-condensed text-base font-black uppercase tracking-wider text-white">
            {meta?.appName || 'MSA TOURNAMENT PORTAL'}
          </span>
          {meta?.version && (
            <span className="px-2 py-0.5 bg-[#6C0E67] text-[#FFD447] font-mono text-[10px] font-bold">
              v{meta.version}
            </span>
          )}
        </div>
        <div className="flex items-center gap-5 font-semibold uppercase tracking-wider text-[11px]">
          <Link to="/changelog" className="hover:text-[#FFD447] transition">
            Changelog & Roadmap
          </Link>
          <Link to="/admin" className="hover:text-[#F472B6] transition">
            Panel Panitia
          </Link>
        </div>
      </div>
    </footer>
  );
}
