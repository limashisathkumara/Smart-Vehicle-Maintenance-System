import { motion } from 'framer-motion';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, AreaChart, Area } from 'recharts';
import { TrendingUp, DollarSign, Star, Activity } from 'lucide-react';
import { weeklyData, monthlyRevenue, serviceTypeData } from '../utils/mockData';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-lg p-3" style={{ border: '1px solid rgba(0,194,255,0.3)' }}>
      <p style={{ fontSize: '0.75rem', color: '#8fa3c0', marginBottom: '4px' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ fontSize: '0.85rem', color: p.color || '#00c2ff', fontWeight: 600, margin: 0 }}>
          {p.name}: {p.value > 1000 ? `Rs. ${p.value.toLocaleString()}` : p.value}
        </p>
      ))}
    </div>
  );
};

const kpiData = [
  { label: 'Total Revenue (Apr)', value: 'Rs. 290,000', change: '+12.4%', positive: true, icon: DollarSign, color: '#00e5a0' },
  { label: 'Avg. Job Value', value: 'Rs. 7,250', change: '+5.1%', positive: true, icon: TrendingUp, color: '#00c2ff' },
  { label: 'Customer Satisfaction', value: '4.8 / 5', change: '+0.2', positive: true, icon: Star, color: '#ffb700' },
  { label: 'Utilization Rate', value: '78%', change: '+3%', positive: true, icon: Activity, color: '#a78bfa' },
];

const performanceData = [
  { month: 'Oct', jobs: 48, revenue: 342000, customers: 38 },
  { month: 'Nov', jobs: 62, revenue: 415000, customers: 51 },
  { month: 'Dec', jobs: 55, revenue: 380000, customers: 44 },
  { month: 'Jan', jobs: 74, revenue: 520000, customers: 60 },
  { month: 'Feb', jobs: 68, revenue: 468000, customers: 55 },
  { month: 'Mar', jobs: 89, revenue: 610000, customers: 73 },
  { month: 'Apr', jobs: 41, revenue: 290000, customers: 34 },
];

export default function Analytics() {
  return (
    <div className="space-y-5 fade-in-up">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(0,229,160,0.15)', border: '1px solid rgba(0,229,160,0.3)' }}>
          <TrendingUp size={20} style={{ color: '#00e5a0' }} />
        </div>
        <div>
          <h2 style={{ fontFamily: 'Rajdhani', fontSize: '1.5rem', fontWeight: 700, color: '#e8edf5', margin: 0 }}>Analytics Dashboard</h2>
          <p style={{ fontSize: '0.8rem', color: '#8fa3c0', margin: 0 }}>Performance insights & revenue tracking</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiData.map((kpi, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            className="stat-card p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="p-2 rounded-lg" style={{ background: `${kpi.color}22`, border: `1px solid ${kpi.color}44` }}>
                <kpi.icon size={18} style={{ color: kpi.color }} />
              </div>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: kpi.positive ? '#00e5a0' : '#ff4757',
                background: kpi.positive ? 'rgba(0,229,160,0.1)' : 'rgba(255,71,87,0.1)',
                border: `1px solid ${kpi.positive ? 'rgba(0,229,160,0.3)' : 'rgba(255,71,87,0.3)'}`,
                borderRadius: 12, padding: '2px 8px' }}>
                {kpi.change}
              </span>
            </div>
            <div style={{ fontFamily: 'Rajdhani', fontSize: '1.4rem', fontWeight: 700, color: '#e8edf5', lineHeight: 1 }}>{kpi.value}</div>
            <div style={{ fontSize: '0.72rem', color: '#8fa3c0', marginTop: '0.25rem' }}>{kpi.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Performance Chart */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        className="glass rounded-xl p-5">
        <h3 style={{ fontFamily: 'Rajdhani', fontSize: '1.1rem', fontWeight: 700, color: '#e8edf5', marginBottom: '1rem' }}>
          Monthly Performance Overview
        </h3>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={performanceData}>
            <defs>
              <linearGradient id="gradRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00c2ff" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#00c2ff" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradJobs" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00e5a0" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#00e5a0" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(45,95,138,0.3)" />
            <XAxis dataKey="month" stroke="#8fa3c0" tick={{ fontSize: 11 }} />
            <YAxis yAxisId="left" stroke="#8fa3c0" tick={{ fontSize: 11 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
            <YAxis yAxisId="right" orientation="right" stroke="#8fa3c0" tick={{ fontSize: 11 }} />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: '0.75rem', color: '#8fa3c0' }} />
            <Area yAxisId="left" type="monotone" dataKey="revenue" name="Revenue (LKR)" stroke="#00c2ff" fill="url(#gradRevenue)" strokeWidth={2} />
            <Area yAxisId="right" type="monotone" dataKey="jobs" name="Jobs Completed" stroke="#00e5a0" fill="url(#gradJobs)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </motion.div>

      {/* Bottom Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Service Type Distribution */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="glass rounded-xl p-5">
          <h3 style={{ fontFamily: 'Rajdhani', fontSize: '1.1rem', fontWeight: 700, color: '#e8edf5', marginBottom: '1rem' }}>
            Service Type Distribution
          </h3>
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="50%" height={180}>
              <PieChart>
                <Pie data={serviceTypeData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value">
                  {serviceTypeData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 flex-1">
              {serviceTypeData.map((s, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: s.color, flexShrink: 0 }} />
                    <span style={{ fontSize: '0.75rem', color: '#8fa3c0' }}>{s.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div style={{ width: 60, height: 4, borderRadius: 2, background: 'rgba(45,95,138,0.3)', overflow: 'hidden' }}>
                      <div style={{ width: `${s.value}%`, height: '100%', background: s.color, borderRadius: 2 }} />
                    </div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: s.color, minWidth: 30 }}>{s.value}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Weekly Trend */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
          className="glass rounded-xl p-5">
          <h3 style={{ fontFamily: 'Rajdhani', fontSize: '1.1rem', fontWeight: 700, color: '#e8edf5', marginBottom: '1rem' }}>
            Weekly Service Volume
          </h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(45,95,138,0.3)" />
              <XAxis dataKey="day" stroke="#8fa3c0" tick={{ fontSize: 11 }} />
              <YAxis stroke="#8fa3c0" tick={{ fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="services" name="Services" radius={[4, 4, 0, 0]}>
                {weeklyData.map((entry, i) => (
                  <Cell key={i} fill={entry.services === Math.max(...weeklyData.map(d => d.services)) ? '#00c2ff' : '#1e3a5f'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>
    </div>
  );
}
