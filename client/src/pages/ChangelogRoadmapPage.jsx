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
      <div className="msa-panel-gold overflow-hidden msa-cut">
        <div className="px-5 py-4 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold text-amber-300 uppercase tracking-wider">
              <GitBranch className="w-3.5 h-3.5" /> Versi &amp; Informasi Sistem
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white mt-0.5 leading-tight">
              {meta?.appName || 'MSA Tournament Portal'}{' '}
              <span className="text-amber-300 font-mono text-lg">v{meta?.version || '1.1.0'}</span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Codename: <b className="text-slate-200">{meta?.codename || 'Obsidian UI'}</b> • Rilis: {meta?.releaseDate || '-'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <div className="px-3.5 py-2 bg-[#0B0714] border border-white/15 flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400" />
              <div>
                <div className="text-[10px] uppercase text-white/45">PostgreSQL</div>
                <div className="font-mono font-bold text-white">
                  {meta?.runtime?.postgresVersion || 'PG 10–19+'}
                </div>
              </div>
            </div>
            <div className="px-3.5 py-2 bg-[#0B0714] border border-white/15 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#F7A600]" />
              <div>
                <div className="text-[10px] uppercase text-white/45">Node.js</div>
                <div className="font-mono font-bold text-white">{meta?.runtime?.nodeVersion || '-'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Roadmap */}
      <section className="space-y-3">
        <h2 className="font-condensed text-2xl font-black uppercase tracking-wider text-[#FFD447] flex items-center gap-2">
          <Sparkles className="w-5 h-5" /> ROADMAP PENGEMBANGAN
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(meta?.roadmap || []).map((item) => {
            const done = item.status === 'done';
            return (
              <div
                key={item.id}
                className={`msa-panel p-4 space-y-2 msa-cut-sm border-l-4 ${
                  done ? 'border-l-emerald-400' : 'border-l-[#F7A600]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 bg-[#0B0714] text-[#FFD447] border border-white/10">
                    {item.phase}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-extrabold uppercase ${
                      done ? 'text-emerald-400' : 'text-[#F472B6]'
                    }`}
                  >
                    {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                    {done ? 'Selesai' : 'Direncanakan'}
                  </span>
                </div>
                <h3 className="font-bold text-white text-sm">{item.title}</h3>
                <p className="text-xs text-white/60 leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Changelog */}
      <section className="space-y-3">
        <h2 className="font-condensed text-2xl font-black uppercase tracking-wider text-white">
          RIWAYAT RILIS (CHANGELOG)
        </h2>
        <div className="space-y-4">
          {(meta?.changelog || []).map((rel) => (
            <div key={rel.version} className="msa-panel overflow-hidden msa-cut-sm">
              <div className="px-5 py-3 bg-[#0B0714] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono font-bold text-xs">
                    v{rel.version}
                  </span>
                  <h3 className="font-bold text-white text-sm">{rel.title}</h3>
                </div>
                <span className="text-xs text-white/45 font-mono">{rel.date}</span>
              </div>
              <ul className="p-5 space-y-1.5 text-xs text-white/75 list-disc pl-9 leading-relaxed">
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
    <div className="min-h-screen">
      <div className="msa-stripe-bar" />
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/60 hover:text-[#FFD447] mb-5"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Portal Turnamen
        </Link>
        {content}
      </div>
    </div>
  );
}
