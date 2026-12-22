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
        <div className="w-full max-w-md msa-panel-gold overflow-hidden msa-cut">
          <div className="msa-white-ribbon px-6 py-4 flex items-center justify-between">
            <div>
              <div className="font-condensed text-3xl font-black text-[#143536] leading-none uppercase">
                PANEL PANITIA MSA
              </div>
              <div className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#6C0E67] mt-0.5">
                OFFICIAL TOURNAMENT CONTROL DESK
              </div>
            </div>
            <div className="w-10 h-10 bg-[#6C0E67] flex items-center justify-center">
              <Trophy className="w-5 h-5 text-[#FFD447]" />
            </div>
          </div>

          <div className="p-6 space-y-5">
            {error && (
              <div className="border border-[#E5137E] bg-[#E5137E]/15 px-3.5 py-2.5 text-xs text-pink-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#FFD447] mb-1">
                  Email Panitia
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm msa-input"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#FFD447] mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 text-sm msa-input"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 text-xs uppercase msa-btn-gold msa-cut-sm flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                {loading ? 'Memverifikasi...' : 'Masuk Control Desk'}
              </button>
            </form>

            <div className="text-center pt-1">
              <Link
                to="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-white/55 hover:text-[#FFD447]"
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
