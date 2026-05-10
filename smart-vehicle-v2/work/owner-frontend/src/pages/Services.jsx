import React, { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  Wrench, Plus, Search, Trash2, X, Bell, CheckCircle,
  Clock, AlertTriangle, CalendarDays, TrendingUp, ChevronRight,
  DollarSign, Gauge, Building2, StickyNote, Brain,
} from 'lucide-react';
import { serviceAPI, vehicleAPI } from '../services/api';
import { Spinner } from '../components/common/Spinner';
import toast from 'react-hot-toast';

const SERVICE_TYPES = [
  'Oil Change','Tyre Rotation','Air Filter','Brake Inspection',
  'Full Service','Transmission Service','Battery Check',
  'Coolant Flush','Spark Plugs','Timing Belt','Other',
];

const STATUS_CFG = {
  completed: { icon: CheckCircle,   cls: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20', badge: 'badge-green', bar: 'bg-emerald-500' },
  scheduled: { icon: Clock,         cls: 'text-blue-600 dark:text-blue-400',       bg: 'bg-blue-50 dark:bg-blue-900/20',       badge: 'badge-blue',  bar: 'bg-blue-500'    },
  overdue:   { icon: AlertTriangle, cls: 'text-red-600 dark:text-red-400',         bg: 'bg-red-50 dark:bg-red-900/20',         badge: 'badge-red',   bar: 'bg-red-500'     },
};

const REMINDER_CFG = {
  overdue:  { dot: 'bg-red-500',    txt: 'text-red-600 dark:text-red-400',    bar: 'bg-red-500'    },
  upcoming: { dot: 'bg-amber-400',  txt: 'text-amber-600 dark:text-amber-400',bar: 'bg-amber-500'  },
  good:     { dot: 'bg-emerald-500',txt: 'text-emerald-600',                  bar: 'bg-emerald-500'},
};

/* ── Add Service Modal ──────────────────────────────────────── */
function ServiceModal({ isOpen, onClose, vehicles, onSaved }) {
  const { t } = useTranslation();
  const { register, handleSubmit, reset, formState: { errors } } = useForm();
  const [saving, setSaving] = useState(false);
  const [prediction, setPrediction] = useState(null);

  useEffect(() => { if (isOpen) { reset({ date: new Date().toISOString().slice(0,10), status:'completed' }); setPrediction(null); } }, [isOpen, reset]);

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      const res = await serviceAPI.create(data);
      setPrediction(res.data.prediction);
      onSaved(res.data.service);
      toast.success(t('services.added'));
      setTimeout(onClose, 1600);
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.error'));
    } finally { setSaving(false); }
  };

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full sm:max-w-lg bg-white dark:bg-[#161b22] rounded-t-3xl sm:rounded-2xl shadow-2xl animate-scale-in max-h-[92vh] overflow-y-auto border border-slate-200/70 dark:border-[rgba(48,64,92,0.55)]">
        <div className="sm:hidden flex justify-center pt-3 pb-1"><div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700"/></div>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center">
              <Wrench className="w-5 h-5 text-emerald-600 dark:text-emerald-400"/>
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{t('services.addTitle')}</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="w-5 h-5"/></button>
        </div>

        <div className="p-6 space-y-4">
          {/* AI prediction result */}
          {prediction && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-gradient-to-r from-brand-50 to-emerald-50 dark:from-brand-900/20 dark:to-emerald-900/20 border border-brand-200/60 dark:border-brand-800/50">
              <Brain className="w-5 h-5 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5"/>
              <div className="text-xs space-y-1">
                <p className="font-bold text-brand-700 dark:text-brand-300">🧠 {t('services.aiPrediction')}</p>
                {prediction.next_service_date && <p className="text-slate-600 dark:text-slate-400">{t('services.nextDate')}: <strong className="text-slate-900 dark:text-slate-100">{new Date(prediction.next_service_date).toLocaleDateString('en-GB')}</strong></p>}
                {prediction.next_service_mileage && <p className="text-slate-600 dark:text-slate-400">{t('services.nextMileage')}: <strong className="text-slate-900 dark:text-slate-100">{prediction.next_service_mileage.toLocaleString()} km</strong></p>}
                {prediction.avg_interval_days && <p className="text-slate-600 dark:text-slate-400">{t('services.avgInterval')}: <strong className="text-slate-900 dark:text-slate-100">{prediction.avg_interval_days} {t('services.days')}</strong></p>}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="label">{t('services.fieldVehicle')} *</label>
              <select {...register('vehicle_id',{required:t('validation.required')})} className={`input ${errors.vehicle_id?'border-red-400':''}`}>
                <option value="">{t('common.selectDots')}</option>
                {vehicles.map(v => <option key={v.id} value={v.id}>{v.make} {v.model} ({v.license_plate})</option>)}
              </select>
              {errors.vehicle_id && <p className="text-red-500 text-xs mt-1">⚠ {errors.vehicle_id.message}</p>}
            </div>

            <div>
              <label className="label">{t('services.fieldType')} *</label>
              <select {...register('service_type',{required:t('validation.required')})} className={`input ${errors.service_type?'border-red-400':''}`}>
                <option value="">{t('common.selectDots')}</option>
                {SERVICE_TYPES.map(st => <option key={st} value={st}>{st}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">{t('services.fieldDate')} *</label>
                <input {...register('date',{required:t('validation.required')})} type="date" className="input"/>
              </div>
              <div>
                <label className="label">{t('services.fieldStatus')}</label>
                <select {...register('status')} className="input">
                  <option value="completed">{t('services.statusCompleted')}</option>
                  <option value="scheduled">{t('services.statusScheduled')}</option>
                </select>
              </div>
              <div>
                <label className="label">{t('services.fieldMileage')}</label>
                <input {...register('mileage_at_service',{min:0})} type="number" placeholder="45000" className="input"/>
              </div>
              <div>
                <label className="label">{t('services.fieldCost')}</label>
                <input {...register('cost',{min:0})} type="number" step="0.01" placeholder="0.00" className="input"/>
              </div>
            </div>

            <div>
              <label className="label">{t('services.fieldGarage')}</label>
              <input {...register('garage')} placeholder="Lanka Service Center" className="input"/>
            </div>
            <div>
              <label className="label">{t('services.fieldNotes')}</label>
              <textarea {...register('notes')} rows={2} className="input resize-none" placeholder={t('services.notesPlaceholder')}/>
            </div>

            <div className="flex gap-3 pt-1">
              <button type="button" onClick={onClose} className="btn-secondary !w-auto px-5">{t('common.cancel')}</button>
              <button type="submit" disabled={saving} className="btn-primary flex-1">
                {saving ? <><Spinner size="sm"/>{t('common.saving')}</> : t('services.btnAdd')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ── Main Services Page ─────────────────────────────────────── */
export default function Services() {
  const { t } = useTranslation();
  const [services,      setServices]      = useState([]);
  const [vehicles,      setVehicles]      = useState([]);
  const [reminders,     setReminders]     = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [search,        setSearch]        = useState('');
  const [filterVehicle, setFilterVehicle] = useState('');
  const [filterStatus,  setFilterStatus]  = useState('');
  const [addOpen,       setAddOpen]       = useState(false);
  const [deleting,      setDeleting]      = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, vRes, rRes] = await Promise.all([
        serviceAPI.getAll({ vehicleId: filterVehicle || undefined, status: filterStatus || undefined, search: search || undefined }),
        vehicleAPI.getAll(),
        serviceAPI.getReminders(),
      ]);
      setServices(sRes.data.services || []);
      setVehicles(vRes.data.vehicles || []);
      setReminders(rRes.data.reminders || []);
    } catch { toast.error(t('common.error')); }
    finally { setLoading(false); }
  }, [search, filterVehicle, filterStatus]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleDelete = async (id) => {
    if (!window.confirm(t('services.deleteConfirm'))) return;
    setDeleting(id);
    try {
      await serviceAPI.remove(id);
      setServices(prev => prev.filter(s => s.id !== id));
      toast.success(t('services.deleted'));
    } catch { toast.error(t('common.error')); }
    finally { setDeleting(null); }
  };

  const overdue  = reminders.filter(r => r.status === 'overdue').length;
  const upcoming = reminders.filter(r => r.status === 'upcoming').length;

  return (
    <div className="space-y-5 animate-fade-up pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="page-title">{t('services.title')}</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{services.length} {t('services.records')}</p>
        </div>
        <button onClick={() => setAddOpen(true)} className="btn-primary !w-auto px-5 gap-2">
          <Plus className="w-4 h-4"/> {t('services.btnAdd')}
        </button>
      </div>

      {/* Alert banners */}
      {(overdue > 0 || upcoming > 0) && (
        <div className="grid sm:grid-cols-2 gap-3">
          {overdue > 0 && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
              <div className="w-9 h-9 rounded-xl bg-red-100 dark:bg-red-900/40 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400"/>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-red-700 dark:text-red-300 text-sm">{overdue} {t('services.overdueAlert')}</p>
                <p className="text-xs text-red-500 dark:text-red-400">{t('services.overdueAlertSub')}</p>
              </div>
            </div>
          )}
          {upcoming > 0 && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5 text-amber-600 dark:text-amber-400"/>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-amber-700 dark:text-amber-300 text-sm">{upcoming} {t('services.upcomingAlert')}</p>
                <p className="text-xs text-amber-500 dark:text-amber-400">{t('services.upcomingAlertSub')}</p>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid xl:grid-cols-[1fr_300px] gap-5 items-start">
        {/* ── LEFT: Records ── */}
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[160px]">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"/>
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder={t('services.searchPlaceholder')} className="input pl-10 text-sm"/>
            </div>
            <select value={filterVehicle} onChange={e => setFilterVehicle(e.target.value)} className="input !w-auto text-sm">
              <option value="">{t('services.allVehicles')}</option>
              {vehicles.map(v => <option key={v.id} value={v.id}>{v.make} {v.model}</option>)}
            </select>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="input !w-auto text-sm">
              <option value="">{t('services.allStatuses')}</option>
              <option value="completed">{t('services.statusCompleted')}</option>
              <option value="scheduled">{t('services.statusScheduled')}</option>
              <option value="overdue">{t('services.statusOverdue')}</option>
            </select>
          </div>

          {loading ? (
            <div className="card overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
              {[1,2,3,4].map(i => (
                <div key={i} className="flex items-center gap-3 px-5 py-4">
                  <div className="skeleton w-9 h-9 rounded-xl shrink-0"/>
                  <div className="flex-1 space-y-2"><div className="skeleton h-3.5 w-1/3 rounded"/><div className="skeleton h-2.5 w-1/2 rounded"/></div>
                </div>
              ))}
            </div>
          ) : services.length === 0 ? (
            <div className="card p-16 text-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mx-auto mb-4">
                <Wrench className="w-8 h-8 text-emerald-400"/>
              </div>
              <p className="text-slate-500 dark:text-slate-400 font-semibold">{t('services.empty')}</p>
              <button onClick={() => setAddOpen(true)}
                className="inline-flex items-center gap-1.5 mt-3 text-sm font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                <Plus className="w-4 h-4"/> {t('services.addFirst')}
              </button>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {services.map(svc => {
                  const cfg  = STATUS_CFG[svc.status] || STATUS_CFG.scheduled;
                  const Icon = cfg.icon;
                  return (
                    <div key={svc.id} className="flex items-start gap-3 px-5 py-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors group">
                      <div className={`w-10 h-10 rounded-xl ${cfg.bg} flex items-center justify-center shrink-0 mt-0.5`}>
                        <Icon className={`w-5 h-5 ${cfg.cls}`}/>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <p className="font-bold text-sm text-slate-900 dark:text-slate-100">{svc.service_type}</p>
                          <span className={`badge ${cfg.badge} text-xs`}>{svc.status}</span>
                        </div>
                        <p className="text-xs font-semibold text-brand-600 dark:text-brand-400 mb-1">{svc.make} {svc.model} · {svc.license_plate}</p>
                        <div className="flex flex-wrap gap-3 text-xs text-slate-400">
                          <span className="flex items-center gap-1"><CalendarDays className="w-3 h-3"/> {new Date(svc.date).toLocaleDateString('en-GB')}</span>
                          {svc.mileage_at_service && <span className="flex items-center gap-1"><Gauge className="w-3 h-3"/> {svc.mileage_at_service.toLocaleString()} km</span>}
                          {svc.cost > 0 && <span className="flex items-center gap-1"><DollarSign className="w-3 h-3"/> LKR {parseFloat(svc.cost).toLocaleString()}</span>}
                          {svc.garage && <span className="flex items-center gap-1"><Building2 className="w-3 h-3"/> {svc.garage}</span>}
                        </div>
                        {svc.next_service_date && (
                          <div className="mt-2 inline-flex items-center gap-1.5 text-xs bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-300 px-2.5 py-1 rounded-full border border-brand-200/40 dark:border-brand-800/40">
                            <CalendarDays className="w-3 h-3"/>
                            {t('services.nextService')}: {new Date(svc.next_service_date).toLocaleDateString('en-GB')}
                            {svc.next_service_mileage && ` · ${svc.next_service_mileage.toLocaleString()} km`}
                          </div>
                        )}
                        {svc.notes && (
                          <div className="flex items-start gap-1.5 mt-2">
                            <StickyNote className="w-3 h-3 text-slate-300 mt-0.5 shrink-0"/>
                            <p className="text-xs text-slate-400 italic">"{svc.notes}"</p>
                          </div>
                        )}
                      </div>
                      <button onClick={() => handleDelete(svc.id)} disabled={deleting === svc.id}
                        className="p-2 rounded-lg text-slate-300 dark:text-slate-700 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all opacity-0 group-hover:opacity-100 shrink-0">
                        {deleting === svc.id ? <Spinner size="sm"/> : <Trash2 className="w-4 h-4"/>}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── RIGHT: Smart Reminders ── */}
        <div className="xl:sticky xl:top-20 card overflow-hidden">
          <div className="flex items-center justify-between px-4 py-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center">
                <Bell className="w-4 h-4 text-amber-600 dark:text-amber-400"/>
              </div>
              <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100">{t('services.reminders')}</h2>
            </div>
            <span className="text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-full">{reminders.length}</span>
          </div>

          {reminders.length === 0 ? (
            <div className="px-4 py-10 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mx-auto">
                <CheckCircle className="w-6 h-6 text-emerald-500"/>
              </div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{t('services.allCaughtUp')}</p>
              <p className="text-xs text-slate-400">{t('services.allCaughtUpSub')}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[520px] overflow-y-auto">
              {reminders.map((r, i) => {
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
                            style={{ width: r.status==='overdue' ? '100%' : `${Math.max(10, 100-(r.daysLeft||0))}%` }}/>
                        </div>
                        <span className={`text-[10px] font-bold shrink-0 ${cfg.txt}`}>
                          {r.status === 'overdue' ? `${Math.abs(r.daysLeft)}d ${t('services.overdue')}` : `${r.daysLeft}d`}
                        </span>
                      </div>
                      {r.nextDate && <p className="text-[10px] text-slate-400 mt-0.5">📅 {new Date(r.nextDate).toLocaleDateString('en-GB')}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="px-4 py-3 bg-slate-50/50 dark:bg-slate-800/20 border-t border-slate-100 dark:border-slate-800">
            <div className="flex justify-between text-xs text-slate-400">
              {[['overdue','bg-red-500'],['upcoming','bg-amber-400'],['good','bg-emerald-500']].map(([k,dot]) => (
                <span key={k} className="flex items-center gap-1"><span className={`w-2 h-2 rounded-full ${dot}`}/>{k}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <ServiceModal isOpen={addOpen} onClose={() => setAddOpen(false)} vehicles={vehicles} onSaved={s => setServices(p => [s,...p])}/>
    </div>
  );
}
