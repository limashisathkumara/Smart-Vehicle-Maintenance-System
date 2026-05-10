import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Cpu, Plus, X, TrendingUp, Calendar, Gauge,
  AlertTriangle, CheckCircle, RefreshCw, Clock,
  Wrench, DollarSign, FileText, User, Car,
} from 'lucide-react';
import { addMonths, format } from 'date-fns';
import { serviceRequestAPI } from '../services/api';
import toast from 'react-hot-toast';

// Service intervals for smart prediction
const SERVICE_INTERVALS = {
  'Oil Change':              { months: 6,  km: 7500  },
  'Oil Filter Change':       { months: 6,  km: 7500  },
  'Full Service':            { months: 12, km: 12500 },
  'Brake Service':           { months: 6,  km: 10000 },
  'Brake Inspection':        { months: 6,  km: 10000 },
  'Brake Pad Replacement':   { months: 30, km: 40000 },
  'AC Repair':               { months: 12, km: 20000 },
  'AC Service':              { months: 12, km: 20000 },
  'Tyre Rotation':           { months: 6,  km: 9000  },
  'Tyre Replacement':        { months: 48, km: 50000 },
  'Wheel Alignment':         { months: 6,  km: 10000 },
  'Battery Replacement':     { months: 36, km: 0     },
  'Battery Check':           { months: 6,  km: 0     },
  'Engine Diagnostics':      { months: 12, km: 15000 },
  'Air Filter Replacement':  { months: 12, km: 17500 },
  'Transmission Service':    { months: 36, km: 50000 },
  'Spark Plug Replacement':  { months: 30, km: 60000 },
  'Timing Belt Replacement': { months: 60, km: 90000 },
  'Coolant Replacement':     { months: 24, km: 40000 },
  'Suspension Check':        { months: 12, km: 20000 },
  'Fuel Filter Replacement': { months: 24, km: 35000 },
};

const STATUS_COLORS = {
  pending:     { bg:'rgba(255,183,0,0.1)',   border:'rgba(255,183,0,0.4)',   color:'#ffb700', label:'PENDING'     },
  accepted:    { bg:'rgba(0,194,255,0.1)',   border:'rgba(0,194,255,0.4)',   color:'#00c2ff', label:'ACCEPTED'    },
  scheduled:   { bg:'rgba(167,139,250,0.1)', border:'rgba(167,139,250,0.4)',color:'#a78bfa', label:'SCHEDULED'   },
  in_progress: { bg:'rgba(255,107,53,0.1)', border:'rgba(255,107,53,0.4)',  color:'#ff6b35', label:'IN PROGRESS' },
  completed:   { bg:'rgba(0,229,160,0.1)',  border:'rgba(0,229,160,0.4)',   color:'#00e5a0', label:'COMPLETED'   },
};

function Label({ children }) {
  return (
    <label style={{ fontSize:'0.72rem', color:'#8fa3c0', textTransform:'uppercase',
      letterSpacing:'0.1em', display:'block', marginBottom:'0.4rem' }}>
      {children}
    </label>
  );
}

export default function ServiceProcessing() {
  const [requests,   setRequests]   = useState([]);
  const [selected,   setSelected]   = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [saving,     setSaving]     = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [saved,      setSaved]      = useState(false);

  const [form, setForm] = useState({
    serviceType: '', description: '', parts: [],
    newPart: '', cost: '', mileage: '',
    serviceDate: format(new Date(), 'yyyy-MM-dd'),
    technician: '', paymentStatus: 'unpaid',
  });

  // Load active jobs (accepted + scheduled + in_progress)
  const loadRequests = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else             setLoading(true);
    try {
      const [acceptedRes, scheduledRes] = await Promise.all([
        serviceRequestAPI.getAll({ status: 'accepted'  }),
        serviceRequestAPI.getAll({ status: 'scheduled' }),
      ]);
      const accepted  = acceptedRes.data.serviceRequests  || acceptedRes.data.requests  || [];
      const scheduled = scheduledRes.data.serviceRequests || scheduledRes.data.requests || [];

      // Deduplicate by id
      const seen = new Set();
      const all  = [...accepted, ...scheduled].filter(r => {
        if (seen.has(r.id)) return false;
        seen.add(r.id); return true;
      });

      setRequests(all);

      // Auto-select first if nothing selected
      if (!selected && all.length > 0) selectRequest(all[0]);
    } catch (err) {
      console.error('[ServiceProcessing]', err);
      toast.error('Failed to load active jobs.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selected]);

  useEffect(() => { loadRequests(); }, []);

  // Auto-refresh every 30s
  useEffect(() => {
    const t = setInterval(() => loadRequests(true), 30000);
    return () => clearInterval(t);
  }, [loadRequests]);

  const selectRequest = (req) => {
    setSelected(req);
    setSaved(false);
    setForm({
      serviceType:   req.service_type || '',
      description:   req.description  || '',
      parts:         req.parts_used   ? req.parts_used.split(',').map(p=>p.trim()).filter(Boolean) : [],
      newPart:       '',
      cost:          req.estimated_cost || '',
      mileage:       req.vehicle_mileage || '',
      serviceDate:   format(new Date(), 'yyyy-MM-dd'),
      technician:    '',
      paymentStatus: 'unpaid',
    });
  };

  const addPart = () => {
    if (form.newPart.trim()) {
      setForm(p => ({ ...p, parts:[...p.parts, p.newPart.trim()], newPart:'' }));
    }
  };

  const handleComplete = async () => {
    if (!selected) return;
    if (!form.cost) { toast.error('Please enter the final cost.'); return; }

    setSaving(true);
    try {
      await serviceRequestAPI.complete(selected.id, {
        finalCost:       parseFloat(form.cost),
        garageNotes:     form.description,
        partsUsed:       form.parts.join(', '),
        mileageAtService:form.mileage ? parseInt(form.mileage) : null,
        nextServiceDate: nextServiceDate !== '—' ? nextServiceDate : null,
        nextServiceMileage: typeof nextMileage === 'number' ? nextMileage : null,
        paymentStatus:   form.paymentStatus,
      });

      setSaved(true);
      toast.success('Service completed and record saved!');

      // Remove from active list and auto-select next
      const remaining = requests.filter(r => r.id !== selected.id);
      setRequests(remaining);
      if (remaining.length > 0) selectRequest(remaining[0]);
      else { setSelected(null); setSaved(false); }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'Failed to complete service.');
    } finally {
      setSaving(false);
    }
  };

  // Smart prediction
  const serviceType    = form.serviceType || selected?.service_type || '';
  const interval       = SERVICE_INTERVALS[serviceType] || { months:6, km:10000 };
  const nextServiceDate= form.serviceDate
    ? format(addMonths(new Date(form.serviceDate), interval.months), 'yyyy-MM-dd') : '—';
  const nextMileage    = form.mileage
    ? parseInt(form.mileage) + interval.km : '—';
  const isHighMileage  = parseInt(form.mileage || selected?.vehicle_mileage || 0) > 80000;

  return (
    <div className="space-y-5 fade-in-up">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background:'rgba(0,194,255,0.15)', border:'1px solid rgba(0,194,255,0.3)' }}>
            <Cpu size={20} style={{ color:'#00c2ff' }}/>
          </div>
          <div>
            <h2 style={{ fontFamily:'Rajdhani', fontSize:'1.5rem', fontWeight:700, color:'#e8edf5', margin:0 }}>
              Service Processing
            </h2>
            <p style={{ fontSize:'0.8rem', color:'#8fa3c0', margin:0 }}>
              {loading ? 'Loading...' : `${requests.length} active job${requests.length !== 1 ? 's' : ''}`}
            </p>
          </div>
        </div>
        <button onClick={() => loadRequests(true)} disabled={refreshing}
          className="p-2 rounded-lg"
          style={{ background:'rgba(45,95,138,0.2)', border:'1px solid rgba(45,95,138,0.4)' }}>
          <RefreshCw size={16} style={{ color:'#8fa3c0', animation:refreshing ? 'spin 0.8s linear infinite' : 'none' }}/>
        </button>
      </div>

      {loading ? (
        <div className="glass rounded-xl p-12 text-center">
          <div style={{ width:36, height:36, border:'3px solid rgba(0,194,255,0.2)',
            borderTop:'3px solid #00c2ff', borderRadius:'50%',
            animation:'spin 0.8s linear infinite', margin:'0 auto 12px' }}/>
          <p style={{ color:'#8fa3c0' }}>Loading active jobs...</p>
        </div>
      ) : requests.length === 0 ? (
        <div className="glass rounded-xl p-12 text-center"
          style={{ border:'1px solid rgba(45,95,138,0.3)' }}>
          <Wrench size={40} style={{ color:'#8fa3c0', margin:'0 auto 1rem', opacity:0.4 }}/>
          <p style={{ color:'#e8edf5', fontWeight:600, marginBottom:4 }}>No active service jobs</p>
          <p style={{ color:'#8fa3c0', fontSize:'0.85rem' }}>
            Accept service requests from the Requests page to begin processing.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

          {/* Left: Job list */}
          <div className="space-y-3">
            <h3 style={{ fontFamily:'Rajdhani', fontSize:'1rem', fontWeight:700,
              color:'#8fa3c0', letterSpacing:'0.08em', textTransform:'uppercase' }}>
              Active Jobs
            </h3>
            {requests.map((req, i) => {
              const sc     = STATUS_COLORS[req.status] || STATUS_COLORS.accepted;
              const isActive = selected?.id === req.id;
              return (
                <motion.div key={req.id}
                  initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }}
                  transition={{ delay: i * 0.06 }}
                  whileHover={{ scale:1.01 }}
                  onClick={() => selectRequest(req)}
                  className="p-4 rounded-xl cursor-pointer transition-all"
                  style={{
                    background: isActive ? 'rgba(0,194,255,0.1)' : 'rgba(15,32,68,0.8)',
                    border: isActive ? '1px solid rgba(0,194,255,0.5)' : '1px solid rgba(45,95,138,0.3)',
                  }}>
                  <div className="flex items-center justify-between mb-2">
                    <span style={{ fontFamily:'Rajdhani', fontWeight:700, color:'#00c2ff', fontSize:'0.9rem' }}>
                      #{req.id}
                    </span>
                    <span style={{ fontSize:'0.65rem', fontWeight:700, padding:'2px 8px', borderRadius:99,
                      background:sc.bg, border:`1px solid ${sc.border}`, color:sc.color }}>
                      {sc.label}
                    </span>
                  </div>
                  <div style={{ fontWeight:600, color:'#e8edf5', fontSize:'0.88rem' }}>
                    {req.owner_name}
                  </div>
                  <div style={{ fontSize:'0.75rem', color:'#8fa3c0', marginTop:2 }}>
                    {req.make} {req.model} · {req.license_plate}
                  </div>
                  <div style={{ fontSize:'0.75rem', color:'#8fa3c0' }}>{req.service_type}</div>
                  {req.scheduled_at && (
                    <div className="flex items-center gap-1 mt-2"
                      style={{ fontSize:'0.7rem', color:'#a78bfa' }}>
                      <Clock size={10}/> {format(new Date(req.scheduled_at), 'MMM d · HH:mm')}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Right: Service form */}
          <AnimatePresence mode="wait">
            {selected && (
              <motion.div key={selected.id}
                initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}
                className="glass rounded-xl p-5 xl:col-span-2 space-y-4"
                style={{ border:'1px solid rgba(45,95,138,0.4)' }}>

                {/* Title + saved badge */}
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 style={{ fontFamily:'Rajdhani', fontSize:'1.15rem', fontWeight:700, color:'#e8edf5', margin:0 }}>
                    {selected.make} {selected.model} — {selected.owner_name}
                  </h3>
                  {saved && (
                    <motion.div initial={{ scale:0 }} animate={{ scale:1 }}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
                      style={{ background:'rgba(0,229,160,0.1)', border:'1px solid rgba(0,229,160,0.3)' }}>
                      <CheckCircle size={14} style={{ color:'#00e5a0' }}/>
                      <span style={{ fontSize:'0.75rem', color:'#00e5a0', fontWeight:600 }}>Saved & Completed!</span>
                    </motion.div>
                  )}
                </div>

                {/* Vehicle + owner info strip */}
                <div className="grid grid-cols-3 gap-3">
                  {[
                    [Car,  `${selected.make} ${selected.model} (${selected.year || ''})`, selected.license_plate],
                    [User, selected.owner_name, selected.owner_phone || '—'],
                    [FileText, 'Request #'+selected.id, selected.service_type],
                  ].map(([Icon, line1, line2], i) => (
                    <div key={i} className="flex items-start gap-2 p-2.5 rounded-lg"
                      style={{ background:'rgba(45,95,138,0.15)', border:'1px solid rgba(45,95,138,0.25)' }}>
                      <Icon size={13} style={{ color:'#00c2ff', flexShrink:0, marginTop:2 }}/>
                      <div>
                        <div style={{ fontSize:'0.78rem', fontWeight:600, color:'#e8edf5', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{line1}</div>
                        <div style={{ fontSize:'0.7rem', color:'#8fa3c0' }}>{line2}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Form fields */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Service Type</Label>
                    <select value={form.serviceType || selected.service_type}
                      onChange={e => setForm(p => ({ ...p, serviceType: e.target.value }))}>
                      {Object.keys(SERVICE_INTERVALS).map(s => <option key={s} value={s}>{s}</option>)}
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <Label>Technician</Label>
                    <input value={form.technician}
                      onChange={e => setForm(p => ({ ...p, technician: e.target.value }))}
                      placeholder="Technician name"/>
                  </div>
                  <div>
                    <Label>Service Date</Label>
                    <input type="date" value={form.serviceDate}
                      onChange={e => setForm(p => ({ ...p, serviceDate: e.target.value }))}/>
                  </div>
                  <div>
                    <Label>Current Mileage (km)</Label>
                    <input type="number" value={form.mileage}
                      onChange={e => setForm(p => ({ ...p, mileage: e.target.value }))}
                      placeholder={`e.g. ${selected.vehicle_mileage || '45000'}`}/>
                  </div>
                  <div>
                    <Label>Final Cost (LKR) *</Label>
                    <input type="number" value={form.cost}
                      onChange={e => setForm(p => ({ ...p, cost: e.target.value }))}
                      placeholder={selected.estimated_cost ? `Est. ${selected.estimated_cost}` : 'e.g. 3500'}
                      style={{ borderColor: !form.cost ? 'rgba(255,183,0,0.5)' : '' }}/>
                  </div>
                  <div>
                    <Label>Payment Status</Label>
                    <select value={form.paymentStatus}
                      onChange={e => setForm(p => ({ ...p, paymentStatus: e.target.value }))}>
                      <option value="unpaid">Unpaid</option>
                      <option value="paid">Paid</option>
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <Label>Description of Repair</Label>
                  <textarea value={form.description}
                    onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                    rows={2} placeholder="Describe work performed, observations..."/>
                </div>

                {/* Owner's original description */}
                {selected.description && (
                  <div className="p-3 rounded-lg" style={{ background:'rgba(167,139,250,0.08)', border:'1px solid rgba(167,139,250,0.25)' }}>
                    <div style={{ fontSize:'0.68rem', color:'#a78bfa', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:4 }}>
                      Customer's Issue Description
                    </div>
                    <div style={{ fontSize:'0.82rem', color:'#e8edf5' }}>{selected.description}</div>
                  </div>
                )}

                {/* Parts replaced */}
                <div>
                  <Label>Parts Replaced</Label>
                  <div className="flex gap-2 mb-2">
                    <input value={form.newPart}
                      onChange={e => setForm(p => ({ ...p, newPart: e.target.value }))}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addPart())}
                      placeholder="Add a part and press Enter..."/>
                    <button onClick={addPart} className="btn-primary"
                      style={{ whiteSpace:'nowrap', padding:'0.5rem 0.75rem' }}>
                      <Plus size={14}/>
                    </button>
                  </div>
                  {form.parts.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {form.parts.map((p, i) => (
                        <div key={i} className="flex items-center gap-1.5 px-3 py-1 rounded-full"
                          style={{ background:'rgba(0,194,255,0.1)', border:'1px solid rgba(0,194,255,0.3)' }}>
                          <span style={{ fontSize:'0.78rem', color:'#00c2ff' }}>{p}</span>
                          <button onClick={() => setForm(prev => ({ ...prev, parts: prev.parts.filter((_,j)=>j!==i) }))}
                            style={{ background:'none', border:'none', color:'#8fa3c0', cursor:'pointer', padding:0, display:'flex' }}>
                            <X size={12}/>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Smart Prediction */}
                <div className="rounded-xl p-4"
                  style={{ background:'rgba(0,194,255,0.05)', border:'1px solid rgba(0,194,255,0.2)' }}>
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingUp size={15} style={{ color:'#00c2ff' }}/>
                    <h4 style={{ fontFamily:'Rajdhani', fontWeight:700, color:'#00c2ff',
                      fontSize:'0.95rem', margin:0, letterSpacing:'0.05em' }}>
                      🤖 Smart Maintenance Prediction
                    </h4>
                    <span style={{ fontSize:'0.68rem', color:'#8fa3c0', marginLeft:'auto' }}>
                      Based on {serviceType || 'service type'} intervals
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-start gap-3 p-3 rounded-lg"
                      style={{ background:'rgba(0,229,160,0.08)', border:'1px solid rgba(0,229,160,0.2)' }}>
                      <Calendar size={15} style={{ color:'#00e5a0', flexShrink:0 }}/>
                      <div>
                        <p style={{ fontSize:'0.65rem', color:'#8fa3c0', textTransform:'uppercase', letterSpacing:'0.1em', margin:0 }}>
                          Next Service Date
                        </p>
                        <p style={{ fontFamily:'Rajdhani', fontSize:'1.05rem', fontWeight:700, color:'#00e5a0', margin:'2px 0 0' }}>
                          {nextServiceDate}
                        </p>
                        <p style={{ fontSize:'0.65rem', color:'#8fa3c0', margin:0 }}>
                          In {interval.months} months
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 rounded-lg"
                      style={{ background:'rgba(255,183,0,0.08)', border:'1px solid rgba(255,183,0,0.2)' }}>
                      <Gauge size={15} style={{ color:'#ffb700', flexShrink:0 }}/>
                      <div>
                        <p style={{ fontSize:'0.65rem', color:'#8fa3c0', textTransform:'uppercase', letterSpacing:'0.1em', margin:0 }}>
                          Next Service Mileage
                        </p>
                        <p style={{ fontFamily:'Rajdhani', fontSize:'1.05rem', fontWeight:700, color:'#ffb700', margin:'2px 0 0' }}>
                          {typeof nextMileage === 'number' ? `${nextMileage.toLocaleString()} km` : '—'}
                        </p>
                        <p style={{ fontSize:'0.65rem', color:'#8fa3c0', margin:0 }}>
                          {interval.km > 0 ? `+${interval.km.toLocaleString()} km` : 'Time-based only'}
                        </p>
                      </div>
                    </div>
                  </div>
                  {isHighMileage && (
                    <div className="flex items-center gap-2 mt-3 p-2.5 rounded-lg"
                      style={{ background:'rgba(255,107,53,0.1)', border:'1px solid rgba(255,107,53,0.3)' }}>
                      <AlertTriangle size={13} style={{ color:'#ff6b35' }}/>
                      <span style={{ fontSize:'0.75rem', color:'#ff6b35' }}>
                        High mileage vehicle — recommend comprehensive inspection
                      </span>
                    </div>
                  )}
                  <p style={{ fontSize:'0.68rem', color:'#8fa3c0', marginTop:8, marginBottom:0, textAlign:'center' }}>
                    ✅ These dates will be saved to the owner's service records and trigger reminders automatically
                  </p>
                </div>

                {/* Complete button */}
                <button className="btn-primary w-full py-3 text-sm"
                  onClick={handleComplete} disabled={saving}>
                  {saving ? (
                    <span className="flex items-center justify-center gap-2">
                      <div style={{ width:14, height:14, border:'2px solid rgba(255,255,255,0.3)',
                        borderTop:'2px solid white', borderRadius:'50%', animation:'spin 0.8s linear infinite' }}/>
                      Saving...
                    </span>
                  ) : (
                    '✓ Mark as Completed & Save Service Record'
                  )}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}