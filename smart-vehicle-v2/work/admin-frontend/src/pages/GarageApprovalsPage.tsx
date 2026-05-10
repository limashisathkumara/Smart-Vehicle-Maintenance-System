// admin-frontend/src/pages/GarageApprovalsPage.tsx
import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { adminAPI } from '../services/api'

interface Garage {
  id: number
  garage_name: string
  owner_name: string
  user_email: string
  user_phone: string
  service_type: string
  city: string
  district: string
  address: string
  business_registration_no: string
  opening_hours: string
  description: string
  services_offered: string
  approval_status: string
  created_at: string
}

const SERVICE_TYPE_LABELS: Record<string, string> = {
  garage: 'Garage', service_center: 'Service Center', tyre_center: 'Tyre Center',
  wash_center: 'Wash Center', repair_center: 'Repair Center', other: 'Other',
}

export default function GarageApprovalsPage() {
  const [garages, setGarages]         = useState<Garage[]>([])
  const [loading, setLoading]         = useState(true)
  const [filter, setFilter]           = useState('pending')
  const [selected, setSelected]       = useState<Garage | null>(null)
  const [showDetail, setShowDetail]   = useState(false)
  const [showReject, setShowReject]   = useState(false)
  const [rejectId, setRejectId]       = useState<number | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [processing, setProcessing]   = useState(false)

  const fetchGarages = useCallback(async () => {
    setLoading(true)
    try {
      const res = await adminAPI.getGarages(filter !== 'all' ? filter : undefined)
      setGarages(res.data.garages || [])
    } catch { toast.error('Failed to load garage registrations.') }
    finally { setLoading(false) }
  }, [filter])

  useEffect(() => { fetchGarages() }, [fetchGarages])

  const handleApprove = async (id: number) => {
    if (!confirm('Approve this garage registration?')) return
    setProcessing(true)
    try {
      await adminAPI.approveGarage(id)
      toast.success('Garage approved! The owner can now log in.')
      fetchGarages()
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to approve garage.')
    } finally { setProcessing(false) }
  }

  const handleRejectSubmit = async () => {
    if (!rejectReason.trim()) { toast.error('Please enter a rejection reason.'); return }
    if (!rejectId) return
    setProcessing(true)
    try {
      await adminAPI.rejectGarage(rejectId, rejectReason)
      toast.success('Garage registration rejected.')
      setShowReject(false)
      setRejectReason('')
      setRejectId(null)
      fetchGarages()
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to reject garage.')
    } finally { setProcessing(false) }
  }

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
      approved: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
      rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
    }
    return map[status] || 'bg-gray-100 text-gray-700'
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Garage Approvals</h1>
          <p className="text-slate-400 text-sm mt-1">Review and approve garage / service center registrations</p>
        </div>
        <button onClick={fetchGarages} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm transition-colors">
          ↻ Refresh
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {['pending', 'approved', 'rejected', 'all'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize
              ${filter === f ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-slate-400 py-12 text-center">Loading…</div>
      ) : garages.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <div className="text-4xl mb-3">🏢</div>
          <p>No {filter !== 'all' ? filter : ''} garage registrations found.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-900 text-slate-400 text-left">
                <th className="px-4 py-3 font-medium">Garage Name</th>
                <th className="px-4 py-3 font-medium">Owner</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium">Service Type</th>
                <th className="px-4 py-3 font-medium">City</th>
                <th className="px-4 py-3 font-medium">Submitted</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {garages.map(g => (
                <tr key={g.id} className="bg-slate-900/50 hover:bg-slate-800/60 transition-colors">
                  <td className="px-4 py-3 font-semibold text-white">{g.garage_name}</td>
                  <td className="px-4 py-3 text-slate-300">{g.owner_name}</td>
                  <td className="px-4 py-3 text-slate-400">{g.user_email}</td>
                  <td className="px-4 py-3 text-slate-400">{g.user_phone || '—'}</td>
                  <td className="px-4 py-3 text-slate-300">{SERVICE_TYPE_LABELS[g.service_type] || g.service_type}</td>
                  <td className="px-4 py-3 text-slate-400">{g.city || '—'}</td>
                  <td className="px-4 py-3 text-slate-400">{new Date(g.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold capitalize ${statusBadge(g.approval_status)}`}>
                      {g.approval_status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button onClick={() => { setSelected(g); setShowDetail(true) }}
                        className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded text-xs transition-colors">
                        View
                      </button>
                      {g.approval_status === 'pending' && (
                        <>
                          <button onClick={() => handleApprove(g.id)} disabled={processing}
                            className="px-3 py-1 bg-green-600 hover:bg-green-500 text-white rounded text-xs transition-colors disabled:opacity-50">
                            Approve
                          </button>
                          <button onClick={() => { setRejectId(g.id); setShowReject(true) }} disabled={processing}
                            className="px-3 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-xs transition-colors disabled:opacity-50">
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Modal */}
      {showDetail && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-slate-900 rounded-2xl w-full max-w-lg border border-slate-700 shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between p-6 border-b border-slate-800">
              <h2 className="text-lg font-bold text-white">{selected.garage_name}</h2>
              <button onClick={() => setShowDetail(false)} className="text-slate-400 hover:text-white text-xl">✕</button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              {[
                ['Owner Name', selected.owner_name],
                ['Email', selected.user_email],
                ['Phone', selected.user_phone || '—'],
                ['Service Type', SERVICE_TYPE_LABELS[selected.service_type] || selected.service_type],
                ['Business Reg. No.', selected.business_registration_no || '—'],
                ['Address', selected.address || '—'],
                ['City', selected.city || '—'],
                ['District', selected.district || '—'],
                ['Contact Number', (selected as any).contact_number || '—'],
                ['Opening Hours', selected.opening_hours || '—'],
                ['Services Offered', selected.services_offered || '—'],
                ['Description', selected.description || '—'],
                ['Status', selected.approval_status],
                ['Submitted', new Date(selected.created_at).toLocaleString()],
              ].map(([k, v]) => (
                <div key={k as string} className="flex gap-4">
                  <span className="text-slate-400 w-40 shrink-0">{k}</span>
                  <span className="text-slate-200 font-medium">{v}</span>
                </div>
              ))}
            </div>
            <div className="p-6 border-t border-slate-800 flex gap-3 justify-end">
              {selected.approval_status === 'pending' && (
                <>
                  <button onClick={() => { setShowDetail(false); handleApprove(selected.id) }}
                    className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg text-sm font-medium">
                    ✓ Approve
                  </button>
                  <button onClick={() => { setShowDetail(false); setRejectId(selected.id); setShowReject(true) }}
                    className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium">
                    ✕ Reject
                  </button>
                </>
              )}
              <button onClick={() => setShowDetail(false)} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showReject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-slate-900 rounded-2xl w-full max-w-md border border-slate-700 shadow-2xl">
            <div className="p-6 border-b border-slate-800">
              <h2 className="text-lg font-bold text-white">Reject Garage Registration</h2>
              <p className="text-slate-400 text-sm mt-1">Please provide a reason for rejection. This will be shown to the garage owner.</p>
            </div>
            <div className="p-6">
              <label className="block text-slate-300 text-sm font-medium mb-2">Rejection Reason *</label>
              <textarea
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                rows={4}
                placeholder="e.g. Incomplete business registration documents..."
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white text-sm resize-none focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="p-6 border-t border-slate-800 flex gap-3 justify-end">
              <button onClick={() => { setShowReject(false); setRejectReason(''); setRejectId(null) }}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm">
                Cancel
              </button>
              <button onClick={handleRejectSubmit} disabled={processing || !rejectReason.trim()}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                {processing ? 'Rejecting…' : 'Reject Registration'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
