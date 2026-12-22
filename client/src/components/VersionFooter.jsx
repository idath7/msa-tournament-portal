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
    <footer className="no-print border-t border-slate-800/80 mt-12 py-5 text-center text-xs text-slate-500">
      <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-semibold text-slate-300">{meta?.appName || 'MSA Tournament Portal'}</span>
          {meta?.version && (
            <span className="ml-2 px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 font-mono text-[11px]">
              v{meta.version}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <Link to="/changelog" className="hover:text-amber-300 transition">
            Changelog & Roadmap
          </Link>
          <Link to="/admin" className="hover:text-indigo-300 transition">
            Panel Panitia
          </Link>
        </div>
      </div>
    </footer>
  );
}
