import React, { useEffect, useState } from 'react';
import { UserPlus, Trash2 } from 'lucide-react';
import { apiFetch } from '../../api/client';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'operator' });
  const [error, setError] = useState('');

  const loadUsers = () => {
    apiFetch('/api/admin/users')
      .then((d) => setUsers(d.users || []))
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/admin/users', { method: 'POST', body: form });
      setForm({ name: '', email: '', password: '', role: 'operator' });
      loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (u) => {
    if (!window.confirm(`Hapus akun ${u.email}?`)) return;
    try {
      await apiFetch(`/api/admin/users/${u.id}`, { method: 'DELETE' });
      loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-condensed text-3xl font-extrabold text-white">KELOLA AKUN PANITIA</h1>
        <p className="text-xs text-slate-400">
          Tambahkan akun Operator skor/roster atau Superadmin tambahan.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Nama</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Email</label>
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Password</label>
          <input
            required
            type="password"
            minLength={6}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Role</label>
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
          >
            <option value="operator">Operator</option>
            <option value="superadmin">Superadmin</option>
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs"
        >
          <UserPlus className="w-4 h-4" /> Tambah
        </button>
      </form>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 divide-y divide-slate-800">
        {users.map((u) => (
          <div key={u.id} className="p-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-bold text-white text-sm">{u.name}</div>
              <div className="text-xs text-slate-400">
                {u.email} • <span className="uppercase text-amber-300 font-bold">{u.role}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(u)}
              className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/15"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
