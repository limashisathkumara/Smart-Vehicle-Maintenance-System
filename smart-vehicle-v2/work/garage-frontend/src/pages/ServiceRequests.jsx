// garage-admin/garage-admin/src/pages/ServiceRequests.jsx
// Replace your existing ServiceRequests.jsx with this file.

import { useState, useEffect } from 'react';
import { serviceRequestAPI, appointmentAPI } from '../services/api';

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
  const [loading, setLoading]     = useState(true);
  const [filterStatus, setFilterStatus] = useState('');

  // Modals
  const [acceptModal, setAcceptModal]   = useState(null);  // { request }
  const [rejectModal, setRejectModal]   = useState(null);  // { request }
  const [completeModal, setCompleteModal] = useState(null); // { request }
  const [apptModal, setApptModal]       = useState(null);   // { request }

  // Accept form
  const [estimatedCost, setEstimatedCost] = useState('');
  // Reject form
  const [rejectReason, setRejectReason]   = useState('');
  // Complete form
  const [completeForm, setCompleteForm]   = useState({ finalCost: '', partsUsed: '', garageNotes: '', mileageAtService: '', nextServiceDate: '', paymentStatus: 'unpaid' });
  // Appointment form
  const [apptForm, setApptForm]           = useState({ scheduledDate: '', scheduledTime: '', bayNumber: 1, notes: '' });

  const load = () => {
    setLoading(true);
    serviceRequestAPI.getAll(filterStatus ? { status: filterStatus } : {})
      .then(res => setRequests(res.data.serviceRequests || res.data.requests || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filterStatus]);

  const handleAccept = async () => {
    await serviceRequestAPI.accept(acceptModal.request.id, { estimatedCost: parseFloat(estimatedCost) || null });
    setAcceptModal(null); setEstimatedCost(''); load();
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) return alert('Enter a rejection reason.');
    await serviceRequestAPI.reject(rejectModal.request.id, { reason: rejectReason });
    setRejectModal(null); setRejectReason(''); load();
  };

  const handleComplete = async () => {
    await serviceRequestAPI.complete(completeModal.request.id, {
      finalCost:          parseFloat(completeForm.finalCost) || 0,
      partsUsed:          completeForm.partsUsed,
      garageNotes:        completeForm.garageNotes,
      mileageAtService:   parseInt(completeForm.mileageAtService) || null,
      nextServiceDate:    completeForm.nextServiceDate || null,
      paymentStatus:      completeForm.paymentStatus,
    });
    setCompleteModal(null);
    setCompleteForm({ finalCost: '', partsUsed: '', garageNotes: '', mileageAtService: '', nextServiceDate: '', paymentStatus: 'unpaid' });
    load();
  };

  const handleCreateAppt = async () => {
    if (!apptForm.scheduledDate || !apptForm.scheduledTime) return alert('Date and time are required.');
    await appointmentAPI.create({
      serviceRequestId: apptModal.request.id,
      ...apptForm,
    });
    setApptModal(null);
    setApptForm({ scheduledDate: '', scheduledTime: '', bayNumber: 1, notes: '' });
    load();
  };

  const FILTERS = ['', 'pending', 'accepted', 'scheduled', 'in_progress', 'completed', 'rejected'];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Service Requests</h1>

        {/* Status filter */}
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-sm"
        >
          {FILTERS.map(f => (
            <option key={f} value={f}>{f ? f.replace('_', ' ') : 'All Requests'}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-gray-400 text-center py-8">Loading requests…</p>
      ) : requests.length === 0 ? (
        <p className="text-center py-10 text-gray-400">No requests found.</p>
      ) : (
        <div className="space-y-3">
          {requests.map(r => (
            <div key={r.id} className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="font-semibold text-gray-900 dark:text-white text-lg">{r.service_type}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[r.status] || ''}`}>
                      {r.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    👤 <strong>{r.owner_name}</strong> · 📞 {r.owner_phone}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    🚗 {r.make} {r.model} ({r.license_plate}) · {r.color} · {r.mileage?.toLocaleString()} km
                  </p>
                  {r.preferred_date && (
                    <p className="text-sm text-gray-400">📅 Preferred: {new Date(r.preferred_date).toLocaleDateString()}</p>
                  )}
                  {r.description && (
                    <p className="text-sm text-gray-500 italic">"{r.description}"</p>
                  )}
                  {r.estimated_cost && (
                    <p className="text-sm">💰 Estimated: LKR {Number(r.estimated_cost).toLocaleString()}</p>
                  )}
                </div>

                {/* Action buttons per status */}
                <div className="flex flex-col gap-2 min-w-[120px]">
                  {r.status === 'pending' && (
                    <>
                      <button onClick={() => setAcceptModal({ request: r })} className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm">
                        ✓ Accept
                      </button>
                      <button onClick={() => setRejectModal({ request: r })} className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm">
                        ✗ Reject
                      </button>
                    </>
                  )}
                  {r.status === 'accepted' && (
                    <button onClick={() => setApptModal({ request: r })} className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm">
                      📅 Schedule
                    </button>
                  )}
                  {['accepted', 'scheduled', 'in_progress'].includes(r.status) && (
                    <button onClick={() => setCompleteModal({ request: r })} className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm">
                      ✅ Complete
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Accept Modal ── */}
      {acceptModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="font-semibold text-lg text-gray-900 dark:text-white mb-4">Accept Request</h3>
            <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Estimated Cost (LKR)</label>
            <input
              type="number"
              value={estimatedCost}
              onChange={e => setEstimatedCost(e.target.value)}
              placeholder="Optional"
              className="w-full border rounded-lg px-3 py-2 mb-4 dark:bg-gray-700 dark:text-white dark:border-gray-600"
            />
            <div className="flex gap-3">
              <button onClick={handleAccept} className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg">Confirm Accept</button>
              <button onClick={() => setAcceptModal(null)} className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white py-2 rounded-lg">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Reject Modal ── */}
      {rejectModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="font-semibold text-lg text-gray-900 dark:text-white mb-4">Reject Request</h3>
            <textarea
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              placeholder="Enter reason for rejection…"
              rows={3}
              className="w-full border rounded-lg px-3 py-2 mb-4 dark:bg-gray-700 dark:text-white dark:border-gray-600 resize-none"
            />
            <div className="flex gap-3">
              <button onClick={handleReject} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg">Confirm Reject</button>
              <button onClick={() => setRejectModal(null)} className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white py-2 rounded-lg">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Appointment Modal ── */}
      {apptModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="font-semibold text-lg text-gray-900 dark:text-white mb-4">Schedule Appointment</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Date *</label>
                <input type="date" value={apptForm.scheduledDate} onChange={e => setApptForm(f => ({ ...f, scheduledDate: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Time *</label>
                <input type="time" value={apptForm.scheduledTime} onChange={e => setApptForm(f => ({ ...f, scheduledTime: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Bay Number</label>
                <input type="number" min={1} value={apptForm.bayNumber} onChange={e => setApptForm(f => ({ ...f, bayNumber: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Notes</label>
                <textarea value={apptForm.notes} onChange={e => setApptForm(f => ({ ...f, notes: e.target.value }))} rows={2}
                  className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white dark:border-gray-600 resize-none" />
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={handleCreateAppt} className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2 rounded-lg">Schedule</button>
              <button onClick={() => setApptModal(null)} className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white py-2 rounded-lg">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Complete Modal ── */}
      {completeModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="font-semibold text-lg text-gray-900 dark:text-white mb-4">Mark Service Complete</h3>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Final Cost (LKR) *</label>
                  <input type="number" value={completeForm.finalCost} onChange={e => setCompleteForm(f => ({ ...f, finalCost: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white dark:border-gray-600" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Mileage at Service</label>
                  <input type="number" value={completeForm.mileageAtService} onChange={e => setCompleteForm(f => ({ ...f, mileageAtService: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white dark:border-gray-600" />
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Parts Used</label>
                <input type="text" value={completeForm.partsUsed} onChange={e => setCompleteForm(f => ({ ...f, partsUsed: e.target.value }))}
                  placeholder="e.g. Oil filter, Engine oil 5W-30"
                  className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Garage Notes</label>
                <textarea value={completeForm.garageNotes} onChange={e => setCompleteForm(f => ({ ...f, garageNotes: e.target.value }))} rows={2}
                  className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white dark:border-gray-600 resize-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Next Service Date</label>
                  <input type="date" value={completeForm.nextServiceDate} onChange={e => setCompleteForm(f => ({ ...f, nextServiceDate: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white dark:border-gray-600" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Payment Status</label>
                  <select value={completeForm.paymentStatus} onChange={e => setCompleteForm(f => ({ ...f, paymentStatus: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white dark:border-gray-600">
                    <option value="unpaid">Unpaid</option>
                    <option value="partial">Partial</option>
                    <option value="paid">Paid</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={handleComplete} className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-medium">
                ✅ Mark Complete
              </button>
              <button onClick={() => setCompleteModal(null)} className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white py-2 rounded-lg">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
