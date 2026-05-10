// vehicle-admin/vehicle-admin/src/pages/DashboardPage.tsx
// Replace your existing DashboardPage.tsx with this file.
// Fetches real data from the backend API.

import { useState, useEffect } from 'react';
import { adminDashboardAPI } from '../services/api';

interface DashboardData {
  users:    { total_users: number; owners: number; garage_admins: number; pending_approvals: number };
  vehicles: { total: number; pending: number; approved: number };
  garages:  { total: number; pending: number; approved: number };
  services: { total: number; pending: number; completed: number; total_revenue: number };
  transfers: { total: number; pending_otp: number; pending_admin: number; approved: number; rejected: number };
  recentActivity: Array<{ id: number; action: string; entity: string; user_name: string; created_at: string }>;
}

export default function DashboardPage() {
  const [data, setData]       = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  useEffect(() => {
    adminDashboardAPI.get()
      .then(res => setData(res.data))
      .catch(() => setError('Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-6 text-gray-400">Loading dashboard…</div>;
  if (error)   return <div className="p-6 text-red-400">{error}</div>;
  if (!data)   return null;

  const statCards = [
    { label: 'Total Users',         value: data.users.total_users,          color: 'bg-blue-600' },
    { label: 'Pending Approvals',   value: data.users.pending_approvals,    color: 'bg-yellow-600' },
    { label: 'Vehicles Registered', value: data.vehicles.total,             color: 'bg-green-600' },
    { label: 'Pending Vehicles',    value: data.vehicles.pending,           color: 'bg-orange-600' },
    { label: 'Approved Garages',    value: data.garages.approved,           color: 'bg-purple-600' },
    { label: 'Pending Garages',     value: data.garages.pending,            color: 'bg-pink-600' },
    { label: 'Services Completed',  value: data.services.completed,         color: 'bg-teal-600' },
    {
      label: 'Total Revenue',
      value: `LKR ${Number(data.services.total_revenue || 0).toLocaleString()}`,
      color: 'bg-emerald-600',
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-white">System Dashboard</h1>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className={`${card.color} rounded-xl p-4 text-white`}>
            <p className="text-sm opacity-80">{card.label}</p>
            <p className="text-2xl font-bold mt-1">{card.value}</p>
          </div>
        ))}
      </div>

      {/* ── Recent Activity ── */}
      <div className="bg-gray-800 rounded-xl p-5">
        <h2 className="text-lg font-semibold text-white mb-4">Recent Activity</h2>
        <div className="space-y-2">
          {data.recentActivity.length === 0 ? (
            <p className="text-gray-400 text-sm">No recent activity.</p>
          ) : (
            data.recentActivity.map((log) => (
              <div key={log.id} className="flex items-center justify-between py-2 border-b border-gray-700 last:border-0">
                <div>
                  <span className="text-white text-sm font-medium">{log.action.replace(/_/g, ' ')}</span>
                  <span className="text-gray-400 text-sm ml-2">by {log.user_name || 'System'}</span>
                </div>
                <span className="text-gray-500 text-xs">
                  {new Date(log.created_at).toLocaleDateString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
