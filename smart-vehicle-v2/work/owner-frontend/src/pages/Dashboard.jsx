import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Car, Wrench, DollarSign, Bell, Plus, ArrowRightLeft, BarChart3,
  AlertTriangle, CheckCircle, Clock, TrendingUp, TrendingDown,
  Fuel, Gauge, ChevronRight, Zap, Calendar, Star,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { vehicleAPI, serviceAPI } from '../services/api';
import { Spinner } from '../components/common/Spinner';
import { AreaChart, Area, ResponsiveContainer, Tooltip } from 'recharts';

/* ── helpers ──────────────────────────────────────────────── */
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}

const REMINDER_CFG = {
  overdue:  { Icon: AlertTriangle, cls: 'text-red-500',    bg: 'bg-red-50 dark:bg-red-900/20',     bar: 'bg-red-500'    },
  upcoming: { Icon: Clock,         cls: 'text-amber-500',  bg: 'bg-amber-50 dark:bg-amber-900/20', bar: 'bg-amber-500'  },
  good:     { Icon: CheckCircle,   cls: 'text-emerald-500',bg: 'bg-emerald-50 dark:bg-emerald-900/20',bar:'bg-emerald-500'},
};

const FUEL_COLORS = { Petrol:'bg-orange-500', Diesel:'bg-yellow-600', Hybrid:'bg-emerald-500', Electric:'bg-brand-500', CNG:'bg-teal-500', default:'bg-slate-400' };

/* ── mini spark chart ─────────────────────────────────────── */
function SparkLine({ data, color = '#0284c7' }) {
  if (!data?.length) return null;
  return (
    <ResponsiveContainer width="100%" height={40}>
      <AreaChart data={data} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
        <defs>
          <linearGradient id={`sg-${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor={color} stopOpacity={0.25}/>
            <stop offset="95%" stopColor={color} stopOpacity={0}/>
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2}
          fill={`url(#sg-${color.replace('#','')})`} dot={false} />
        <Tooltip
          content={({ active, payload }) =>
            active && payload?.length
              ? <div className="text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 shadow-lg">LKR {payload[0].value?.toLocaleString()}</div>
              : null
          }
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/* ── KPI card ────────────────────────────────────────────────── */
function KpiCard({ icon: Icon, label, value, sub, color, trend, sparkData, sparkColor, onClick }) {
  return (
    <div onClick={onClick} className={`card p-5 flex flex-col gap-4 ${onClick ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5' : ''} transition-all duration-200`}>
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center shadow-sm`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${trend >= 0 ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 dark:text-emerald-400' : 'text-red-500 bg-red-50 dark:bg-red-900/20'}`}>
            {trend >= 0 ? <TrendingUp className="w-3 h-3"/> : <TrendingDown className="w-3 h-3"/>}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{label}</p>
        <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
      {sparkData && <SparkLine data={sparkData} color={sparkColor || '#0284c7'} />}
    </div>
  );
}

/* ── vehicle card ─────────────────────────────────────────── */
function VehicleCard({ v }) {
  const fuelColor = FUEL_COLORS[v.fuel_type] || FUEL_COLORS.default;
  const healthPct = v.service_count > 0 ? Math.min(100, 100 - ((v.mileage || 0) % 10000) / 100) : 50;
  return (
    <div className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors group">
      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-500/10 to-brand-600/20 dark:from-brand-900/30 dark:to-brand-800/30 flex items-center justify-center shrink-0 border border-brand-200/40 dark:border-brand-800/40">
        <Car className="w-5 h-5 text-brand-600 dark:text-brand-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{v.name || `${v.make} ${v.model}`}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300">{v.license_plate}</span>
          <span className="text-xs text-slate-400 flex items-center gap-0.5"><Gauge className="w-3 h-3"/> {(v.mileage||0).toLocaleString()} km</span>
        </div>
        {/* health bar */}
        <div className="flex items-center gap-2 mt-1.5">
          <div className="flex-1 h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className={`h-full rounded-full ${healthPct > 60 ? 'bg-emerald-500' : healthPct > 30 ? 'bg-amber-500' : 'bg-red-500'}`}
              style={{ width: `${healthPct}%` }} />
          </div>
          <span className="text-[10px] text-slate-400">{Math.round(healthPct)}%</span>
        </div>
      </div>
      <div className="flex flex-col items-end gap-1.5 shrink-0">
        {v.fuel_type && (
          <span className={`w-2 h-2 rounded-full ${fuelColor}`} title={v.fuel_type} />
        )}
        {v.service_count > 0 && <span className="text-xs text-slate-400">🔧 {v.service_count}</span>}
      </div>
    </div>
  );
}

/* ── main component ─────────────────────────────────────────── */
export default function Dashboard() {
  const { t }    = useTranslation();
  const { user } = useAuth();
  const [vehicles,  setVehicles]  = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [reminders, setReminders] = useState([]);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([vehicleAPI.getAll(), serviceAPI.getAnalytics({}), serviceAPI.getReminders()])
      .then(([v, a, r]) => {
        setVehicles(v.data.vehicles || []);
        setAnalytics(a.data);
        setReminders((r.data.reminders || []).slice(0, 6));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const firstName  = user?.name?.split(' ')[0] || 'User';
  const totalSpent = parseFloat(analytics?.summary?.total_spent || 0);
  const avgCost    = parseFloat(analytics?.summary?.avg_cost || 0);
  const overdue    = analytics?.reminders?.overdue  || 0;
  const upcoming   = analytics?.reminders?.upcoming || 0;
  const greetKey   = greeting();

  // spark data from costByMonth
  const sparkData = (analytics?.costByMonth || []).map(r => ({ v: parseFloat(r.total_cost || 0) }));

  const QUICK_ACTIONS = [
    { to:'/vehicles',        icon:Plus,           labelKey:'quickAddVehicle',  color:'text-brand-600 dark:text-brand-400',    bg:'bg-brand-50 dark:bg-brand-900/20',    border:'border-brand-200/60 dark:border-brand-800/50'   },
    { to:'/services',        icon:Wrench,         labelKey:'quickLogService',  color:'text-emerald-600 dark:text-emerald-400',bg:'bg-emerald-50 dark:bg-emerald-900/20', border:'border-emerald-200/60 dark:border-emerald-800/50'},
    { to:'/transfer',        icon:ArrowRightLeft, labelKey:'quickTransfer',    color:'text-purple-600 dark:text-purple-400',  bg:'bg-purple-50 dark:bg-purple-900/20',   border:'border-purple-200/60 dark:border-purple-800/50'  },
    { to:'/analytics',       icon:BarChart3,      labelKey:'quickAnalytics',   color:'text-amber-600 dark:text-amber-400',    bg:'bg-amber-50 dark:bg-amber-900/20',     border:'border-amber-200/60 dark:border-amber-800/50'    },
  ];

  return (
    <div className="space-y-6 animate-fade-up pb-6">

      {/* ── Hero greeting ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 via-brand-700 to-[#075985] p-6 sm:p-8 text-white shadow-xl shadow-brand-500/20">
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/5" />
        <div className="absolute bottom-0 right-0 w-32 h-32 rounded-full bg-white/5" />
        <div className="absolute inset-0 opacity-[0.05]"
          style={{ backgroundImage:'linear-gradient(rgba(255,255,255,0.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.5) 1px,transparent 1px)', backgroundSize:'24px 24px' }} />
        <div className="relative z-10 flex items-start justify-between gap-4">
          <div>
            <p className="text-white/70 text-sm font-medium mb-1">
              {t('dashboard.greeting', { time: t(`dashboard.${greetKey}`), name: firstName })}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {t('dashboard.heroTitle')}
            </h1>
            <p className="text-white/70 text-sm mt-1.5 max-w-sm">{t('dashboard.heroSub')}</p>
            <div className="flex flex-wrap gap-2 mt-4">
              {overdue > 0 && (
                <Link to="/services" className="inline-flex items-center gap-1.5 bg-red-500/90 hover:bg-red-500 text-white text-xs font-semibold px-3 py-1.5 rounded-full transition-colors">
                  <AlertTriangle className="w-3 h-3"/> {overdue} {t('dashboard.overdueAlert')}
                </Link>
              )}
              {upcoming > 0 && (
                <Link to="/services" className="inline-flex items-center gap-1.5 bg-amber-500/80 hover:bg-amber-500 text-white text-xs font-semibold px-3 py-1.5 rounded-full transition-colors">
                  <Clock className="w-3 h-3"/> {upcoming} {t('dashboard.upcomingAlert')}
                </Link>
              )}
              {overdue === 0 && upcoming === 0 && !loading && (
                <span className="inline-flex items-center gap-1.5 bg-emerald-500/80 text-white text-xs font-semibold px-3 py-1.5 rounded-full">
                  <CheckCircle className="w-3 h-3"/> {t('dashboard.allGood')}
                </span>
              )}
            </div>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-white font-bold text-2xl shrink-0 shadow-lg border border-white/25">
            {firstName.charAt(0).toUpperCase()}
          </div>
        </div>
        {/* inline stats */}
        {!loading && (
          <div className="relative z-10 grid grid-cols-3 gap-4 mt-6 pt-5 border-t border-white/20">
            {[
              { label: t('dashboard.statVehicles'), value: vehicles.length         },
              { label: t('dashboard.statServices'), value: analytics?.summary?.total_services || 0 },
              { label: t('dashboard.statAlerts'),   value: overdue + upcoming      },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="text-2xl font-bold text-white">{value}</p>
                <p className="text-white/60 text-xs mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── KPI cards ── */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="skeleton h-36 rounded-2xl"/>)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            icon={Car} label={t('dashboard.kpiVehicles')} value={vehicles.length}
            sub={`${vehicles.filter(v=>v.status==='active').length} ${t('dashboard.active')}`}
            color="bg-brand-600"
          />
          <KpiCard
            icon={Wrench} label={t('dashboard.kpiServices')} value={analytics?.summary?.total_services || 0}
            sub={t('dashboard.totalRecorded')}
            color="bg-emerald-600"
          />
          <KpiCard
            icon={DollarSign} label={t('dashboard.kpiSpent')}
            value={`LKR ${totalSpent >= 1000 ? (totalSpent/1000).toFixed(1)+'k' : totalSpent.toFixed(0)}`}
            sub={`${t('dashboard.avg')} LKR ${avgCost.toFixed(0)}`}
            color="bg-amber-500"
            sparkData={sparkData} sparkColor="#f59e0b"
          />
          <KpiCard
            icon={Bell} label={t('dashboard.kpiAlerts')} value={overdue + upcoming}
            sub={overdue > 0 ? `${overdue} ${t('dashboard.overdueLabel')}` : t('dashboard.noAlerts')}
            color={overdue > 0 ? 'bg-red-500' : upcoming > 0 ? 'bg-amber-500' : 'bg-emerald-500'}
          />
        </div>
      )}

      {/* ── Main grid ── */}
      <div className="grid xl:grid-cols-[1fr_320px] gap-5">
        {/* Left column */}
        <div className="space-y-5">

          {/* Vehicles */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center">
                  <Car className="w-4 h-4 text-brand-600 dark:text-brand-400"/>
                </div>
                <h2 className="font-bold text-slate-900 dark:text-slate-100">{t('dashboard.myVehicles')}</h2>
                {vehicles.length > 0 && <span className="badge badge-blue">{vehicles.length}</span>}
              </div>
              <Link to="/vehicles" className="flex items-center gap-1 text-xs text-brand-600 dark:text-brand-400 hover:underline font-semibold">
                {t('dashboard.viewAll')} <ChevronRight className="w-3.5 h-3.5"/>
              </Link>
            </div>
            {loading ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {[1,2,3].map(i => (
                  <div key={i} className="px-5 py-4 flex items-center gap-4">
                    <div className="skeleton w-11 h-11 rounded-2xl"/>
                    <div className="flex-1 space-y-2"><div className="skeleton h-3.5 w-1/2 rounded"/><div className="skeleton h-2.5 w-1/3 rounded"/></div>
                  </div>
                ))}
              </div>
            ) : vehicles.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center mx-auto mb-3">
                  <Car className="w-8 h-8 text-brand-400"/>
                </div>
                <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">{t('dashboard.noVehicles')}</p>
                <Link to="/vehicles" className="inline-flex items-center gap-1.5 mt-3 text-sm font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                  <Plus className="w-4 h-4"/> {t('dashboard.addFirst')}
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {vehicles.slice(0, 4).map(v => <VehicleCard key={v.id} v={v}/>)}
                {vehicles.length > 4 && (
                  <div className="px-5 py-3 text-center">
                    <Link to="/vehicles" className="text-xs text-brand-600 dark:text-brand-400 hover:underline font-medium">
                      +{vehicles.length - 4} {t('dashboard.more')}
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick actions */}
          <div>
            <h2 className="font-bold text-slate-900 dark:text-slate-100 text-sm mb-3 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500"/>
              {t('dashboard.quickActions')}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {QUICK_ACTIONS.map(({ to, icon: Icon, labelKey, color, bg, border }) => (
                <Link key={to} to={to}
                  className={`card p-4 flex flex-col items-center gap-3 hover:shadow-lg hover:-translate-y-1 active:scale-95 transition-all duration-200 text-center border ${border}`}>
                  <div className={`w-11 h-11 rounded-xl ${bg} flex items-center justify-center`}>
                    <Icon className={`w-5 h-5 ${color}`}/>
                  </div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 leading-tight">{t(`dashboard.${labelKey}`)}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Recent services (from analytics) */}
          {!loading && analytics?.costByMonth?.length > 0 && (
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400"/>
                  </div>
                  <h2 className="font-bold text-slate-900 dark:text-slate-100">{t('dashboard.spendTrend')}</h2>
                </div>
                <Link to="/analytics" className="flex items-center gap-1 text-xs text-brand-600 dark:text-brand-400 hover:underline font-semibold">
                  {t('dashboard.viewAnalytics')} <ChevronRight className="w-3.5 h-3.5"/>
                </Link>
              </div>
              <div className="p-5">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                  {analytics.costByType?.slice(0, 3).map((row, i) => {
                    const colors = ['bg-brand-500','bg-emerald-500','bg-amber-500'];
                    const pct = analytics.costByType.reduce((s,r) => s+parseFloat(r.total_cost||0),0);
                    return (
                      <div key={row.service_type} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${colors[i]}`}/>
                          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">{row.service_type}</span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">LKR {parseFloat(row.total_cost).toLocaleString()}</p>
                        <p className="text-xs text-slate-400">{row.count}× · {pct ? ((parseFloat(row.total_cost)/pct)*100).toFixed(0) : 0}%</p>
                      </div>
                    );
                  })}
                </div>
                {sparkData.length > 1 && (
                  <div className="mt-2">
                    <p className="text-xs text-slate-400 mb-1">{t('dashboard.last12Months')}</p>
                    <SparkLine data={sparkData} color="#0284c7"/>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right column — reminders */}
        <div className="space-y-5">
          <div className="card overflow-hidden xl:sticky xl:top-20">
            <div className="flex items-center justify-between px-4 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center">
                  <Bell className="w-4 h-4 text-amber-600 dark:text-amber-400"/>
                </div>
                <h2 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{t('dashboard.smartReminders')}</h2>
              </div>
              {(overdue + upcoming) > 0 && (
                <span className="w-6 h-6 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {Math.min(overdue + upcoming, 9)}{overdue + upcoming > 9 ? '+' : ''}
                </span>
              )}
            </div>

            {loading ? (
              <div className="p-4 space-y-3">
                {[1,2,3].map(i => <div key={i} className="skeleton h-16 rounded-xl"/>)}
              </div>
            ) : reminders.length === 0 ? (
              <div className="px-4 py-10 text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mx-auto">
                  <CheckCircle className="w-6 h-6 text-emerald-500"/>
                </div>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{t('dashboard.allUpToDate')}</p>
                <p className="text-xs text-slate-400">{t('dashboard.allUpToDateSub')}</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {reminders.map((r, i) => {
                  const cfg = REMINDER_CFG[r.status] || REMINDER_CFG.good;
                  return (
                    <div key={i} className="flex items-start gap-3 px-4 py-3.5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <div className={`w-8 h-8 rounded-xl ${cfg.bg} flex items-center justify-center shrink-0 mt-0.5`}>
                        <cfg.Icon className={`w-4 h-4 ${cfg.cls}`}/>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{r.serviceType}</p>
                        <p className="text-xs text-slate-400 truncate mt-0.5">{r.vehicleName}</p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <div className="flex-1 h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div className={`h-full ${cfg.bar} rounded-full`}
                              style={{ width: r.status === 'overdue' ? '100%' : `${Math.max(10, 100 - (r.daysLeft||0))}%` }}/>
                          </div>
                          <span className={`text-[10px] font-semibold shrink-0 ${cfg.cls}`}>
                            {r.status === 'overdue' ? `${Math.abs(r.daysLeft)}d ${t('dashboard.overdue')}` : `${r.daysLeft}d`}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
              <Link to="/services" className="flex items-center justify-center gap-1.5 text-xs text-brand-600 dark:text-brand-400 hover:underline font-semibold">
                {t('dashboard.viewAllServices')} <ChevronRight className="w-3.5 h-3.5"/>
              </Link>
            </div>
          </div>

          {/* Next service card */}
          {!loading && reminders.length > 0 && (
            <div className="card p-4 border-l-4 border-l-brand-500">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-4 h-4 text-brand-600 dark:text-brand-400"/>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">{t('dashboard.nextDue')}</span>
              </div>
              <p className="font-bold text-slate-900 dark:text-slate-100">{reminders[0].serviceType}</p>
              <p className="text-xs text-slate-400 mt-0.5">{reminders[0].vehicleName}</p>
              {reminders[0].nextDate && (
                <p className="text-xs text-brand-600 dark:text-brand-400 mt-1 font-medium">
                  📅 {new Date(reminders[0].nextDate).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' })}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
