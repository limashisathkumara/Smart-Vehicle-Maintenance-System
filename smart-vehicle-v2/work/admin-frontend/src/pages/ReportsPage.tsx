import { useState } from 'react'
import { motion } from 'framer-motion'
import { PageHeader, SectionCard } from '../components/ui'
import toast from 'react-hot-toast'
import api from '../services/api'

const reportTypes = [
  {
    id: 'user-activity',
    title: 'User Activity Report',
    desc: 'Login patterns, active/inactive users, registration trends',
    icon: '👥',
    color: 'bg-blue-50 dark:bg-blue-950/30 text-blue-600',
    endpoint: '/admin/reports/user-activity',
  },
  {
    id: 'service-usage',
    title: 'Service Usage Report',
    desc: 'Service frequency, types, completion rates and revenue',
    icon: '🔧',
    color: 'bg-purple-50 dark:bg-purple-950/30 text-purple-600',
    endpoint: '/admin/reports/service-usage',
  },
  {
    id: 'revenue',
    title: 'Revenue Report',
    desc: 'Maintenance costs, revenue by service center, monthly trends',
    icon: '💰',
    color: 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600',
    endpoint: '/admin/reports/revenue',
  },
  {
    id: 'vehicle-health',
    title: 'Vehicle Health Report',
    desc: 'Overdue services, service history, compliance rates',
    icon: '🚘',
    color: 'bg-amber-50 dark:bg-amber-950/30 text-amber-600',
    endpoint: '/admin/reports/vehicle-health',
  },
]

function SpinnerIcon() {
  return (
    <svg className="w-3 h-3 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.37 0 0 5.37 0 12h4z"/>
    </svg>
  )
}

export default function ReportsPage() {
  const [dateFrom,    setDateFrom]    = useState(new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0])
  const [dateTo,      setDateTo]      = useState(new Date().toISOString().split('T')[0])
  const [loading,     setLoading]     = useState<string | null>(null)

  const generateReport = async (endpoint: string, id: string, format: 'pdf' | 'csv') => {
    const key = `${id}-${format}`
    setLoading(key)
    try {
      const res = await api.get(endpoint, {
        params: { format, dateFrom, dateTo },
        responseType: 'blob',
      })

      const mimeType = format === 'pdf' ? 'application/pdf' : 'text/csv'
      const ext      = format === 'pdf' ? 'pdf' : 'csv'
      const filename = `${id}-${dateFrom}-${dateTo}.${ext}`

      const url = URL.createObjectURL(new Blob([res.data], { type: mimeType }))
      const a   = document.createElement('a')
      a.href     = url
      a.download = filename
      a.click()
      URL.revokeObjectURL(url)

      toast.success(`${format.toUpperCase()} report downloaded!`)
    } catch (err: any) {
      console.error(err)
      toast.error(`Failed to generate ${format.toUpperCase()} report. Check server logs.`)
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="p-6">
      <PageHeader title="Report Management" subtitle="Generate and export system-wide reports as PDF or CSV" />

      {/* Filters */}
      <SectionCard className="mb-6">
        <div className="p-5">
          <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white mb-4">Report Period</h3>
          <div className="grid grid-cols-2 gap-4 max-w-md">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Date From</label>
              <input
                type="date" value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
                className="input text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Date To</label>
              <input
                type="date" value={dateTo}
                onChange={e => setDateTo(e.target.value)}
                className="input text-sm"
              />
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-3">
            Selected period: <span className="text-slate-600 dark:text-slate-300 font-medium">{dateFrom} → {dateTo}</span>
          </p>
        </div>
      </SectionCard>

      {/* Report Cards */}
      <div className="grid grid-cols-2 gap-4">
        {reportTypes.map((report, i) => (
          <motion.div
            key={report.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
            className="card p-5"
          >
            <div className="flex items-start gap-4 mb-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${report.color}`}>
                {report.icon}
              </div>
              <div className="flex-1">
                <h3 className="font-display font-semibold text-slate-900 dark:text-white text-sm">{report.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{report.desc}</p>
              </div>
            </div>

            <div className="text-xs text-slate-400 mb-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg px-3 py-2">
              Period: <span className="text-slate-600 dark:text-slate-300 font-medium">{dateFrom} → {dateTo}</span>
            </div>

            <div className="flex gap-2">
              {/* PDF */}
              <button
                onClick={() => generateReport(report.endpoint, report.id, 'pdf')}
                disabled={!!loading}
                className="flex-1 py-2.5 text-xs font-semibold bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg transition-colors flex items-center justify-center gap-1.5"
              >
                {loading === `${report.id}-pdf` ? (
                  <><SpinnerIcon /> Generating...</>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Export PDF
                  </>
                )}
              </button>

              {/* CSV */}
              <button
                onClick={() => generateReport(report.endpoint, report.id, 'csv')}
                disabled={!!loading}
                className="flex-1 py-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg transition-colors flex items-center justify-center gap-1.5"
              >
                {loading === `${report.id}-csv` ? (
                  <><SpinnerIcon /> Generating...</>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Export CSV
                  </>
                )}
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
