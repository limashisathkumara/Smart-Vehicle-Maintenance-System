import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, Car, Wrench, DollarSign, Store, Clock, ShieldCheck, Activity } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

export default function AdminDashboard() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getDashboard()
      .then(r => setData(r.data))
      .catch(() => toast.error('Failed to load admin dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center py-20"><Spinner size="xl"/></div>;

  const s = data?.stats || {};

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center shadow-lg">
          <ShieldCheck className="w-6 h-6 text-white"/>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Admin Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">System-wide overview</p>
        </div>
      </div>

      {/* Alert banners */}
      {(s.pendingGarages > 0 || s.pendingRequests > 0) && (
        <div className="grid sm:grid-cols-2 gap-3">
          {s.pendingGarages > 0 && (
            <Link to="/admin/garages" className="flex items-center gap-2.5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 transition-colors">
              <Store className="w-4 h-4 text-amber-600 shrink-0"/>
              <span className="text-sm font-semibold text-amber-700 dark:text-amber-300"><strong>{s.pendingGarages}</strong> garage{s.pendingGarages > 1 ? 's' : ''} awaiting approval</span>
              <span className="ml-auto text-xs text-amber-500">Review →</span>
            </Link>
          )}
          {s.pendingRequests > 0 && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
              <Clock className="w-4 h-4 text-blue-600 shrink-0"/>
              <span className="text-sm font-semibold text-blue-700 dark:text-blue-300"><strong>{s.pendingRequests}</strong> service requests pending</span>
            </div>
          )}
        </div>
      )}

      {/* KPI grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Users,     label: 'Total Users',    value: s.totalUsers,    color: 'bg-brand-600',   sub: `${s.totalOwners} owners` },
          { icon: Store,     label: 'Garages',        value: s.totalGarages,  color: 'bg-purple-600',  sub: `${s.pendingGarages} pending` },
          { icon: Car,       label: 'Vehicles',       value: s.totalVehicles, color: 'bg-emerald-600', sub: 'Registered' },
          { icon: DollarSign,label: 'Platform Revenue',value: `LKR ${(s.totalRevenue/1000).toFixed(0)}k`, color: 'bg-amber-500', sub: `${s.totalServices} services` },
        ].map(({ icon: Icon, label, value, color, sub }) => (
          <div key={label} className="card p-4 flex flex-col gap-3">
            <div className={`w-9 h-9 rounded-xl ${color} flex items-center justify-center`}><Icon className="w-5 h-5 text-white"/></div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
              <p className="text-xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
              {sub && <p className="text-xs text-slate-400">{sub}</p>}
            </div>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="font-bold text-slate-900 dark:text-slate-100 text-sm mb-3">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { to: '/admin/users',     icon: Users,    label: 'Manage Users',    bg: 'bg-brand-50 dark:bg-brand-900/20',    color: 'text-brand-600 dark:text-brand-400'    },
            { to: '/admin/garages',   icon: Store,    label: 'Approve Garages', bg: 'bg-amber-50 dark:bg-amber-900/20',    color: 'text-amber-600 dark:text-amber-400'    },
            { to: '/admin/analytics', icon: Activity, label: 'Analytics',       bg: 'bg-emerald-50 dark:bg-emerald-900/20',color: 'text-emerald-600 dark:text-emerald-400' },
            { to: '/admin/audit',     icon: ShieldCheck,label:'Audit Logs',     bg: 'bg-purple-50 dark:bg-purple-900/20',  color: 'text-purple-600 dark:text-purple-400'  },
          ].map(({ to, icon: Icon, label, bg, color }) => (
            <Link key={to} to={to} className="card p-4 flex flex-col items-center gap-2.5 hover:shadow-md hover:-translate-y-0.5 transition-all text-center">
              <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center`}><Icon className={`w-5 h-5 ${color}`}/></div>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent activity */}
      {data?.recentActivity?.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Recent Activity</h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
            {data.recentActivity.map(log => (
              <div key={log.id} className="flex items-start gap-3 px-5 py-3">
                <div className="w-1.5 h-1.5 rounded-full bg-brand-500 shrink-0 mt-2"/>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">{log.action}</p>
                  <p className="text-xs text-slate-400">{log.user_name || 'System'}</p>
                </div>
                <span className="text-xs text-slate-400 shrink-0">{new Date(log.created_at).toLocaleDateString('en-GB')}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
