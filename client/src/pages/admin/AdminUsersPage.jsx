import React, { useEffect, useState } from 'react';
import { UserPlus, Trash2 } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useDialog } from '../../components/ui/DialogProvider';
import CustomSelect from '../../components/ui/CustomSelect';

export default function AdminUsersPage() {
  const dialog = useDialog();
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
    const ok = await dialog.confirm({
      title: 'Hapus Akun Panitia',
      message: `Hapus akun "${u.name}" (${u.email})? Pengguna tidak akan bisa login lagi.`,
      confirmLabel: 'Hapus Akun',
      tone: 'danger'
    });
    if (!ok) return;
    try {
      await apiFetch(`/api/admin/users/${u.id}`, { method: 'DELETE' });
      loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h1 className="font-condensed text-4xl font-black uppercase text-white leading-none">
          KELOLA AKUN PANITIA
        </h1>
        <p className="text-xs text-white/55 mt-1">
          Tambahkan akun Operator skor/roster atau Superadmin tambahan.
        </p>
      </div>

      {error && (
        <div className="border border-rose-500/50 bg-rose-500/12 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      <form
        onSubmit={handleAdd}
        className="msa-panel p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end msa-cut-sm"
      >
        <div>
          <label className="block text-[10px] uppercase text-white/55 mb-1">Nama</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3 py-2 text-xs msa-input"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-white/55 mb-1">Email</label>
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3 py-2 text-xs msa-input"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-white/55 mb-1">Password</label>
          <input
            required
            type="password"
            minLength={6}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full px-3 py-2 text-xs msa-input"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-white/55 mb-1">Role</label>
          <CustomSelect
            size="sm"
            value={form.role}
            onChange={(v) => setForm({ ...form, role: v })}
            className="w-full"
            options={[
              { value: 'operator', label: 'Operator' },
              { value: 'superadmin', label: 'Superadmin' }
            ]}
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs uppercase msa-btn-gold"
        >
          <UserPlus className="w-4 h-4" /> Tambah
        </button>
      </form>

      <div className="msa-panel divide-y divide-slate-800/70 msa-cut-sm">
        {users.map((u) => (
          <div key={u.id} className="p-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-bold text-white text-sm">{u.name}</div>
              <div className="text-xs text-white/55">
                {u.email} • <span className="uppercase text-amber-300 font-bold">{u.role}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(u)}
              className="p-2 text-rose-400 hover:bg-rose-500/15"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
