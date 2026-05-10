// admin-frontend/src/pages/OwnershipTransfersPage.tsx
import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { adminAPI } from '../services/api'

interface Transfer {
  id: number
  vehicle_id: number
  make: string
  model: string
  license_plate: string
  year: string
  current_owner_name: string
  current_owner_email: string
  new_owner_name: string
  new_owner_email: string
  otp_verified: number
  status: string
  admin_note: string
  requested_at: string
  approved_at: string
  rejected_at: string
  transaction_ref: string
}

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  pending_otp:   { label: 'Pending OTP',   cls: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300' },
  pending_admin: { label: 'Pending Admin',  cls: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300' },
  approved:      { label: 'Approved',       cls: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' },
  rejected:      { label: 'Rejected',       cls: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' },
}

export default function OwnershipTransfersPage() {
  const [transfers, setTransfers]     = useState<Transfer[]>([])
  const [loading, setLoading]         = useState(true)
  const [filter, setFilter]           = useState('pending_admin')
  const [showReject, setShowReject]   = useState(false)
  const [rejectId, setRejectId]       = useState<number | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [processing, setProcessing]   = useState(false)
  const [selected, setSelected]       = useState<Transfer | null>(null)
  const [showDetail, setShowDetail]   = useState(false)

  const fetchTransfers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await adminAPI.getTransfers(filter !== 'all' ? filter : undefined)
      setTransfers(res.data.transfers || [])
    } catch { toast.error('Failed to load transfer requests.') }
    finally { setLoading(false) }
  }, [filter])

  useEffect(() => { fetchTransfers() }, [fetchTransfers])

  const handleApprove = async (id: number) => {
    const note = prompt('Optional: Add a note for this approval (or leave blank):') ?? undefined
    if (note === null) return // user cancelled
    setProcessing(true)
    try {
      await adminAPI.approveTransfer(id, note || undefined)
      toast.success('Transfer approved! Ownership has been updated.')
      fetchTransfers()
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to approve transfer.')
    } finally { setProcessing(false) }
  }

  const handleRejectSubmit = async () => {
    if (!rejectReason.trim()) { toast.error('Please enter a rejection reason.'); return }
    if (!rejectId) return
    setProcessing(true)
    try {
      await adminAPI.rejectTransfer(rejectId, rejectReason)
      toast.success('Transfer rejected. Ownership remains with current owner.')
      setShowReject(false); setRejectReason(''); setRejectId(null)
      fetchTransfers()
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to reject transfer.')
    } finally { setProcessing(false) }
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Ownership Transfers</h1>
          <p className="text-slate-400 text-sm mt-1">Review and approve vehicle ownership transfer requests</p>
        </div>
        <button onClick={fetchTransfers} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm transition-colors">
          ↻ Refresh
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {['pending_admin', 'pending_otp', 'approved', 'rejected', 'all'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
              ${filter === f ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
            {STATUS_LABELS[f]?.label || f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-slate-400 py-12 text-center">Loading…</div>
      ) : transfers.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <div className="text-4xl mb-3">🔄</div>
          <p>No {filter !== 'all' ? STATUS_LABELS[filter]?.label.toLowerCase() : ''} transfer requests found.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-900 text-slate-400 text-left">
                <th className="px-4 py-3 font-medium">Vehicle</th>
                <th className="px-4 py-3 font-medium">Current Owner</th>
                <th className="px-4 py-3 font-medium">New Owner Email</th>
                <th className="px-4 py-3 font-medium">Requested</th>
                <th className="px-4 py-3 font-medium">OTP Verified</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {transfers.map(t => {
                const { label, cls } = STATUS_LABELS[t.status] || { label: t.status, cls: 'bg-gray-100 text-gray-700' }
                return (
                  <tr key={t.id} className="bg-slate-900/50 hover:bg-slate-800/60 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{t.make} {t.model}</p>
                      <p className="text-xs text-slate-400 font-mono">{t.license_plate} · {t.year}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-white">{t.current_owner_name}</p>
                      <p className="text-xs text-slate-400">{t.current_owner_email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      <p>{t.new_owner_name || '—'}</p>
                      <p className="text-xs text-slate-400">{t.new_owner_email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-400">{new Date(t.requested_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      {t.otp_verified
                        ? <span className="text-green-400 font-medium">✓ Yes</span>
                        : <span className="text-slate-500">✗ No</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${cls}`}>{label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => { setSelected(t); setShowDetail(true) }}
                          className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded text-xs transition-colors">
                          View
                        </button>
                        {t.status === 'pending_admin' && (
                          <>
                            <button onClick={() => handleApprove(t.id)} disabled={processing}
                              className="px-3 py-1 bg-green-600 hover:bg-green-500 text-white rounded text-xs disabled:opacity-50">
                              Approve
                            </button>
                            <button onClick={() => { setRejectId(t.id); setShowReject(true) }} disabled={processing}
                              className="px-3 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-xs disabled:opacity-50">
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Modal */}
      {showDetail && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-slate-900 rounded-2xl w-full max-w-lg border border-slate-700 shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between p-6 border-b border-slate-800">
              <h2 className="text-lg font-bold text-white">Transfer Request Details</h2>
              <button onClick={() => setShowDetail(false)} className="text-slate-400 hover:text-white text-xl">✕</button>
            </div>
            <div className="p-6 space-y-3 text-sm">
              {[
                ['Vehicle', `${selected.make} ${selected.model} (${selected.license_plate})`],
                ['Year', selected.year],
                ['Current Owner', selected.current_owner_name],
                ['Current Owner Email', selected.current_owner_email],
                ['New Owner', selected.new_owner_name || '—'],
                ['New Owner Email', selected.new_owner_email],
                ['OTP Verified', selected.otp_verified ? '✓ Yes' : '✗ No'],
                ['Status', STATUS_LABELS[selected.status]?.label || selected.status],
                ['Transaction Ref', selected.transaction_ref || '—'],
                ['Requested', new Date(selected.requested_at).toLocaleString()],
                selected.approved_at && ['Approved', new Date(selected.approved_at).toLocaleString()],
                selected.rejected_at && ['Rejected', new Date(selected.rejected_at).toLocaleString()],
                selected.admin_note && ['Admin Note', selected.admin_note],
              ].filter(Boolean).map(([k, v]: any) => (
                <div key={k} className="flex gap-4">
                  <span className="text-slate-400 w-44 shrink-0">{k}</span>
                  <span className="text-slate-200 font-medium">{v}</span>
                </div>
              ))}
            </div>
            <div className="p-6 border-t border-slate-800 flex gap-3 justify-end">
              {selected.status === 'pending_admin' && (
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
              <h2 className="text-lg font-bold text-white">Reject Transfer Request</h2>
              <p className="text-slate-400 text-sm mt-1">The vehicle will remain with the current owner. Both parties will be notified.</p>
            </div>
            <div className="p-6">
              <label className="block text-slate-300 text-sm font-medium mb-2">Rejection Reason *</label>
              <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)}
                rows={4} placeholder="e.g. Incomplete documentation, identity mismatch..."
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white text-sm resize-none focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="p-6 border-t border-slate-800 flex gap-3 justify-end">
              <button onClick={() => { setShowReject(false); setRejectReason(''); setRejectId(null) }}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm">Cancel</button>
              <button onClick={handleRejectSubmit} disabled={processing || !rejectReason.trim()}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                {processing ? 'Rejecting…' : 'Reject Transfer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
