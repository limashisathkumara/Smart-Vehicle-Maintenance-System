import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { PageHeader, SearchBar, EmptyState, Pagination, SectionCard } from '../components/ui'
import { mockAuditLogs } from '../services/mockData'
import { format } from 'date-fns'

const PER_PAGE = 10

const actionColors: Record<string, string> = {
  'User Deactivated': 'badge-red',
  'Service Center Approved': 'badge-green',
  'User Activated': 'badge-green',
  'Service Center Rejected': 'badge-red',
  'Settings Updated': 'badge-blue',
  'Report Generated': 'badge-blue',
  'User Details Viewed': 'badge-gray',
  'Password Reset': 'badge-yellow',
}

export default function AuditLogsPage() {
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [page, setPage] = useState(1)

  const actions = useMemo(() => ['all', ...Array.from(new Set(mockAuditLogs.map(l => l.action)))], [])

  const filtered = useMemo(() => mockAuditLogs.filter(l => {
    const matchSearch = l.action.toLowerCase().includes(search.toLowerCase()) ||
      l.targetId.toLowerCase().includes(search.toLowerCase()) ||
      l.details.toLowerCase().includes(search.toLowerCase())
    const matchAction = actionFilter === 'all' || l.action === actionFilter
    return matchSearch && matchAction
  }), [search, actionFilter])

  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  return (
    <div className="p-6">
      <PageHeader title="Audit Logs" subtitle="Complete trail of all administrative actions"
        actions={
          <button className="btn-secondary flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Export Logs
          </button>
        }
      />

      <SectionCard>
        <div className="flex items-center gap-3 p-4 border-b border-slate-100 dark:border-slate-800 flex-wrap">
          <SearchBar value={search} onChange={v => { setSearch(v); setPage(1) }} placeholder="Search actions, targets..." />
          <select value={actionFilter} onChange={e => { setActionFilter(e.target.value); setPage(1) }} className="input w-auto text-sm">
            {actions.map(a => <option key={a} value={a}>{a === 'all' ? 'All Actions' : a}</option>)}
          </select>
          <div className="ml-auto text-xs text-slate-400">{filtered.length} entries</div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="th">Log ID</th>
                <th className="th">Timestamp</th>
                <th className="th">Admin</th>
                <th className="th">Action</th>
                <th className="th">Target</th>
                <th className="th">Details</th>
                <th className="th">IP Address</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr><td colSpan={7}><EmptyState title="No audit logs found" /></td></tr>
              ) : paginated.map((log, i) => (
                <motion.tr key={log.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                  className="table-row">
                  <td className="td"><span className="font-mono text-xs text-slate-400">{log.id}</span></td>
                  <td className="td">
                    <div className="text-xs text-slate-700 dark:text-slate-300">{format(new Date(log.timestamp), 'MMM d, yyyy')}</div>
                    <div className="text-[11px] text-slate-400">{format(new Date(log.timestamp), 'HH:mm:ss')}</div>
                  </td>
                  <td className="td">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-[10px] font-bold">SA</div>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{log.adminName}</span>
                    </div>
                  </td>
                  <td className="td"><span className={actionColors[log.action] || 'badge-gray'}>{log.action}</span></td>
                  <td className="td">
                    <div className="text-xs text-slate-600 dark:text-slate-400">{log.target}</div>
                    <div className="font-mono text-[11px] text-blue-600 dark:text-blue-400">{log.targetId}</div>
                  </td>
                  <td className="td text-xs text-slate-500 max-w-xs truncate">{log.details}</td>
                  <td className="td"><span className="font-mono text-[11px] text-slate-400">{log.ipAddress}</span></td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} total={filtered.length} perPage={PER_PAGE} onChange={setPage} />
      </SectionCard>
    </div>
  )
}
