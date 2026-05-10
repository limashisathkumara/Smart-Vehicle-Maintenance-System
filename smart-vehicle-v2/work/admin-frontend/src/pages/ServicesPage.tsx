import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useAppDispatch, useAppSelector } from '../hooks/redux'
import { setSearch, setStatusFilter, setTypeFilter } from '../store/slices/servicesSlice'
import { PageHeader, SearchBar, StatusBadge, EmptyState, Pagination, SectionCard } from '../components/ui'
import { format } from 'date-fns'

const PER_PAGE = 12

export default function ServicesPage() {
  const dispatch = useAppDispatch()
  const { items, search, statusFilter, typeFilter } = useAppSelector(s => s.services)
  const [page, setPage] = useState(1)

  const serviceTypes = useMemo(() => ['all', ...Array.from(new Set(items.map(s => s.type)))], [items])

  const filtered = useMemo(() => items.filter(s => {
    const matchSearch = s.vehiclePlate.toLowerCase().includes(search.toLowerCase()) ||
      s.ownerName.toLowerCase().includes(search.toLowerCase()) ||
      s.centerName.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || s.status === statusFilter
    const matchType = typeFilter === 'all' || s.type === typeFilter
    return matchSearch && matchStatus && matchType
  }), [items, search, statusFilter, typeFilter])

  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const stats = useMemo(() => ({
    completed: items.filter(s => s.status === 'completed').length,
    inProgress: items.filter(s => s.status === 'in-progress').length,
    pending: items.filter(s => s.status === 'pending').length,
    overdue: items.filter(s => s.status === 'overdue').length,
  }), [items])

  return (
    <div className="p-6">
      <PageHeader title="Service Monitoring" subtitle={`${filtered.length} service records`} />

      <div className="grid grid-cols-4 gap-3 mb-4">
        {[
          { label: 'Completed', value: stats.completed, cls: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'In Progress', value: stats.inProgress, cls: 'text-blue-600 dark:text-blue-400' },
          { label: 'Pending', value: stats.pending, cls: 'text-amber-600 dark:text-amber-400' },
          { label: 'Overdue', value: stats.overdue, cls: 'text-red-600 dark:text-red-400' },
        ].map(stat => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="card p-4 text-center">
            <div className={`font-display text-2xl font-bold ${stat.cls}`}>{stat.value}</div>
            <div className="text-xs text-slate-500 mt-1">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      <SectionCard>
        <div className="flex items-center gap-3 p-4 border-b border-slate-100 dark:border-slate-800 flex-wrap">
          <SearchBar value={search} onChange={v => { dispatch(setSearch(v)); setPage(1) }} placeholder="Search by plate, owner, center..." />
          <select value={statusFilter} onChange={e => { dispatch(setStatusFilter(e.target.value)); setPage(1) }} className="input w-auto text-sm">
            <option value="all">All Status</option>
            <option value="completed">Completed</option>
            <option value="in-progress">In Progress</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
          </select>
          <select value={typeFilter} onChange={e => { dispatch(setTypeFilter(e.target.value)); setPage(1) }} className="input w-auto text-sm">
            {serviceTypes.map(t => <option key={t} value={t}>{t === 'all' ? 'All Types' : t}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="th">Service ID</th>
                <th className="th">Vehicle</th>
                <th className="th">Owner</th>
                <th className="th">Service Center</th>
                <th className="th">Type</th>
                <th className="th">Status</th>
                <th className="th">Date</th>
                <th className="th">Cost</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr><td colSpan={8}><EmptyState title="No services found" /></td></tr>
              ) : paginated.map((s, i) => (
                <motion.tr key={s.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                  className="table-row">
                  <td className="td"><span className="font-mono text-xs text-slate-500">{s.id}</span></td>
                  <td className="td"><span className="font-mono font-semibold text-blue-700 dark:text-blue-400 text-sm">{s.vehiclePlate}</span></td>
                  <td className="td text-sm">{s.ownerName}</td>
                  <td className="td text-xs text-slate-600 dark:text-slate-400">{s.centerName}</td>
                  <td className="td"><span className="badge-blue text-xs">{s.type}</span></td>
                  <td className="td"><StatusBadge status={s.status} /></td>
                  <td className="td text-xs">{format(new Date(s.date), 'MMM d, yyyy')}</td>
                  <td className="td text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Rs. {s.cost.toLocaleString()}
                  </td>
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
