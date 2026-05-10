// frontend/src/pages/ServiceRequests.jsx  (Vehicle Owner Frontend)
// Replace your existing ServiceRequests.jsx with this file.

import { useState, useEffect } from 'react';
import { serviceRequestAPI, vehicleAPI, garageAPI } from '../services/api';

const SERVICE_TYPES = [
  'Oil Change', 'Full Service', 'Brake Inspection', 'Tyre Rotation',
  'AC Repair', 'Battery Check', 'Wheel Alignment', 'Engine Diagnostics',
  'Transmission Service', 'Coolant Flush', 'Air Filter', 'Spark Plugs',
  'Timing Belt', 'Other',
];

const STATUS_COLORS = {
  pending:     'bg-yellow-100 text-yellow-700',
  accepted:    'bg-blue-100 text-blue-700',
  scheduled:   'bg-purple-100 text-purple-700',
  in_progress: 'bg-orange-100 text-orange-700',
  completed:   'bg-green-100 text-green-700',
  rejected:    'bg-red-100 text-red-700',
  cancelled:   'bg-gray-100 text-gray-500',
};

export default function ServiceRequests() {
  const [requests, setRequests]   = useState([]);
  const [vehicles, setVehicles]   = useState([]);
  const [garages, setGarages]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showForm, setShowForm]   = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]         = useState('');
  const [success, setSuccess]     = useState('');

  const [form, setForm] = useState({
    vehicleId: '', garageId: '', serviceType: '', preferredDate: '', description: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [reqRes, vehRes, garRes] = await Promise.all([
        serviceRequestAPI.getAll(),
        vehicleAPI.getAll(),
        garageAPI.getApproved(),
      ]);
      setRequests(reqRes.data.requests);
      setVehicles(vehRes.data.vehicles);
      setGarages(garRes.data.garages);
    } catch {
      setError('Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      await serviceRequestAPI.create(form);
      setSuccess('Service request submitted! The garage will review and respond.');
      setShowForm(false);
      setForm({ vehicleId: '', garageId: '', serviceType: '', preferredDate: '', description: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  const cancel = async (id) => {
    if (!window.confirm('Cancel this service request?')) return;
    await serviceRequestAPI.cancel(id);
    load();
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Service Requests</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
        >
          {showForm ? '✕ Cancel' : '+ New Request'}
        </button>
      </div>

      {success && <div className="bg-green-50 border border-green-300 text-green-700 rounded-lg p-4">{success}</div>}
      {error   && <div className="bg-red-50 border border-red-300 text-red-700 rounded-lg p-4">{error}</div>}

      {/* ── New Request Form ── */}
      {showForm && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow p-6 border border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Submit a Service Request</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select Vehicle *</label>
                <select
                  value={form.vehicleId}
                  onChange={e => setForm(f => ({ ...f, vehicleId: e.target.value }))}
                  required
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">-- Select vehicle --</option>
                  {vehicles.map(v => (
                    <option key={v.id} value={v.id}>
                      {v.year} {v.make} {v.model} ({v.license_plate})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select Garage *</label>
                <select
                  value={form.garageId}
                  onChange={e => setForm(f => ({ ...f, garageId: e.target.value }))}
                  required
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">-- Select garage --</option>
                  {garages.map(g => (
                    <option key={g.id} value={g.id}>
                      {g.garage_name} — {g.city}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Service Type *</label>
                <select
                  value={form.serviceType}
                  onChange={e => setForm(f => ({ ...f, serviceType: e.target.value }))}
                  required
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">-- Select service --</option>
                  {SERVICE_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Preferred Date</label>
                <input
                  type="date"
                  value={form.preferredDate}
                  onChange={e => setForm(f => ({ ...f, preferredDate: e.target.value }))}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
              <textarea
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Describe the issue or service needed…"
                rows={3}
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50"
              >
                {submitting ? 'Submitting…' : 'Submit Request'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Request List ── */}
      {loading ? (
        <p className="text-gray-400 text-center py-8">Loading requests…</p>
      ) : requests.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <p className="text-gray-400">No service requests yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map(r => (
            <div key={r.id} className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <h3 className="font-semibold text-gray-900 dark:text-white">{r.service_type}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[r.status] || 'bg-gray-100 text-gray-500'}`}>
                      {r.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    🚗 {r.year} {r.make} {r.model} ({r.license_plate})
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    🏪 {r.garage_name}
                  </p>
                  {r.preferred_date && (
                    <p className="text-sm text-gray-400">📅 Preferred: {new Date(r.preferred_date).toLocaleDateString()}</p>
                  )}
                  {r.scheduled_at && (
                    <p className="text-sm text-blue-500">📆 Scheduled: {new Date(r.scheduled_at).toLocaleString()}</p>
                  )}
                  {r.estimated_cost && (
                    <p className="text-sm text-gray-500">💰 Estimated: LKR {Number(r.estimated_cost).toLocaleString()}</p>
                  )}
                  {r.final_cost && (
                    <p className="text-sm text-green-600 font-medium">✅ Final Cost: LKR {Number(r.final_cost).toLocaleString()}</p>
                  )}
                  {r.rejection_reason && (
                    <p className="text-sm text-red-500">❌ Rejected: {r.rejection_reason}</p>
                  )}
                  {r.garage_notes && (
                    <p className="text-sm text-gray-500 italic">📝 Garage notes: {r.garage_notes}</p>
                  )}
                </div>

                {['pending', 'accepted'].includes(r.status) && (
                  <button
                    onClick={() => cancel(r.id)}
                    className="px-3 py-1 bg-red-100 hover:bg-red-200 text-red-600 rounded-lg text-xs font-medium"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
