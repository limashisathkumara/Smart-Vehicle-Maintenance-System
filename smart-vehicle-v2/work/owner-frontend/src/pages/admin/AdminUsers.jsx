import React, { useState, useEffect } from 'react';
import { Users, Trash2, Shield, ShieldOff, Search } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

const ROLE_CFG = {
  owner:  { cls: 'badge-blue',   label: 'Owner'  },
  garage: { cls: 'badge-amber',  label: 'Garage' },
  admin:  { cls: 'badge-red',    label: 'Admin'  },
};

export default function AdminUsers() {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');
  const [role,    setRole]    = useState('');

  const load = () => {
    setLoading(true);
    adminAPI.getUsers({ search: search || undefined, role: role || undefined })
      .then(r => setUsers(r.data.users || []))
      .catch(() => toast.error('Failed to load users'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [search, role]);

  const handleUpdateRole = async (id, newRole) => {
    try {
      await adminAPI.updateUser(id, { role: newRole });
      toast.success('Role updated');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this user? This cannot be undone.')) return;
    try {
      await adminAPI.deleteUser(id);
      toast.success('User deleted');
      setUsers(prev => prev.filter(u => u.id !== id));
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Manage Users</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{users.length} users</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[160px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"/>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name/email…" className="input pl-9 text-sm"/>
        </div>
        <select value={role} onChange={e => setRole(e.target.value)} className="input !w-auto text-sm">
          <option value="">All roles</option>
          <option value="owner">Owners</option>
          <option value="garage">Garages</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><Spinner size="xl"/></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {users.map(u => {
              const cfg = ROLE_CFG[u.role] || ROLE_CFG.owner;
              return (
                <div key={u.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center shrink-0 font-bold text-brand-700 dark:text-brand-300 text-sm">
                    {u.name?.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{u.name}</p>
                      <span className={`badge ${cfg.cls} text-xs`}>{cfg.label}</span>
                      {u.is_verified && <span className="badge badge-green text-xs">Verified</span>}
                    </div>
                    <p className="text-xs text-slate-400">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={u.role}
                      onChange={e => handleUpdateRole(u.id, e.target.value)}
                      className="input !w-auto text-xs py-1"
                    >
                      <option value="owner">Owner</option>
                      <option value="garage">Garage</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      onClick={() => handleDelete(u.id)}
                      className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    >
                      <Trash2 className="w-4 h-4"/>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
