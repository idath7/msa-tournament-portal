import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trophy, Lock, ArrowLeft } from 'lucide-react';
import { apiFetch } from '../../api/client';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@msa.local');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiFetch('/api/auth/login', {
        method: 'POST',
        body: { email, password }
      });
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="msa-stripe-bar" />
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-sm msa-panel overflow-hidden border-slate-700/80">
          <div className="px-5 py-4 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-base font-bold text-slate-100 leading-tight">
                Panel Panitia MSA
              </div>
              <div className="text-[10.5px] font-mono text-slate-400 mt-0.5">
                Tournament Control Desk
              </div>
            </div>
            <div className="w-8 h-8 rounded-md bg-amber-500 text-slate-950 flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </div>
          </div>

          <div className="p-5 space-y-4">
            {error && (
              <div className="rounded-md border border-rose-500/40 bg-rose-500/12 px-3 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Email Panitia
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm msa-input"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-sm msa-input"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 text-xs msa-btn-gold flex items-center justify-center gap-2"
              >
                <Lock className="w-3.5 h-3.5" />
                {loading ? 'Memverifikasi...' : 'Masuk Control Desk'}
              </button>
            </form>

            <div className="text-center pt-1">
              <Link
                to="/"
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-amber-300"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Halaman Publik
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
