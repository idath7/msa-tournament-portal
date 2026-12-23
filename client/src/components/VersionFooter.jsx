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
    <footer className="no-print mt-auto border-t border-slate-800/80 bg-[#080b11]">
      <div className="max-w-[1680px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          <span className="font-semibold text-slate-200">
            {meta?.appName || 'MSA Tournament Portal'}
          </span>
          {meta?.version && (
            <span className="px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700/70 text-amber-300 font-mono text-[10px]">
              v{meta.version}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4 font-medium">
          <Link to="/changelog" className="hover:text-slate-100 transition">
            Changelog &amp; Roadmap
          </Link>
          <Link to="/admin" className="hover:text-amber-300 transition">
            Panel Panitia
          </Link>
        </div>
      </div>
    </footer>
  );
}
