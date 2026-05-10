import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Wrench, Clock, CheckCircle, DollarSign, Bell, AlertTriangle } from 'lucide-react';
import { garageAPI } from '../../services/api';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

const STATUS_CFG = {
  pending:   { cls: 'badge-amber',  label: 'Pending'   },
  accepted:  { cls: 'badge-blue',   label: 'Accepted'  },
  rejected:  { cls: 'badge-red',    label: 'Rejected'  },
  completed: { cls: 'badge-green',  label: 'Completed' },
  cancelled: { cls: 'badge-slate',  label: 'Cancelled' },
};

export default function GarageDashboard() {
  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    garageAPI.getStats()
      .then(r => setStats(r.data))
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center py-20"><Spinner size="xl" /></div>;

  const s = stats?.stats;

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Garage Dashboard</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Manage incoming service requests</p>
      </div>

      {s ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { icon: Clock,        label: 'Pending',    value: s.pending,   color: 'bg-amber-500'   },
            { icon: CheckCircle,  label: 'Completed',  value: s.completed, color: 'bg-emerald-600' },
            { icon: Wrench,       label: 'Accepted',   value: s.accepted,  color: 'bg-blue-600'    },
            { icon: DollarSign,   label: 'Revenue',    value: `LKR ${(s.revenue/1000).toFixed(1)}k`, color: 'bg-brand-600' },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="card p-4 flex flex-col gap-3">
              <div className={`w-9 h-9 rounded-xl ${color} flex items-center justify-center`}><Icon className="w-5 h-5 text-white"/></div>
              <div><p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className="text-xl font-bold text-slate-900 dark:text-slate-100">{value}</p></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card p-8 text-center">
          <Wrench className="w-10 h-10 text-slate-300 mx-auto mb-2"/>
          <p className="text-slate-500 text-sm">No garage profile found.</p>
          <Link to="/garage/profile" className="text-brand-600 text-sm hover:underline mt-1 inline-block">Set up your profile →</Link>
        </div>
      )}

      {stats?.recentServices?.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Recent Activity</h2>
            <Link to="/garage/requests" className="text-xs text-brand-600 hover:underline">View all →</Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {stats.recentServices.map(r => {
              const cfg = STATUS_CFG[r.status] || STATUS_CFG.pending;
              return (
                <div key={r.id} className="flex items-center gap-3 px-5 py-3.5">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{r.service_type}</p>
                    <p className="text-xs text-slate-400">{r.make} {r.model} · {r.license_plate}</p>
                    <p className="text-xs text-slate-400">{r.owner_name}</p>
                  </div>
                  <span className={`badge ${cfg.cls} text-xs shrink-0`}>{cfg.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
