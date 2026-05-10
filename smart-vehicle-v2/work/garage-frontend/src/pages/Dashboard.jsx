import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  ClipboardList, Clock, CheckCircle2, CalendarClock,
  TrendingUp, Zap, RefreshCw, Users, DollarSign,
  AlertCircle, Car,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { dashboardAPI } from '../services/api';

const COLORS = ['#00c2ff','#00e5a0','#ff6b35','#a78bfa','#ffb700','#8fa3c0'];

const StatCard = ({ icon: Icon, label, value, sub, color, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
    className="stat-card p-5"
  >
    <div className="flex items-start justify-between">
      <div>
        <p style={{ fontSize:'0.72rem', fontWeight:600, letterSpacing:'0.1em', textTransform:'uppercase', color:'#8fa3c0', marginBottom:'0.5rem' }}>
          {label}
        </p>
        <p style={{ fontFamily:'Rajdhani', fontSize:'2.5rem', fontWeight:700, color:'#e8edf5', lineHeight:1 }}>
          {value}
        </p>
        {sub && <p style={{ fontSize:'0.75rem', color:'#8fa3c0', marginTop:'0.25rem' }}>{sub}</p>}
      </div>
      <div className="p-3 rounded-xl" style={{ background:`${color}22`, border:`1px solid ${color}44` }}>
        <Icon size={22} style={{ color }} />
      </div>
    </div>
  </motion.div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-lg p-3" style={{ border:'1px solid rgba(0,194,255,0.3)' }}>
      <p style={{ fontSize:'0.75rem', color:'#8fa3c0', marginBottom:4 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ fontSize:'0.85rem', color:p.color, fontWeight:600, margin:0 }}>
          {p.name}: {typeof p.value === 'number' && p.value > 1000
            ? `LKR ${p.value.toLocaleString()}` : p.value}
        </p>
      ))}
    </div>
  );
};

// Status badge colors
const STATUS_COLORS = {
  pending:     '#ffb700',
  accepted:    '#00c2ff',
  scheduled:   '#a78bfa',
  in_progress: '#ff6b35',
  completed:   '#00e5a0',
  rejected:    '#ff4d4d',
};

function StatusBadge({ status }) {
  const color = STATUS_COLORS[status] || '#8fa3c0';
  return (
    <span style={{
      fontSize:'0.65rem', fontWeight:700, padding:'2px 8px',
      borderRadius:99, background:`${color}22`, color, border:`1px solid ${color}44`,
      textTransform:'capitalize', whiteSpace:'nowrap',
    }}>
      {status?.replace('_',' ')}
    </span>
  );
}

export default function Dashboard() {
  const { t } = useTranslation();
  const { user } = useApp();
  const [data,      setData]      = useState(null);

  // Time-based greeting
  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return t('goodMorning');
    if (h < 17) return t('goodAfternoon');
    return t('goodEvening');
  };
  const [loading,   setLoading]   = useState(true);
  const [refreshing,setRefreshing]= useState(false);
  const [error,     setError]     = useState(null);

  const load = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else             setLoading(true);
    setError(null);
    try {
      const res = await dashboardAPI.getStats();
      setData(res.data);
    } catch (err) {
      console.error('[Dashboard]', err);
      if (err.code === 'ERR_NETWORK' || err.message?.includes('Network Error') || err.code === 'ECONNREFUSED') {
        setError('Cannot connect to backend server. Make sure the backend is running on port 5000 (run: cd backend && npm run dev).');
      } else if (err.response?.status === 403) {
        const msg = err.response?.data?.error || '';
        if (err.response?.data?.pendingApproval) {
          setError('Your garage registration is pending System Admin approval. You will be notified once approved.');
        } else {
          setError(msg || 'Access denied. Please log in again.');
        }
      } else if (err.response?.status === 401) {
        setError('Session expired. Please log in again.');
      } else {
        setError(err.response?.data?.error || 'Failed to load dashboard data. Check backend logs.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const stats            = data?.stats            || {};
  const todayAppointments= data?.todayAppointments|| [];
  const recentRequests   = data?.recentRequests   || [];
  const serviceTypeData  = data?.serviceTypeData  || [];
  const weekly           = data?.weekly           || [];
  const monthly          = data?.monthly          || [];
  const customers        = data?.customers        || [];

  // Map weekly to chart format with friendly day labels
  const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const weeklyChart = weekly.length > 0
    ? weekly.map(w => ({
        day:      new Date(w.day_date).toLocaleDateString('en-US',{weekday:'short'}),
        services: parseInt(w.services || 0),
        revenue:  parseFloat(w.revenue || 0),
      }))
    : DAYS.map(d => ({ day:d, services:0, revenue:0 }));

  const monthlyChart = monthly.map(m => ({
    month:   m.month,
    revenue: parseFloat(m.revenue || 0),
  }));

  if (loading) return (
    <div className="flex items-center justify-center" style={{ height:'60vh' }}>
      <div className="text-center space-y-3">
        <div style={{ width:40, height:40, border:'3px solid rgba(0,194,255,0.2)',
          borderTop:'3px solid #00c2ff', borderRadius:'50%', animation:'spin 0.8s linear infinite', margin:'0 auto' }}/>
        <p style={{ color:'#8fa3c0', fontSize:'0.85rem' }}>Loading dashboard...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 fade-in-up">

      {/* Welcome banner */}
      <motion.div initial={{ opacity:0, x:-20 }} animate={{ opacity:1, x:0 }}
        className="rounded-xl p-5 flex items-center justify-between overflow-hidden"
        style={{ background:'linear-gradient(135deg, rgba(0,194,255,0.15) 0%, rgba(0,128,204,0.08) 100%)', border:'1px solid rgba(0,194,255,0.25)' }}>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{ background:'rgba(0,194,255,0.2)', border:'1px solid rgba(0,194,255,0.4)' }}>
            <Zap size={24} style={{ color:'#00c2ff' }} />
          </div>
          <div>
            <h2 style={{ fontFamily:'Rajdhani', fontSize:'1.4rem', fontWeight:700, color:'#e8edf5', margin:0 }}>
              {getGreeting()}, {user?.name?.split(' ')[0] || 'Admin'} 👋
            </h2>
            <p style={{ fontSize:'0.8rem', color:'#8fa3c0', margin:0 }}>
              {stats.pending || 0} {t('requestsNeedAttention')} · {stats.today_appointments || 0} {t('appointmentsToday')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => load(true)} disabled={refreshing}
            className="p-2 rounded-lg transition-all"
            style={{ background:'rgba(45,95,138,0.2)', border:'1px solid rgba(45,95,138,0.4)' }}>
            <RefreshCw size={16} style={{ color:'#8fa3c0', animation: refreshing ? 'spin 0.8s linear infinite' : 'none' }}/>
          </button>
          <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-lg"
            style={{ background:'rgba(0,229,160,0.1)', border:'1px solid rgba(0,229,160,0.3)' }}>
            <div style={{ width:8, height:8, borderRadius:'50%', background:'#00e5a0' }} />
            <span style={{ fontSize:'0.75rem', color:'#00e5a0', fontWeight:600 }}>{t('systemOnline')}</span>
          </div>
        </div>
      </motion.div>

      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl"
          style={{ background:'rgba(255,77,77,0.1)', border:'1px solid rgba(255,77,77,0.3)' }}>
          <AlertCircle size={18} style={{ color:'#ff4d4d' }}/>
          <span style={{ color:'#ff4d4d', fontSize:'0.85rem' }}>{error}</span>
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={ClipboardList} label={t('totalRequests')}       value={stats.total_requests    || 0} sub={t('allTimeRecords')}   color="#00c2ff" delay={0.1}/>
        <StatCard icon={Clock}         label={t('pending')}              value={stats.pending           || 0} sub={t('needsAction')}       color="#ffb700" delay={0.15}/>
        <StatCard icon={CheckCircle2}  label={t('completed')}            value={stats.completed         || 0} sub={t('allTime')}           color="#00e5a0" delay={0.2}/>
        <StatCard icon={CalendarClock} label={t('todayAppointments')} value={stats.today_appointments|| 0} sub={t('scheduledToday')}    color="#a78bfa" delay={0.25}/>
      </div>

      {/* Extra KPIs row */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={DollarSign} label={t('totalEarnings')}   value={`LKR ${parseFloat(stats.total_earnings||0).toLocaleString()}`} sub={t('fromCompletedJobs')} color="#00e5a0" delay={0.3}/>
        <StatCard icon={Users}      label={t('customers')}        value={customers.length}  sub={t('uniqueCustomers')}  color="#00c2ff" delay={0.35}/>
        <StatCard icon={Car}        label={t('scheduled')}        value={stats.scheduled||0} sub={t('upcomingJobs')}    color="#a78bfa" delay={0.4}/>
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Weekly area chart */}
        <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.3 }}
          className="glass rounded-xl p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 style={{ fontFamily:'Rajdhani', fontSize:'1.1rem', fontWeight:700, color:'#e8edf5', margin:0 }}>
              {t('weeklyServicesRevenue')}
            </h3>
<span className="badge badge-inprogress">{t('thisWeek')}</span>
          </div>
          {weeklyChart.every(w => w.services === 0) ? (
            <div style={{ height:200, display:'flex', alignItems:'center', justifyContent:'center', color:'#8fa3c0', fontSize:'0.85rem' }}>
              {t('noDataYet')}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={weeklyChart}>
                <defs>
                  <linearGradient id="gServices" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#00c2ff" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#00c2ff" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="gRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#00e5a0" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#00e5a0" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(45,95,138,0.3)"/>
                <XAxis dataKey="day"     stroke="#8fa3c0" tick={{ fontSize:11 }}/>
                <YAxis yAxisId="left"    stroke="#8fa3c0" tick={{ fontSize:11 }}/>
                <YAxis yAxisId="right"   orientation="right" stroke="#8fa3c0" tick={{ fontSize:11 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`}/>
                <Tooltip content={<CustomTooltip/>}/>
                <Area yAxisId="left"  type="monotone" dataKey="services" name="Services" stroke="#00c2ff" fill="url(#gServices)" strokeWidth={2}/>
                <Area yAxisId="right" type="monotone" dataKey="revenue"  name="Revenue"  stroke="#00e5a0" fill="url(#gRevenue)"  strokeWidth={2}/>
              </AreaChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Service types pie */}
        <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.35 }}
          className="glass rounded-xl p-5">
          <h3 style={{ fontFamily:'Rajdhani', fontSize:'1.1rem', fontWeight:700, color:'#e8edf5', marginBottom:'1rem' }}>
            Service Types
          </h3>
          {serviceTypeData.length === 0 ? (
            <div style={{ height:150, display:'flex', alignItems:'center', justifyContent:'center', color:'#8fa3c0', fontSize:'0.85rem' }}>
              {t('noDataYet')}
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie data={serviceTypeData} cx="50%" cy="50%" innerRadius={40} outerRadius={65}
                    paddingAngle={3} dataKey="value">
                    {serviceTypeData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="transparent"/>)}
                  </Pie>
                  <Tooltip content={<CustomTooltip/>}/>
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {serviceTypeData.slice(0,4).map((s, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div style={{ width:8, height:8, borderRadius:'50%', background:COLORS[i % COLORS.length] }}/>
                      <span style={{ fontSize:'0.72rem', color:'#8fa3c0' }}>{s.name}</span>
                    </div>
                    <span style={{ fontSize:'0.72rem', fontWeight:600, color:COLORS[i % COLORS.length] }}>{s.value}%</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </motion.div>
      </div>

      {/* Monthly revenue + Today's appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Monthly bar chart */}
        <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.4 }}
          className="glass rounded-xl p-5 lg:col-span-2">
          <h3 style={{ fontFamily:'Rajdhani', fontSize:'1.1rem', fontWeight:700, color:'#e8edf5', marginBottom:'1rem' }}>
            Monthly Revenue (LKR)
          </h3>
          {monthlyChart.length === 0 ? (
            <div style={{ height:180, display:'flex', alignItems:'center', justifyContent:'center', color:'#8fa3c0', fontSize:'0.85rem' }}>
              {t('noRevenueData')}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={monthlyChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(45,95,138,0.3)"/>
                <XAxis dataKey="month" stroke="#8fa3c0" tick={{ fontSize:11 }}/>
                <YAxis stroke="#8fa3c0" tick={{ fontSize:11 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`}/>
                <Tooltip content={<CustomTooltip/>}/>
                <Bar dataKey="revenue" name="Revenue" fill="#00c2ff" radius={[4,4,0,0]}
                  style={{ filter:'drop-shadow(0 4px 8px rgba(0,194,255,0.3))' }}/>
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Today's appointments — REAL DATA */}
        <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.45 }}
          className="glass rounded-xl p-5">
          <h3 style={{ fontFamily:'Rajdhani', fontSize:'1.1rem', fontWeight:700, color:'#e8edf5', marginBottom:'1rem' }}>
            Today's Schedule
          </h3>
          {todayAppointments.length === 0 ? (
            <div style={{ padding:'2rem 0', textAlign:'center' }}>
              <CalendarClock size={32} style={{ color:'#8fa3c0', margin:'0 auto 8px', opacity:0.4 }}/>
              <p style={{ color:'#8fa3c0', fontSize:'0.8rem' }}>No appointments today</p>
              <p style={{ color:'#8fa3c0', fontSize:'0.72rem', marginTop:4, opacity:0.6 }}>
                {t('ownerBookingsAppearHere')}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayAppointments.slice(0, 5).map((apt, i) => {
                const time = apt.scheduled_time || (apt.scheduled_at ? new Date(apt.scheduled_at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}) : '—');
                return (
                  <div key={apt.id || i} className="flex items-start gap-3 p-2.5 rounded-lg"
                    style={{ background:'rgba(45,95,138,0.15)', border:'1px solid rgba(45,95,138,0.25)' }}>
                    <div className="text-center shrink-0">
                      <div style={{ fontFamily:'Rajdhani', fontSize:'0.85rem', fontWeight:700, color:'#00c2ff' }}>{time}</div>
                      <div style={{ fontSize:'0.65rem', color:'#8fa3c0' }}>Bay {apt.bay_number || '—'}</div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div style={{ fontSize:'0.8rem', fontWeight:600, color:'#e8edf5' }}>{apt.owner_name}</div>
                      <div style={{ fontSize:'0.72rem', color:'#8fa3c0' }}>
                        {apt.make} {apt.model} · {apt.service_type}
                      </div>
                    </div>
                    <StatusBadge status={apt.status}/>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>

      {/* Recent Requests + Customers — side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Recent service requests */}
        <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.5 }}
          className="glass rounded-xl p-5">
          <h3 style={{ fontFamily:'Rajdhani', fontSize:'1.1rem', fontWeight:700, color:'#e8edf5', marginBottom:'1rem' }}>
            Recent Requests
          </h3>
          {recentRequests.length === 0 ? (
            <div style={{ textAlign:'center', padding:'2rem 0', color:'#8fa3c0', fontSize:'0.85rem' }}>
              {t('noRequestsYet')}
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentRequests.map((req, i) => (
                <div key={req.id || i} className="flex items-center gap-3 p-2.5 rounded-lg"
                  style={{ background:'rgba(45,95,138,0.12)', border:'1px solid rgba(45,95,138,0.2)' }}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span style={{ fontSize:'0.8rem', fontWeight:600, color:'#e8edf5' }}>{req.owner_name}</span>
                      <StatusBadge status={req.status}/>
                    </div>
                    <div style={{ fontSize:'0.72rem', color:'#8fa3c0' }}>
                      {req.make} {req.model} ({req.license_plate}) · {req.service_type}
                    </div>
                    <div style={{ fontSize:'0.68rem', color:'#8fa3c0', marginTop:2 }}>
                      {new Date(req.created_at).toLocaleDateString('en-GB')}
                    </div>
                  </div>
                  {req.estimated_cost > 0 && (
                    <span style={{ fontSize:'0.75rem', fontWeight:700, color:'#00e5a0', whiteSpace:'nowrap' }}>
                      LKR {parseFloat(req.estimated_cost).toLocaleString()}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Customers from owner bookings */}
        <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.55 }}
          className="glass rounded-xl p-5">
          <h3 style={{ fontFamily:'Rajdhani', fontSize:'1.1rem', fontWeight:700, color:'#e8edf5', marginBottom:'1rem' }}>
            Customers
          </h3>
          {customers.length === 0 ? (
            <div style={{ textAlign:'center', padding:'2rem 0' }}>
              <Users size={32} style={{ color:'#8fa3c0', margin:'0 auto 8px', opacity:0.4 }}/>
              <p style={{ color:'#8fa3c0', fontSize:'0.8rem' }}>No customers yet</p>
              <p style={{ color:'#8fa3c0', fontSize:'0.72rem', marginTop:4, opacity:0.6 }}>
                {t('vehicleOwnersAppearHere')}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {customers.slice(0, 5).map((c, i) => (
                <div key={c.id || i} className="flex items-center gap-3 p-2.5 rounded-lg"
                  style={{ background:'rgba(45,95,138,0.12)', border:'1px solid rgba(45,95,138,0.2)' }}>
                  <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                    style={{ background:`${COLORS[i % COLORS.length]}22`, border:`1px solid ${COLORS[i % COLORS.length]}44` }}>
                    <span style={{ fontSize:'0.85rem', fontWeight:700, color:COLORS[i % COLORS.length] }}>
                      {c.name?.charAt(0)?.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div style={{ fontSize:'0.82rem', fontWeight:600, color:'#e8edf5' }}>{c.name}</div>
                    <div style={{ fontSize:'0.7rem', color:'#8fa3c0', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {c.vehicles || '—'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
        <div style={{ fontSize:'0.75rem', fontWeight:700, color:'#00c2ff' }}>{c.total_services} {t('jobs')}</div>
                    <div style={{ fontSize:'0.68rem', color:'#8fa3c0' }}>
                      LKR {parseFloat(c.total_spent || 0).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
              {customers.length > 5 && (
                <p style={{ textAlign:'center', fontSize:'0.75rem', color:'#8fa3c0' }}>
                  +{customers.length - 5} {t('moreCustomers')}
                </p>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}