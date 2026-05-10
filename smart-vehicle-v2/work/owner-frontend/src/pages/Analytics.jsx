import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Area, AreaChart, RadarChart,
  PolarGrid, PolarAngleAxis, Radar,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import {
  BarChart3, TrendingUp, DollarSign, Wrench, Download, Car,
  Calendar, AlertTriangle, ChevronDown, Bell, CheckCircle,
} from 'lucide-react';
import { serviceAPI, vehicleAPI, reportAPI } from '../services/api';
import { Spinner } from '../components/common/Spinner';
import toast from 'react-hot-toast';

const PALETTE = ['#0284c7','#0ea5e9','#38bdf8','#7dd3fc','#0369a1','#075985','#0c4a6e','#bae6fd'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-[#1c2330] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 shadow-xl text-xs">
      <p className="font-bold text-slate-700 dark:text-slate-200 mb-1.5">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="flex items-center gap-1.5" style={{ color: p.color }}>
          <span className="w-2 h-2 rounded-full inline-block" style={{ background: p.color }}/>
          {p.name}: {typeof p.value === 'number' && (p.name?.toLowerCase().includes('cost') || p.name?.toLowerCase().includes('lkr'))
            ? `LKR ${p.value.toLocaleString()}` : p.value}
        </p>
      ))}
    </div>
  );
};

function KpiCard({ icon: Icon, label, value, sub, color, trend }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center`}>
          <Icon className="w-5 h-5 text-white"/>
        </div>
        {trend !== undefined && (
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${trend >= 0 ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400' : 'bg-red-50 text-red-500 dark:bg-red-900/20'}`}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{label}</p>
      <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    </div>
  );
}

const REMINDER_CFG = {
  overdue:  { dot: 'bg-red-500',    txt: 'text-red-600 dark:text-red-400',    bar: 'bg-red-500'    },
  upcoming: { dot: 'bg-amber-400',  txt: 'text-amber-600 dark:text-amber-400',bar: 'bg-amber-500'  },
  good:     { dot: 'bg-emerald-500',txt: 'text-emerald-600',                  bar: 'bg-emerald-500'},
};

export default function Analytics() {
  const { t } = useTranslation();
  const [analytics,  setAnalytics]  = useState(null);
  const [vehicles,   setVehicles]   = useState([]);
  const [selVehicle, setSelVehicle] = useState('');
  const [loading,    setLoading]    = useState(true);
  const [generating, setGenerating] = useState('');

  useEffect(() => {
    vehicleAPI.getAll().then(r => setVehicles(r.data.vehicles || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    serviceAPI.getAnalytics(selVehicle ? { vehicleId: selVehicle } : {})
      .then(r => setAnalytics(r.data))
      .catch(() => toast.error(t('common.error')))
      .finally(() => setLoading(false));
  }, [selVehicle]);

  const downloadReport = async (type) => {
    if (type === 'history' && !selVehicle) { toast.error(t('analytics.selectVehicleFirst')); return; }
    setGenerating(type);
    try {
      const res = type === 'history' ? await reportAPI.serviceHistory(selVehicle) : await reportAPI.maintenance();
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a   = document.createElement('a');
      a.href = url; a.download = type === 'history' ? 'service-history.pdf' : 'maintenance-analysis.pdf';
      a.click(); URL.revokeObjectURL(url);
      toast.success(t('analytics.pdfDownloaded'));
    } catch { toast.error(t('analytics.pdfFailed')); }
    finally { setGenerating(''); }
  };

  const summary        = analytics?.summary        || {};
  const reminderStats  = analytics?.reminders      || { overdue: 0, upcoming: 0, items: [] };
  const costByVehicle  = analytics?.costByVehicle  || [];
  const recentServices = analytics?.recentServices || [];

  const costByMonth = (analytics?.costByMonth || []).map(r => ({
    month:    r.month,
    [t('analytics.labelCost')]:     parseFloat(r.total_cost    || 0),
    [t('analytics.labelServices')]: parseInt(r.service_count || 0),
  }));

  const costByType = (analytics?.costByType || []).map(r => ({
    name:  r.service_type.length > 14 ? r.service_type.slice(0, 13)+'…' : r.service_type,
    value: parseFloat(r.total_cost || 0),
    count: parseInt(r.count || 0),
  }));

  const radarData = costByType.slice(0, 6).map(r => ({
    subject: r.name, value: r.count, fullMark: Math.max(...costByType.map(x => x.count), 1),
  }));

  return (
    <div className="space-y-6 animate-fade-up pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="page-title">{t('analytics.title')}</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{t('analytics.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select value={selVehicle} onChange={e => setSelVehicle(e.target.value)} className="input !w-auto text-sm pr-8 appearance-none">
              <option value="">{t('analytics.allVehicles')}</option>
              {vehicles.map(v => <option key={v.id} value={v.id}>{v.make} {v.model}</option>)}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none"/>
          </div>
          <button onClick={() => downloadReport('history')} disabled={!!generating}
            className="btn-secondary !w-auto px-4 text-sm gap-2">
            {generating === 'history' ? <Spinner size="sm"/> : <Download className="w-4 h-4"/>}
            {t('analytics.historyPdf')}
          </button>
          <button onClick={() => downloadReport('maintenance')} disabled={!!generating}
            className="btn-primary !w-auto px-4 text-sm gap-2">
            {generating === 'maintenance' ? <Spinner size="sm"/> : <Download className="w-4 h-4"/>}
            {t('analytics.fullReport')}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="text-center space-y-3">
            <Spinner size="xl" className="text-brand-500 mx-auto"/>
            <p className="text-sm text-slate-400">{t('common.loading')}</p>
          </div>
        </div>
      ) : (
        <>
          {/* KPI row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard icon={Wrench}        label={t('analytics.kpiServices')} value={summary.total_services || 0}                                                          color="bg-brand-600"/>
            <KpiCard icon={DollarSign}    label={t('analytics.kpiSpent')}    value={`LKR ${parseFloat(summary.total_spent||0).toLocaleString()}`}                         color="bg-emerald-600"/>
            <KpiCard icon={TrendingUp}    label={t('analytics.kpiAvg')}      value={`LKR ${parseFloat(summary.avg_cost||0).toFixed(0)}`} sub={t('analytics.perService')}  color="bg-amber-500"/>
            <KpiCard icon={AlertTriangle} label={t('analytics.kpiOverdue')}  value={reminderStats.overdue} sub={`${reminderStats.upcoming} ${t('analytics.upcoming')}`}   color="bg-red-500"/>
          </div>

          {/* Cost trend — full width */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-bold text-slate-900 dark:text-slate-100">{t('analytics.costTrend')}</h2>
                <p className="text-xs text-slate-400 mt-0.5">{t('analytics.last12Months')}</p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-brand-600 dark:text-brand-400"/>
              </div>
            </div>
            {costByMonth.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center gap-2 text-slate-400">
                <BarChart3 className="w-8 h-8 opacity-30"/>
                <p className="text-sm">{t('analytics.noData')}</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={costByMonth} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#0284c7" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#0284c7" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)"/>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} tickLine={false}/>
                  <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`}/>
                  <Tooltip content={<CustomTooltip/>}/>
                  <Area type="monotone" dataKey={t('analytics.labelCost')} stroke="#0284c7" fill="url(#areaGrad)" strokeWidth={2.5} dot={false} activeDot={{ r: 5, strokeWidth: 2 }}/>
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* 2-col: Services per month + Cost by type */}
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="card p-5">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="font-bold text-slate-900 dark:text-slate-100">{t('analytics.servicesPerMonth')}</h2>
                  <p className="text-xs text-slate-400 mt-0.5">{t('analytics.frequency')}</p>
                </div>
                <Calendar className="w-4 h-4 text-slate-400"/>
              </div>
              {costByMonth.length === 0
                ? <div className="h-48 flex items-center justify-center text-slate-400 text-sm">{t('analytics.noData')}</div>
                : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={costByMonth} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)"/>
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} tickLine={false}/>
                      <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false}/>
                      <Tooltip content={<CustomTooltip/>}/>
                      <Bar dataKey={t('analytics.labelServices')} fill="#0ea5e9" radius={[5,5,0,0]}/>
                    </BarChart>
                  </ResponsiveContainer>
                )}
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="font-bold text-slate-900 dark:text-slate-100">{t('analytics.costByType')}</h2>
                  <p className="text-xs text-slate-400 mt-0.5">{t('analytics.distribution')}</p>
                </div>
                <DollarSign className="w-4 h-4 text-slate-400"/>
              </div>
              {costByType.length === 0
                ? <div className="h-48 flex items-center justify-center text-slate-400 text-sm">{t('analytics.noData')}</div>
                : (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={costByType} cx="50%" cy="50%" outerRadius={85} innerRadius={42} dataKey="value" nameKey="name" paddingAngle={2}>
                        {costByType.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]}/>)}
                      </Pie>
                      <Tooltip formatter={v => `LKR ${parseFloat(v).toLocaleString()}`}/>
                      <Legend iconType="circle" iconSize={8} formatter={v => <span style={{ fontSize: 11 }}>{v}</span>}/>
                    </PieChart>
                  </ResponsiveContainer>
                )}
            </div>
          </div>

          {/* Cost by vehicle (only if all vehicles view) */}
          {!selVehicle && costByVehicle.length > 0 && (
            <div className="card p-5">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="font-bold text-slate-900 dark:text-slate-100">Cost by Vehicle</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Total spending per vehicle</p>
                </div>
                <Car className="w-4 h-4 text-slate-400"/>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={costByVehicle.map(v => ({
                  name:  v.vehicle_name,
                  'Total Cost': parseFloat(v.total_cost || 0),
                  Services: parseInt(v.service_count || 0),
                }))} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)"/>
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} tickLine={false}/>
                  <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`}/>
                  <Tooltip content={<CustomTooltip/>}/>
                  <Bar dataKey="Total Cost" fill="#0284c7" radius={[5,5,0,0]}/>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Service frequency radar */}
          {radarData.length > 2 && (
            <div className="card p-5">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="font-bold text-slate-900 dark:text-slate-100">{t('analytics.serviceFrequency')}</h2>
                  <p className="text-xs text-slate-400 mt-0.5">{t('analytics.serviceFrequencySub')}</p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid stroke="rgba(148,163,184,0.2)"/>
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10 }}/>
                  <Radar name={t('analytics.labelServices')} dataKey="value" stroke="#0284c7" fill="#0284c7" fillOpacity={0.2}/>
                  <Tooltip/>
                </RadarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* 2-col: Spending breakdown + Reminders */}
          <div className="grid lg:grid-cols-[1fr_320px] gap-5 items-start">

            {/* Spending breakdown table */}
            {costByType.length > 0 ? (
              <div className="card overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                  <h2 className="font-bold text-slate-900 dark:text-slate-100">{t('analytics.spendingBreakdown')}</h2>
                  <span className="text-xs text-slate-400">{t('analytics.byServiceType')}</span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(analytics.costByType || []).map((row, i) => {
                    const total = (analytics.costByType || []).reduce((s, r) => s + parseFloat(r.total_cost || 0), 0);
                    const pct   = total ? (parseFloat(row.total_cost) / total * 100) : 0;
                    return (
                      <div key={row.service_type} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                        <div className="w-3 h-3 rounded-full shrink-0" style={{ background: PALETTE[i % PALETTE.length] }}/>
                        <span className="flex-1 text-sm font-medium text-slate-700 dark:text-slate-300">{row.service_type}</span>
                        <span className="text-xs text-slate-400 shrink-0">{row.count}×</span>
                        <div className="w-24 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden shrink-0">
                          <div className="h-full rounded-full transition-all" style={{ width:`${pct}%`, background: PALETTE[i % PALETTE.length] }}/>
                        </div>
                        <span className="text-xs text-slate-400 w-8 text-right shrink-0">{pct.toFixed(0)}%</span>
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 w-32 text-right shrink-0">
                          LKR {parseFloat(row.total_cost).toLocaleString()}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="card p-10 text-center text-slate-400 text-sm">
                <BarChart3 className="w-8 h-8 opacity-30 mx-auto mb-2"/>
                {t('analytics.noData')}
              </div>
            )}

            {/* Smart Reminders sidebar */}
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between px-4 py-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center">
                    <Bell className="w-4 h-4 text-amber-600 dark:text-amber-400"/>
                  </div>
                  <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100">Service Reminders</h2>
                </div>
                <span className="text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-full">
                  {(reminderStats.items || []).length}
                </span>
              </div>

              {(reminderStats.items || []).length === 0 ? (
                <div className="px-4 py-10 text-center space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mx-auto">
                    <CheckCircle className="w-6 h-6 text-emerald-500"/>
                  </div>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">All caught up!</p>
                  <p className="text-xs text-slate-400">No upcoming or overdue services.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[480px] overflow-y-auto">
                  {(reminderStats.items || []).map((r, i) => {
                    const cfg = REMINDER_CFG[r.status] || REMINDER_CFG.good;
                    return (
                      <div key={i} className="flex items-start gap-3 px-4 py-3.5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                        <div className={`w-2 h-2 rounded-full ${cfg.dot} shrink-0 mt-2`}/>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{r.serviceType}</p>
                          <p className="text-xs text-slate-400 truncate mt-0.5">{r.vehicleName} · {r.licensePlate}</p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <div className="flex-1 h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div className={`h-full ${cfg.bar} rounded-full`}
                                style={{ width: r.status === 'overdue' ? '100%' : `${Math.max(10, 100 - (r.daysLeft || 0))}%` }}/>
                            </div>
                            <span className={`text-[10px] font-bold shrink-0 ${cfg.txt}`}>
                              {r.status === 'overdue'
                                ? r.daysLeft <= -999 ? 'Never done' : `${Math.abs(r.daysLeft)}d overdue`
                                : `${r.daysLeft}d left`}
                            </span>
                          </div>
                          {r.nextDate && r.daysLeft > -999 && (
                            <p className="text-[10px] text-slate-400 mt-0.5">📅 {new Date(r.nextDate).toLocaleDateString('en-GB')}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="px-4 py-3 bg-slate-50/50 dark:bg-slate-800/20 border-t border-slate-100 dark:border-slate-800">
                <div className="flex justify-between text-xs text-slate-400">
                  {[['overdue','bg-red-500'],['upcoming','bg-amber-400']].map(([k,dot]) => (
                    <span key={k} className="flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${dot}`}/>{k}
                    </span>
                  ))}
                  <span className="flex items-center gap-1">
                    <span className="text-slate-400">
                      {reminderStats.overdue} overdue · {reminderStats.upcoming} upcoming
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Recent service records */}
          {recentServices.length > 0 && (
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                <h2 className="font-bold text-slate-900 dark:text-slate-100">Recent Services</h2>
                <span className="text-xs text-slate-400">Last {recentServices.length} records</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentServices.map((svc, i) => (
                  <div key={svc.id || i} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <div className="w-8 h-8 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center shrink-0">
                      <Wrench className="w-4 h-4 text-brand-600 dark:text-brand-400"/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{svc.service_type}</p>
                      <p className="text-xs text-slate-400">{svc.make} {svc.model} · {svc.license_plate}</p>
                    </div>
                    {svc.garage_name && (
                      <span className="text-xs text-slate-400 hidden sm:block">{svc.garage_name}</span>
                    )}
                    <span className="text-xs text-slate-400 shrink-0">
                      {new Date(svc.service_date).toLocaleDateString('en-GB')}
                    </span>
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100 shrink-0 min-w-[90px] text-right">
                      LKR {parseFloat(svc.cost || 0).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
