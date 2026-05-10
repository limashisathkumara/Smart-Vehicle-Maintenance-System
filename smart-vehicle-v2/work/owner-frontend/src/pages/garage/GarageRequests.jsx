import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, Wrench, User, Car, DollarSign, X } from 'lucide-react';
import { garageAPI } from '../../services/api';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

const STATUS_CFG = {
  pending:   { cls: 'badge-amber',  label: 'Pending'   },
  accepted:  { cls: 'badge-blue',   label: 'Accepted'  },
  rejected:  { cls: 'badge-red',    label: 'Rejected'  },
  completed: { cls: 'badge-green',  label: 'Completed' },
  cancelled: { cls: 'badge-slate',  label: 'Cancelled' },
};

function ActionModal({ request, onClose, onUpdated }) {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [saving, setSaving] = useState(false);

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      await garageAPI.updateRequest(request.id, data);
      toast.success(`Request ${data.status}!`);
      onUpdated();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update.');
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose}/>
      <div className="relative w-full max-w-md card p-6 animate-scale-in">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Update Request</h2>
          <button onClick={onClose}><X className="w-5 h-5 text-slate-400"/></button>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700 mb-4 text-sm">
          <p className="font-semibold text-slate-800 dark:text-slate-200">{request.service_type}</p>
          <p className="text-slate-500 mt-0.5">{request.make} {request.model} · {request.license_plate}</p>
          <p className="text-slate-500">Owner: {request.owner_name}</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Action *</label>
            <select {...register('status', { required: true })} className="input" defaultValue={request.status === 'pending' ? 'accepted' : 'completed'}>
              {request.status === 'pending' && <option value="accepted">Accept</option>}
              {request.status === 'pending' && <option value="rejected">Reject</option>}
              {request.status === 'accepted' && <option value="completed">Mark Completed</option>}
            </select>
          </div>

          <div>
            <label className="label">Scheduled Date/Time</label>
            <input {...register('scheduled_at')} type="datetime-local" className="input"/>
          </div>

          <div>
            <label className="label">Cost (LKR)</label>
            <input {...register('cost')} type="number" min="0" step="0.01" className="input" placeholder="0.00"/>
          </div>

          <div>
            <label className="label">Parts Used</label>
            <input {...register('parts_used')} className="input" placeholder="e.g. Oil filter, 4L synthetic oil"/>
          </div>

          <div>
            <label className="label">Notes</label>
            <textarea {...register('garage_notes')} rows={2} className="input resize-none" placeholder="Internal notes..."/>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary !w-auto px-5">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? <><Spinner size="sm"/> Saving…</> : 'Update Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function GarageRequests() {
  const [requests, setRequests] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState('');
  const [modal,    setModal]    = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const r = await garageAPI.getRequests(filter ? { status: filter } : {});
      setRequests(r.data.requests || []);
    } catch { toast.error('Failed to load requests'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [filter]);

  const actionable = ['pending', 'accepted'];

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Service Requests</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{requests.length} requests</p>
        </div>
        <select value={filter} onChange={e => setFilter(e.target.value)} className="input !w-auto text-sm">
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><Spinner size="xl"/></div>
      ) : requests.length === 0 ? (
        <div className="card p-16 text-center">
          <Wrench className="w-10 h-10 text-slate-300 mx-auto mb-3"/>
          <p className="text-slate-500">No service requests found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map(r => {
            const cfg = STATUS_CFG[r.status] || STATUS_CFG.pending;
            return (
              <div key={r.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <p className="font-bold text-slate-900 dark:text-slate-100">{r.service_type}</p>
                      <span className={`badge ${cfg.cls} text-xs`}>{cfg.label}</span>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1.5"><Car className="w-3.5 h-3.5"/> {r.make} {r.model} ({r.license_plate})</span>
                      <span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5"/> {r.owner_name}</span>
                      {r.preferred_date && <span className="flex items-center gap-1.5">📅 Preferred: {new Date(r.preferred_date).toLocaleDateString('en-GB')}</span>}
                      {r.cost && <span className="flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5"/> LKR {parseFloat(r.cost).toLocaleString()}</span>}
                    </div>
                    {r.description && <p className="text-sm text-slate-400 mt-2 italic">"{r.description}"</p>}
                    {r.garage_notes && <p className="text-xs text-slate-500 mt-1.5 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded">Notes: {r.garage_notes}</p>}
                    {r.parts_used   && <p className="text-xs text-slate-500 mt-1">Parts: {r.parts_used}</p>}
                  </div>
                  {actionable.includes(r.status) && (
                    <button
                      onClick={() => setModal(r)}
                      className="btn-primary !w-auto px-4 py-1.5 text-xs shrink-0"
                    >
                      Update
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal && (
        <ActionModal
          request={modal}
          onClose={() => setModal(null)}
          onUpdated={load}
        />
      )}
    </div>
  );
}
