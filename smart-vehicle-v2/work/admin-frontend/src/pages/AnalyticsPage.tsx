import { motion } from 'framer-motion'
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell
} from 'recharts'
import { PageHeader, SectionCard, CardHeader } from '../components/ui'
import { mockChartData, serviceTypeData } from '../services/mockData'

const costData = mockChartData.map(d => ({ ...d, avgCost: Math.round(d.revenue / d.services) }))

const userBehavior = [
  { day: 'Mon', logins: 1240, bookings: 89 },
  { day: 'Tue', logins: 1180, bookings: 102 },
  { day: 'Wed', logins: 1350, bookings: 134 },
  { day: 'Thu', logins: 1420, bookings: 118 },
  { day: 'Fri', logins: 1560, bookings: 156 },
  { day: 'Sat', logins: 980, bookings: 78 },
  { day: 'Sun', logins: 720, bookings: 54 },
]

export default function AnalyticsPage() {
  const tooltipStyle = { fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }
  const gridStyle = { strokeDasharray: '3 3', stroke: 'rgba(0,0,0,0.05)' }
  const axisStyle = { fontSize: 11, fill: '#94a3b8' }

  return (
    <div className="p-6">
      <PageHeader title="Analytics & Insights" subtitle="Deep system performance analytics"
        actions={
          <button className="btn-secondary flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Export Report
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-4 mb-4">
        <SectionCard>
          <CardHeader title="Service Volume Trends" subtitle="Monthly service requests vs completions" />
          <div className="p-5">
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={mockChartData}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#2563eb" stopOpacity={0.15}/><stop offset="95%" stopColor="#2563eb" stopOpacity={0}/></linearGradient>
                  <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/></linearGradient>
                </defs>
                <CartesianGrid {...gridStyle} />
                <XAxis dataKey="month" tick={axisStyle} axisLine={false} tickLine={false} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="services" name="Requests" stroke="#2563eb" fill="url(#g1)" strokeWidth={2} />
                <Area type="monotone" dataKey="completed" name="Completed" stroke="#10b981" fill="url(#g2)" strokeWidth={2} strokeDasharray="4 2" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard>
          <CardHeader title="Revenue Trends" subtitle="Monthly maintenance revenue (Rs.)" />
          <div className="p-5">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={mockChartData}>
                <CartesianGrid {...gridStyle} />
                <XAxis dataKey="month" tick={axisStyle} axisLine={false} tickLine={false} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={v => `${v/1000}k`} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`Rs. ${v.toLocaleString()}`, 'Revenue']} />
                <Bar dataKey="revenue" fill="#2563eb" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard>
          <CardHeader title="User Growth" subtitle="Cumulative registered users" />
          <div className="p-5">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={mockChartData}>
                <CartesianGrid {...gridStyle} />
                <XAxis dataKey="month" tick={axisStyle} axisLine={false} tickLine={false} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="users" name="Users" stroke="#7c3aed" strokeWidth={2.5} dot={{ r: 3, fill: '#7c3aed' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard>
          <CardHeader title="User Behavior" subtitle="Daily logins and booking patterns" />
          <div className="p-5">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={userBehavior}>
                <CartesianGrid {...gridStyle} />
                <XAxis dataKey="day" tick={axisStyle} axisLine={false} tickLine={false} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="logins" name="Logins" fill="#93c5fd" radius={[3,3,0,0]} />
                <Bar dataKey="bookings" name="Bookings" fill="#2563eb" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <SectionCard>
          <CardHeader title="Service Type Distribution" subtitle="Most common maintenance types" />
          <div className="p-5">
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={serviceTypeData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value" paddingAngle={3}>
                  {serviceTypeData.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v}%`, 'Share']} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 mt-1">
              {serviceTypeData.map(d => (
                <div key={d.name} className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: d.color }} />
                  <span className="text-xs text-slate-600 dark:text-slate-400 flex-1">{d.name}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-20 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${d.value}%`, background: d.color }} />
                    </div>
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 w-8 text-right">{d.value}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SectionCard>

        <SectionCard className="col-span-2">
          <CardHeader title="Average Service Cost Trend" subtitle="Mean cost per service request by month" />
          <div className="p-5">
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={costData}>
                <CartesianGrid {...gridStyle} />
                <XAxis dataKey="month" tick={axisStyle} axisLine={false} tickLine={false} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={v => `Rs.${v}`} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`Rs. ${v}`, 'Avg Cost']} />
                <Line type="monotone" dataKey="avgCost" name="Avg Cost" stroke="#d97706" strokeWidth={2.5} dot={{ r: 4, fill: '#d97706' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>
    </div>
  )
}
