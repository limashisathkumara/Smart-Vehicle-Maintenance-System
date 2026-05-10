import React, { useState, useEffect } from 'react';
import { Store, CheckCircle, XCircle, Trash2, MapPin, Phone, Mail } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

export default function AdminGarages() {
  const [garages, setGarages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState('all');

  const load = () => {
    setLoading(true);
    adminAPI.getGarages()
      .then(r => setGarages(r.data.garages || []))
      .catch(() => toast.error('Failed to load garages'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleApprove = async (id, approved) => {
    try {
      await adminAPI.approveGarage(id, { approved });
      toast.success(approved ? 'Garage approved!' : 'Garage rejected');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this garage?')) return;
    try {
      await adminAPI.deleteGarage(id);
      toast.success('Garage deleted');
      setGarages(prev => prev.filter(g => g.id !== id));
    } catch (err) { toast.error('Failed to delete'); }
  };

  const filtered = garages.filter(g =>
    filter === 'all' ? true : filter === 'pending' ? !g.is_approved : g.is_approved
  );

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Manage Garages</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{garages.length} registered</p>
        </div>
        <div className="flex gap-2">
          {['all', 'pending', 'approved'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === f ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><Spinner size="xl"/></div>
      ) : filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <Store className="w-10 h-10 text-slate-300 mx-auto mb-3"/>
          <p className="text-slate-500">No garages found.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(g => (
            <div key={g.id} className="card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5 text-purple-600 dark:text-purple-400"/>
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 leading-tight">{g.name}</h3>
                    <p className="text-xs text-slate-400">{g.owner_name}</p>
                  </div>
                </div>
                <span className={`badge text-xs shrink-0 ${g.is_approved ? 'badge-green' : 'badge-amber'}`}>
                  {g.is_approved ? 'Approved' : 'Pending'}
                </span>
              </div>

              <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                {g.address && <p className="flex items-center gap-1.5"><MapPin className="w-3 h-3 shrink-0"/> {g.address}</p>}
                {g.phone   && <p className="flex items-center gap-1.5"><Phone className="w-3 h-3 shrink-0"/> {g.phone}</p>}
                {g.email   && <p className="flex items-center gap-1.5"><Mail className="w-3 h-3 shrink-0"/> {g.email}</p>}
                <p>🔧 {g.total_services || 0} services completed</p>
              </div>

              <div className="flex gap-2 pt-1">
                {!g.is_approved ? (
                  <button onClick={() => handleApprove(g.id, true)} className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 transition-colors">
                    <CheckCircle className="w-3.5 h-3.5"/> Approve
                  </button>
                ) : (
                  <button onClick={() => handleApprove(g.id, false)} className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 hover:bg-amber-100 transition-colors">
                    <XCircle className="w-3.5 h-3.5"/> Revoke
                  </button>
                )}
                <button onClick={() => handleDelete(g.id)} className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 transition-colors">
                  <Trash2 className="w-3.5 h-3.5"/>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
