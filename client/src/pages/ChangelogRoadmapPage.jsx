import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitBranch, CheckCircle2, Clock, Database, Cpu, ArrowLeft, Sparkles } from 'lucide-react';
import { apiFetch } from '../api/client';

export default function ChangelogRoadmapPage({ embedded = false }) {
  const [meta, setMeta] = useState(null);

  useEffect(() => {
    apiFetch('/api/meta/version')
      .then(setMeta)
      .catch(() => {});
  }, []);

  const content = (
    <div className="space-y-6">
      <div className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/60 via-slate-900/90 to-slate-950 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase tracking-wider">
              <GitBranch className="w-4 h-4" /> Versi & Informasi Sistem
            </div>
            <h1 className="font-condensed text-3xl sm:text-4xl font-extrabold text-white mt-1">
              {meta?.appName || 'MSA Tournament Portal'}{' '}
              <span className="text-amber-400">v{meta?.version || '1.0.0'}</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Codename: <b className="text-slate-200">{meta?.codename || 'Semarak Core'}</b> • Tanggal Rilis:{' '}
              {meta?.releaseDate || '-'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <div className="px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400" />
              <div>
                <div className="text-[10px] text-slate-500">PostgreSQL</div>
                <div className="font-mono font-bold text-slate-200">
                  {meta?.runtime?.postgresVersion || 'PG 10–19+'}
                </div>
              </div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-indigo-400" />
              <div>
                <div className="text-[10px] text-slate-500">Node.js</div>
                <div className="font-mono font-bold text-slate-200">{meta?.runtime?.nodeVersion || '-'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Roadmap */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
          <Sparkles className="w-4 h-4" /> Roadmap Pengembangan
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(meta?.roadmap || []).map((item) => {
            const done = item.status === 'done';
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 space-y-2 ${
                  done
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : 'border-slate-800 bg-slate-900/75'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-950 text-indigo-300 border border-slate-800">
                    {item.phase}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                      done ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                    {done ? 'Selesai' : 'Direncanakan'}
                  </span>
                </div>
                <h3 className="font-bold text-white text-sm">{item.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Changelog */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-indigo-300">Riwayat Rilis (Changelog)</h2>
        <div className="space-y-4">
          {(meta?.changelog || []).map((rel) => (
            <div
              key={rel.version}
              className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono font-bold text-xs">
                    v{rel.version}
                  </span>
                  <h3 className="font-bold text-white">{rel.title}</h3>
                </div>
                <span className="text-xs text-slate-400 font-mono">{rel.date}</span>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-5 leading-relaxed">
                {(rel.highlights || []).map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );

  if (embedded) return content;

  return (
    <div className="min-h-screen max-w-6xl mx-auto px-4 py-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Portal Turnamen
      </Link>
      {content}
    </div>
  );
}
