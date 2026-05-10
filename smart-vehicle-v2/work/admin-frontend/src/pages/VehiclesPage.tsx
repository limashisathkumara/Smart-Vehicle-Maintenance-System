// vehicle-admin/vehicle-admin/src/pages/VehiclesPage.tsx
// Replace your existing VehiclesPage.tsx with this file.
// Handles vehicle approval/rejection workflow.

import { useState, useEffect } from 'react';
import { vehiclesAPI } from '../services/api';

interface Vehicle {
  id: number;
  make: string;
  model: string;
  year: number;
  license_plate: string;
  color: string;
  fuel_type: string;
  mileage: number;
  registration_status: 'pending' | 'approved' | 'rejected';
  status: string;
  owner_name: string;
  owner_email: string;
  owner_phone: string;
  created_at: string;
  rejection_reason?: string;
}

export default function VehiclesPage() {
  const [vehicles, setVehicles]   = useState<Vehicle[]>([]);
  const [filter, setFilter]       = useState('pending');
  const [loading, setLoading]     = useState(true);
  const [rejectId, setRejectId]   = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const load = () => {
    setLoading(true);
    vehiclesAPI.getAll({ status: filter })
      .then(res => setVehicles(res.data.vehicles))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filter]);

  const approve = async (id: number) => {
    if (!window.confirm('Approve this vehicle?')) return;
    await vehiclesAPI.approve(id);
    load();
  };

  const reject = async () => {
    if (!rejectId || !rejectReason.trim()) return alert('Please enter a rejection reason.');
    await vehiclesAPI.reject(rejectId, rejectReason);
    setRejectId(null);
    setRejectReason('');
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
        <h1 className="text-2xl font-bold text-white">Vehicles</h1>

        {/* Filter Tabs */}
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
      ) : vehicles.length === 0 ? (
        <p className="text-gray-400">No {filter} vehicles.</p>
      ) : (
        <div className="bg-gray-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-700 text-gray-300">
              <tr>
                <th className="px-4 py-3 text-left">Vehicle</th>
                <th className="px-4 py-3 text-left">Plate</th>
                <th className="px-4 py-3 text-left">Owner</th>
                <th className="px-4 py-3 text-left">Submitted</th>
                <th className="px-4 py-3 text-left">Status</th>
                {filter === 'pending' && <th className="px-4 py-3 text-left">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {vehicles.map(v => (
                <tr key={v.id} className="text-white hover:bg-gray-750">
                  <td className="px-4 py-3">
                    <div className="font-medium">{v.year} {v.make} {v.model}</div>
                    <div className="text-gray-400 text-xs">{v.color} · {v.fuel_type} · {v.mileage?.toLocaleString()} km</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-blue-300">{v.license_plate}</td>
                  <td className="px-4 py-3">
                    <div>{v.owner_name}</div>
                    <div className="text-gray-400 text-xs">{v.owner_email}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-400">
                    {new Date(v.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusBadge(v.registration_status)}`}>
                      {v.registration_status}
                    </span>
                  </td>
                  {filter === 'pending' && (
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => approve(v.id)}
                          className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => setRejectId(v.id)}
                          className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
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
              <button
                onClick={reject}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg font-medium"
              >
                Confirm Reject
              </button>
              <button
                onClick={() => { setRejectId(null); setRejectReason(''); }}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-2 rounded-lg font-medium"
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
