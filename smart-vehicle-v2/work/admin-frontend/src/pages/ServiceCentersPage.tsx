// vehicle-admin/vehicle-admin/src/pages/ServiceCentersPage.tsx
// Replace your existing ServiceCentersPage.tsx with this file.

import { useState, useEffect } from 'react';
import { garagesAPI } from '../services/api';

interface Garage {
  id: number;
  garage_name: string;
  owner_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  services_offered: string;
  approval_status: 'pending' | 'approved' | 'rejected';
  admin_name: string;
  admin_email: string;
  created_at: string;
  rejection_reason?: string;
}

export default function ServiceCentersPage() {
  const [garages, setGarages]   = useState<Garage[]>([]);
  const [filter, setFilter]     = useState('pending');
  const [loading, setLoading]   = useState(true);
  const [rejectId, setRejectId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [selected, setSelected] = useState<Garage | null>(null);

  const load = () => {
    setLoading(true);
    garagesAPI.getAll({ status: filter })
      .then(res => setGarages(res.data.garages))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filter]);

  const approve = async (id: number) => {
    if (!window.confirm('Approve this service center? The garage admin will be able to log in immediately.')) return;
    await garagesAPI.approve(id);
    setSelected(null);
    load();
  };

  const reject = async () => {
    if (!rejectId || !rejectReason.trim()) return alert('Please enter a rejection reason.');
    await garagesAPI.reject(rejectId, rejectReason);
    setRejectId(null);
    setRejectReason('');
    setSelected(null);
    load();
  };

  const statusBadge = (s: string) => {
    const map: Record<string, string> = {
      pending:  'bg-yellow-900 text-yellow-300',
      approved: 'bg-green-900 text-green-300',
      rejected: 'bg-red-900 text-red-300',
    };
    return map[s] || 'bg-gray-700 text-gray-300';
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Service Centers</h1>
        <div className="flex gap-2">
          {['pending', 'approved', 'rejected'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors
                ${filter === f ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="text-gray-400">Loading…</p>
      ) : garages.length === 0 ? (
        <p className="text-gray-400">No {filter} service centers.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {garages.map(g => (
            <div
              key={g.id}
              onClick={() => setSelected(g)}
              className="bg-gray-800 rounded-xl p-5 cursor-pointer hover:bg-gray-750 transition-colors border border-gray-700 hover:border-blue-500"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-white font-semibold">{g.garage_name}</h3>
                  <p className="text-gray-400 text-sm">{g.city} · {g.address}</p>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusBadge(g.approval_status)}`}>
                  {g.approval_status}
                </span>
              </div>
              <div className="text-gray-400 text-xs space-y-1">
                <p>📞 {g.phone} · ✉️ {g.email}</p>
                <p>👤 Admin: {g.admin_name} ({g.admin_email})</p>
                {g.services_offered && <p>🔧 {g.services_offered}</p>}
                <p>📅 Submitted: {new Date(g.created_at).toLocaleDateString()}</p>
              </div>

              {filter === 'pending' && (
                <div className="flex gap-2 mt-4" onClick={e => e.stopPropagation()}>
                  <button
                    onClick={() => approve(g.id)}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white py-1.5 rounded-lg text-sm"
                  >
                    ✓ Approve
                  </button>
                  <button
                    onClick={() => setRejectId(g.id)}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white py-1.5 rounded-lg text-sm"
                  >
                    ✗ Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Reject Modal ── */}
      {rejectId && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-white font-semibold text-lg mb-4">Rejection Reason</h3>
            <textarea
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              className="w-full bg-gray-700 text-white rounded-lg p-3 border border-gray-600 focus:outline-none focus:border-red-500 h-28 resize-none"
              placeholder="Enter reason for rejection…"
            />
            <div className="flex gap-3 mt-4">
              <button onClick={reject} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg">
                Confirm Reject
              </button>
              <button
                onClick={() => { setRejectId(null); setRejectReason(''); }}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-2 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
