import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppDispatch, useAppSelector } from '../hooks/redux'
import {
  fetchUsers, updateUserStatus, deleteUser,
  setSearch, setStatusFilter, setRoleFilter,
} from '../store/slices/usersSlice'
import { PageHeader, SearchBar, StatusBadge, EmptyState, Pagination, SectionCard } from '../components/ui'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { usersAPI } from '../services/api'

const PER_PAGE = 10

const STATUS_OPTIONS = [
  { value: 'all',      label: 'All Status' },
  { value: 'approved', label: 'Approved' },
  { value: 'pending',  label: 'Pending' },
  { value: 'blocked',  label: 'Blocked' },
  { value: 'rejected', label: 'Rejected' },
]

const ROLE_OPTIONS = [
  { value: 'all',          label: 'All Roles' },
  { value: 'owner',        label: 'Vehicle Owners' },
  { value: 'garage_admin', label: 'Garage Admins' },
  { value: 'system_admin', label: 'System Admins' },
]

const ROLE_BADGE: Record<string, string> = {
  owner:        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  garage_admin: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  system_admin: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
}

const STATUS_ACTIONS: Record<string, { label: string; next: string; cls: string }[]> = {
  approved: [{ label: 'Block',  next: 'blocked',  cls: 'bg-red-50 text-red-600 dark:bg-red-950/30 hover:bg-red-100' }],
  pending:  [
    { label: 'Approve', next: 'approved', cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 hover:bg-emerald-100' },
    { label: 'Reject',  next: 'rejected', cls: 'bg-red-50 text-red-600 dark:bg-red-950/30 hover:bg-red-100' },
  ],
  blocked:  [{ label: 'Unblock', next: 'approved', cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 hover:bg-emerald-100' }],
  rejected: [{ label: 'Approve', next: 'approved', cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 hover:bg-emerald-100' }],
}

export default function UsersPage() {
  const dispatch  = useAppDispatch()
  const { items, loading, error, search, statusFilter, roleFilter } = useAppSelector(s => s.users)
  const [page,         setPage]         = useState(1)
  const [selected,     setSelected]     = useState<number | null>(null)
  const [deleting,     setDeleting]     = useState<number | null>(null)
  const [exporting,    setExporting]    = useState(false)

  // Load on mount and when filters change
  useEffect(() => {
    dispatch(fetchUsers({
      status: statusFilter !== 'all' ? statusFilter : undefined,
      role:   roleFilter   !== 'all' ? roleFilter   : undefined,
      search: search       || undefined,
    }))
  }, [dispatch, statusFilter, roleFilter])

  // Client-side search filter (instant)
  const filtered = useMemo(() => {
    if (!search) return items
    const q = search.toLowerCase()
    return items.filter(u =>
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.phone?.toLowerCase().includes(q)
    )
  }, [items, search])

  const paginated  = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const selectedUser = items.find(u => u.id === selected)

  const handleStatusChange = async (id: number, name: string, newStatus: string) => {
    const result = await dispatch(updateUserStatus({ id, status: newStatus }))
    if (updateUserStatus.fulfilled.match(result)) {
      toast.success(`${name} — status changed to ${newStatus}`)
    } else {
      toast.error(result.payload as string || 'Failed to update')
    }
  }

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Permanently delete user "${name}"? This cannot be undone.`)) return
    setDeleting(id)
    const result = await dispatch(deleteUser(id))
    if (deleteUser.fulfilled.match(result)) {
      toast.success(`${name} deleted`)
      if (selected === id) setSelected(null)
    } else {
      toast.error(result.payload as string || 'Failed to delete')
    }
    setDeleting(null)
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      // Build CSV from current filtered data
      const headers = ['ID','Name','Email','Phone','Role','Status','Verified','Joined']
      const rows = filtered.map(u => [
        u.id, u.name, u.email, u.phone || '', u.role, u.status,
        u.is_verified ? 'Yes' : 'No',
        u.created_at ? format(new Date(u.created_at), 'yyyy-MM-dd') : '',
      ])
      const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n')
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
      const a   = document.createElement('a')
      a.href = url; a.download = `users-${new Date().toISOString().slice(0,10)}.csv`; a.click()
      URL.revokeObjectURL(url)
      toast.success('CSV exported!')
    } catch { toast.error('Export failed') }
    setExporting(false)
  }

  // Summary counts
  const counts = useMemo(() => ({
    total:    items.length,
    owners:   items.filter(u => u.role === 'owner').length,
    garages:  items.filter(u => u.role === 'garage_admin').length,
    pending:  items.filter(u => u.status === 'pending').length,
    blocked:  items.filter(u => u.status === 'blocked').length,
  }), [items])

  return (
    <div className="p-6 space-y-4">
      <PageHeader
        title="User Management"
        subtitle={`${filtered.length} users found · ${counts.pending} pending · ${counts.blocked} blocked`}
        actions={
          <button onClick={handleExport} disabled={exporting}
            className="btn-primary flex items-center gap-2 text-sm">
            {exporting ? (
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.37 0 0 5.37 0 12h4z"/>
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
            )}
            Export CSV
          </button>
        }
      />

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total Users',    value: counts.total,   cls: 'text-slate-900 dark:text-white'   },
          { label: 'Vehicle Owners', value: counts.owners,  cls: 'text-blue-600 dark:text-blue-400' },
          { label: 'Garage Admins',  value: counts.garages, cls: 'text-purple-600 dark:text-purple-400' },
          { label: 'Pending',        value: counts.pending, cls: 'text-amber-600 dark:text-amber-400' },
          { label: 'Blocked',        value: counts.blocked, cls: 'text-red-600 dark:text-red-400'   },
        ].map(c => (
          <div key={c.label} className="card p-3 text-center">
            <div className={`text-2xl font-bold font-display ${c.cls}`}>{c.value}</div>
            <div className="text-xs text-slate-400 mt-0.5">{c.label}</div>
          </div>
        ))}
      </div>

      <SectionCard>
        {/* Filters */}
        <div className="flex items-center gap-3 p-4 border-b border-slate-100 dark:border-slate-800 flex-wrap">
          <SearchBar
            value={search}
            onChange={v => { dispatch(setSearch(v)); setPage(1) }}
            placeholder="Search by name, email, phone..."
          />
          <select value={roleFilter}
            onChange={e => { dispatch(setRoleFilter(e.target.value)); setPage(1) }}
            className="input w-auto text-sm">
            {ROLE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select value={statusFilter}
            onChange={e => { dispatch(setStatusFilter(e.target.value)); setPage(1) }}
            className="input w-auto text-sm">
            {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button onClick={() => dispatch(fetchUsers({}))}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" title="Refresh">
            <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
            </svg>
          </button>
          <div className="ml-auto text-xs text-slate-400">{filtered.length} results</div>
        </div>

        {/* Error */}
        {error && (
          <div className="mx-4 my-3 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="th">User</th>
                <th className="th">Contact</th>
                <th className="th">Role</th>
                <th className="th">Vehicles</th>
                <th className="th">Status</th>
                <th className="th">Verified</th>
                <th className="th">Joined</th>
                <th className="th">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="table-row">
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j} className="td">
                        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse"/>
                      </td>
                    ))}
                  </tr>
                ))
              ) : paginated.length === 0 ? (
                <tr><td colSpan={8}>
                  <EmptyState title="No users found" message="Try adjusting your search or filters"/>
                </td></tr>
              ) : paginated.map((user, i) => (
                <motion.tr key={user.id}
                  initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }} className="table-row">

                  {/* User */}
                  <td className="td">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                        {user.name.split(' ').map((n: string) => n[0]).join('').slice(0,2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium text-slate-900 dark:text-white text-sm">{user.name}</div>
                        <div className="text-[11px] text-slate-400">ID: {user.id}</div>
                      </div>
                    </div>
                  </td>

                  {/* Contact */}
                  <td className="td">
                    <div className="text-xs text-slate-700 dark:text-slate-300">{user.email}</div>
                    <div className="text-[11px] text-slate-400">{user.phone || '—'}</div>
                  </td>

                  {/* Role */}
                  <td className="td">
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${ROLE_BADGE[user.role] || ''}`}>
                      {user.role === 'owner' ? 'Owner' : user.role === 'garage_admin' ? 'Garage' : 'Admin'}
                    </span>
                  </td>

                  {/* Vehicles */}
                  <td className="td">
                    <span className="badge-blue">{user.vehicles ?? '—'}</span>
                  </td>

                  {/* Status */}
                  <td className="td"><StatusBadge status={user.status}/></td>

                  {/* Verified */}
                  <td className="td">
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${user.is_verified ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}>
                      {user.is_verified ? '✓ Yes' : 'No'}
                    </span>
                  </td>

                  {/* Joined */}
                  <td className="td text-xs text-slate-500">
                    {user.created_at ? format(new Date(user.created_at), 'MMM d, yyyy') : '—'}
                  </td>

                  {/* Actions */}
                  <td className="td">
                    <div className="flex items-center gap-1 flex-wrap">
                      <button onClick={() => setSelected(selected === user.id ? null : user.id)}
                        className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                        {selected === user.id ? 'Close' : 'View'}
                      </button>
                      {(STATUS_ACTIONS[user.status] || []).map(action => (
                        <button key={action.next}
                          onClick={() => handleStatusChange(user.id, user.name, action.next)}
                          className={`text-xs px-2.5 py-1 rounded-lg transition-colors ${action.cls}`}>
                          {action.label}
                        </button>
                      ))}
                      {user.role !== 'system_admin' && (
                        <button
                          onClick={() => handleDelete(user.id, user.name)}
                          disabled={deleting === user.id}
                          className="text-xs px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 hover:bg-red-100 transition-colors disabled:opacity-50">
                          {deleting === user.id ? '...' : 'Delete'}
                        </button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} total={filtered.length} perPage={PER_PAGE} onChange={setPage}/>
      </SectionCard>

      {/* Detail panel */}
      <AnimatePresence>
        {selectedUser && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
            className="card p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-bold">
                  {selectedUser.name.split(' ').map((n: string) => n[0]).join('').slice(0,2).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-display font-semibold text-slate-900 dark:text-white text-lg">{selectedUser.name}</h3>
                  <p className="text-xs text-slate-400">{selectedUser.email}</p>
                </div>
              </div>
              <button onClick={() => setSelected(null)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">✕</button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              {[
                { label: 'User ID',      value: `#${selectedUser.id}` },
                { label: 'Phone',        value: selectedUser.phone || '—' },
                { label: 'Role',         value: selectedUser.role },
                { label: 'Status',       value: <StatusBadge status={selectedUser.status}/> },
                { label: 'Verified',     value: selectedUser.is_verified ? '✓ Verified' : 'Not verified' },
                { label: 'Auth',         value: selectedUser.auth_provider },
                { label: 'Vehicles',     value: selectedUser.vehicles ?? '—' },
                { label: 'Joined',       value: selectedUser.created_at ? format(new Date(selectedUser.created_at), 'MMM d, yyyy') : '—' },
              ].map(f => (
                <div key={f.label}>
                  <div className="text-xs text-slate-400 mb-1">{f.label}</div>
                  <div className="font-medium text-slate-900 dark:text-white">{f.value}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-2 flex-wrap">
              {(STATUS_ACTIONS[selectedUser.status] || []).map(action => (
                <button key={action.next}
                  onClick={() => handleStatusChange(selectedUser.id, selectedUser.name, action.next)}
                  className={`text-sm px-4 py-2 rounded-lg font-medium transition-colors ${action.cls}`}>
                  {action.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}