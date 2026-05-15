import { useState, useEffect, useCallback, Fragment } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Plus, RefreshCw, AlertCircle } from 'lucide-react';
import { appointmentAPI, serviceRequestAPI } from '../services/api';
import { format, addDays, subDays, startOfWeek } from 'date-fns';

const BAY_COLORS = {
  1: { bg: 'rgba(0,194,255,0.15)', border: 'rgba(0,194,255,0.4)', text: '#00c2ff' },
  2: { bg: 'rgba(0,229,160,0.15)', border: 'rgba(0,229,160,0.4)', text: '#00e5a0' },
  3: { bg: 'rgba(255,107,53,0.15)', border: 'rgba(255,107,53,0.4)', text: '#ff6b35' },
};

const hours = ['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00'];
const days  = ['Mon','Tue','Wed','Thu','Fri','Sat'];

// Map a real DB appointment row → shape the UI expects
function normalizeApt(a) {
  // MySQL DATE column can come as: "2026-05-15", "2026-05-15T00:00:00.000Z", or a JS Date object
  let date = '';
  if (a.scheduled_date) {
    if (typeof a.scheduled_date === 'string') {
      date = a.scheduled_date.slice(0, 10);           // "2026-05-15T..." → "2026-05-15"
    } else if (a.scheduled_date instanceof Date) {
      date = a.scheduled_date.toISOString().slice(0, 10);
    } else {
      date = String(a.scheduled_date).slice(0, 10);   // fallback
    }
  }

  // MySQL TIME column can come as: "09:00:00" or "09:00"
  const time = String(a.scheduled_time || '09:00').slice(0, 5);

  return {
    id:        a.id,
    time,
    date,
    customer:  a.owner_name || a.customer_name || 'Unknown',
    vehicle:   a.make && a.model ? `${a.make} ${a.model}` : (a.vehicle || ''),
    plate:     a.license_plate || '',
    service:   a.service_type  || a.service || '',
    bay:       parseInt(a.bay_number) || 1,
    requestId: a.service_request_id || a.id,
    status:    a.status || 'scheduled',
  };
}

export default function Appointments() {
  const [view, setView]             = useState('day');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [allApts, setAllApts]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState('');
  const [showAdd, setShowAdd]       = useState(false);
  const [pendingReqs, setPending]   = useState([]);
  const [saving, setSaving]         = useState(false);
  const [newApt, setNewApt]         = useState({
    serviceRequestId: '',
    scheduledDate:    format(new Date(), 'yyyy-MM-dd'),
    scheduledTime:    '09:00',
    bayNumber:        1,
    notes:            '',
  });


  const loadData = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [aptRes, srRes] = await Promise.all([
        appointmentAPI.getAll(),
        serviceRequestAPI.getAll({ status: 'accepted' }),
      ]);
      const raw = aptRes.data?.appointments || aptRes.data?.requests || [];
      console.log('[Appointments] raw from API:', raw); // debug
      const normalized = raw.map(normalizeApt);
      console.log('[Appointments] normalized:', normalized); // debug
      setAllApts(normalized);
      setPending(srRes.data?.requests || []);
    } catch (err) {
      setError('Failed to load appointments. ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const dateStr   = format(selectedDate, 'yyyy-MM-dd');
  const dayApts   = allApts.filter(a => a.date === dateStr);
  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });

  const handleCreate = async () => {
    if (!newApt.serviceRequestId) return;
    setSaving(true); setError('');
    try {
      await appointmentAPI.create({
        serviceRequestId: parseInt(newApt.serviceRequestId),
        scheduledDate:    newApt.scheduledDate,
        scheduledTime:    newApt.scheduledTime,
        bayNumber:        newApt.bayNumber,
        notes:            newApt.notes,
      });
      setShowAdd(false);
      setNewApt({ serviceRequestId:'', scheduledDate: format(new Date(),'yyyy-MM-dd'), scheduledTime:'09:00', bayNumber:1, notes:'' });
      await loadData();
    } catch (err) {
      setError('Failed to schedule: ' + (err.response?.data?.error || err.message));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 fade-in-up">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 style={{ fontFamily:'Rajdhani', fontSize:'1.5rem', fontWeight:700, color:'#e8edf5', margin:0 }}>Appointments</h2>
          <p style={{ fontSize:'0.8rem', color:'#8fa3c0', margin:0 }}>Manage daily workload & scheduling</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg overflow-hidden" style={{ border:'1px solid rgba(45,95,138,0.4)' }}>
            {['day','week'].map(v => (
              <button key={v} onClick={() => setView(v)}
                className="px-4 py-1.5 text-xs font-semibold capitalize transition-colors"
                style={{ background: view===v ? 'rgba(0,194,255,0.2)' : 'transparent', color: view===v ? '#00c2ff' : '#8fa3c0', border:'none', cursor:'pointer', fontFamily:'DM Sans' }}>
                {v}
              </button>
            ))}
          </div>
          <button onClick={loadData} title="Refresh"
            style={{ background:'rgba(45,95,138,0.2)', border:'1px solid rgba(45,95,138,0.4)', color:'#8fa3c0', cursor:'pointer', borderRadius:8, padding:'0.4rem 0.6rem', display:'flex', alignItems:'center' }}>
            <RefreshCw size={14} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }}/>
          </button>
          <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-2">
            <Plus size={14}/> Schedule
          </button>
        </div>
      </div>

      {/* ── Error ── */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl text-sm"
          style={{ background:'rgba(255,59,48,0.1)', border:'1px solid rgba(255,59,48,0.3)', color:'#ff6b6b' }}>
          <AlertCircle size={16}/> {error}
        </div>
      )}

      {/* ── Pending banner ── */}
      {pendingReqs.length > 0 && (
        <div className="flex items-center justify-between p-3 rounded-xl"
          style={{ background:'rgba(255,193,7,0.1)', border:'1px solid rgba(255,193,7,0.3)' }}>
          <span style={{ fontSize:'0.8rem', color:'#ffc107' }}>
            ⚡ {pendingReqs.length} accepted request{pendingReqs.length > 1 ? 's' : ''} waiting to be scheduled
          </span>
          <button onClick={() => setShowAdd(true)}
            style={{ fontSize:'0.75rem', fontWeight:600, color:'#ffc107', background:'rgba(255,193,7,0.2)', border:'1px solid rgba(255,193,7,0.4)', borderRadius:6, padding:'0.3rem 0.7rem', cursor:'pointer' }}>
            Schedule Now
          </button>
        </div>
      )}

      {/* ── Date Navigator ── */}
      <div className="glass rounded-xl p-4 flex items-center justify-between">
        <button onClick={() => setSelectedDate(d => subDays(d, view==='week' ? 7 : 1))}
          style={{ background:'rgba(45,95,138,0.2)', border:'1px solid rgba(45,95,138,0.4)', color:'#8fa3c0', cursor:'pointer', borderRadius:8, padding:'0.5rem' }}>
          <ChevronLeft size={16}/>
        </button>
        <div className="text-center">
          <div style={{ fontFamily:'Rajdhani', fontSize:'1.2rem', fontWeight:700, color:'#e8edf5' }}>
            {format(selectedDate, 'EEEE, MMMM d, yyyy')}
          </div>
          <div style={{ fontSize:'0.75rem', color:'#8fa3c0' }}>
            {loading ? 'Loading…' : `${dayApts.length} appointment${dayApts.length !== 1 ? 's' : ''} scheduled`}
          </div>
        </div>
        <button onClick={() => setSelectedDate(d => addDays(d, view==='week' ? 7 : 1))}
          style={{ background:'rgba(45,95,138,0.2)', border:'1px solid rgba(45,95,138,0.4)', color:'#8fa3c0', cursor:'pointer', borderRadius:8, padding:'0.5rem' }}>
          <ChevronRight size={16}/>
        </button>
      </div>

      {/* ── Bay Legend ── */}
      <div className="flex gap-4">
        {[1,2,3].map(bay => (
          <div key={bay} className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
            style={{ background:BAY_COLORS[bay].bg, border:`1px solid ${BAY_COLORS[bay].border}` }}>
            <div style={{ width:8, height:8, borderRadius:'50%', background:BAY_COLORS[bay].text }}/>
            <span style={{ fontSize:'0.75rem', fontWeight:600, color:BAY_COLORS[bay].text }}>Bay {bay}</span>
          </div>
        ))}
      </div>

      {/* ── Loading ── */}
      {loading ? (
        <div className="glass rounded-xl p-8 text-center" style={{ color:'#8fa3c0', fontSize:'0.85rem' }}>
          <RefreshCw size={20} className="animate-spin mx-auto mb-2" style={{ color:'#00c2ff' }}/>
          Loading appointments…
        </div>
      ) : view === 'day' ? (

        /* ════════ DAY VIEW ════════ */
        <div className="glass rounded-xl overflow-hidden">
          <div className="grid" style={{ gridTemplateColumns:'80px 1fr 1fr 1fr' }}>
            {/* Header row */}
            <div style={{ padding:'0.75rem', borderBottom:'1px solid rgba(45,95,138,0.4)', fontSize:'0.7rem', color:'#8fa3c0', textTransform:'uppercase', letterSpacing:'0.1em' }}>TIME</div>
            {[1,2,3].map(bay => (
              <div key={bay} style={{ padding:'0.75rem', borderBottom:'1px solid rgba(45,95,138,0.4)', borderLeft:'1px solid rgba(45,95,138,0.3)', textAlign:'center' }}>
                <span style={{ fontSize:'0.75rem', fontWeight:700, color:BAY_COLORS[bay].text, textTransform:'uppercase', letterSpacing:'0.08em' }}>Bay {bay}</span>
              </div>
            ))}

            {/* Time slots */}
            {hours.map(hour => (
              <Fragment key={hour}>
                <div key={`t-${hour}`} style={{ padding:'0.75rem 1rem', borderBottom:'1px solid rgba(45,95,138,0.2)', fontSize:'0.75rem', fontWeight:600, color:'#8fa3c0', fontFamily:'Rajdhani' }}>
                  {hour}
                </div>
                {[1,2,3].map(bay => {
                  const apt = dayApts.find(a => a.time === hour && a.bay === bay);
                  return (
                    <div key={`${hour}-${bay}`} style={{ padding:'0.4rem', borderBottom:'1px solid rgba(45,95,138,0.2)', borderLeft:'1px solid rgba(45,95,138,0.3)', minHeight:'56px' }}>
                      {apt && (
                        <motion.div initial={{ opacity:0, scale:0.95 }} animate={{ opacity:1, scale:1 }}
                          className="rounded-lg p-2 h-full cursor-pointer"
                          title={`${apt.customer} · ${apt.vehicle} ${apt.plate ? `(${apt.plate})` : ''} · ${apt.service}`}
                          style={{ background:BAY_COLORS[bay].bg, border:`1px solid ${BAY_COLORS[bay].border}` }}>
                          <div style={{ fontSize:'0.78rem', fontWeight:700, color:BAY_COLORS[bay].text, lineHeight:1.2 }}>{apt.customer}</div>
                          <div style={{ fontSize:'0.68rem', color:'#8fa3c0' }}>{apt.vehicle}{apt.plate ? ` (${apt.plate})` : ''}</div>
                          <div style={{ fontSize:'0.68rem', color:'#8fa3c0' }}>{apt.service}</div>
                        </motion.div>
                      )}
                    </div>
                  );
                })}
              </Fragment>
            ))}
          </div>

          {dayApts.length === 0 && (
            <div style={{ textAlign:'center', padding:'2.5rem', color:'#8fa3c0', fontSize:'0.85rem' }}>
              No appointments for this day.
              <br/>
              <span style={{ fontSize:'0.75rem', color:'rgba(143,163,192,0.6)' }}>
                Accept a service request then click Schedule.
              </span>
            </div>
          )}
        </div>

      ) : (

        <div className="glass rounded-xl p-5">
          <div className="grid gap-3" style={{ gridTemplateColumns:'repeat(6, 1fr)' }}>
            {days.map((day, i) => {
              const d      = addDays(weekStart, i);
              const dStr   = format(d, 'yyyy-MM-dd');
              const isToday = dStr === format(new Date(), 'yyyy-MM-dd');
              const dayAps  = allApts.filter(a => a.date === dStr);
              return (
                <div key={day} style={{ cursor:'pointer' }}
                  onClick={() => { setSelectedDate(d); setView('day'); }}>
                  <div className="text-center mb-2 p-2 rounded-lg"
                    style={{ background: isToday ? 'rgba(0,194,255,0.15)' : 'transparent', border: isToday ? '1px solid rgba(0,194,255,0.3)' : '1px solid transparent' }}>
                    <div style={{ fontSize:'0.7rem', color:'#8fa3c0', textTransform:'uppercase', letterSpacing:'0.08em' }}>{day}</div>
                    <div style={{ fontFamily:'Rajdhani', fontSize:'1.3rem', fontWeight:700, color: isToday ? '#00c2ff' : '#e8edf5' }}>{format(d,'d')}</div>
                    {dayAps.length > 0 && (
                      <div style={{ fontSize:'0.65rem', color:'#8fa3c0' }}>{dayAps.length} appt{dayAps.length>1?'s':''}</div>
                    )}
                  </div>
                  <div className="space-y-1">
                    {dayAps.slice(0,3).map(apt => (
                      <div key={apt.id} className="p-2 rounded-lg"
                        style={{ background:BAY_COLORS[apt.bay]?.bg, border:`1px solid ${BAY_COLORS[apt.bay]?.border}` }}>
                        <div style={{ fontSize:'0.68rem', fontWeight:700, color:BAY_COLORS[apt.bay]?.text }}>{apt.time}</div>
                        <div style={{ fontSize:'0.65rem', color:'#8fa3c0', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{apt.customer}</div>
                      </div>
                    ))}
                    {dayAps.length > 3 && (
                      <div style={{ fontSize:'0.65rem', color:'#8fa3c0', textAlign:'center' }}>+{dayAps.length - 3} more</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ════════ SCHEDULE MODAL ════════ */}
      {showAdd && (
        <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}
          className="fixed inset-0 flex items-center justify-center z-50 p-4"
          style={{ background:'rgba(0,0,0,0.7)', backdropFilter:'blur(4px)' }}
          onClick={() => setShowAdd(false)}>
          <motion.div initial={{ scale:0.9 }} animate={{ scale:1 }}
            className="glass rounded-2xl p-6 w-full max-w-md space-y-4"
            onClick={e => e.stopPropagation()}>

            <h3 style={{ fontFamily:'Rajdhani', fontSize:'1.3rem', fontWeight:700, color:'#e8edf5', margin:0 }}>
              Schedule Appointment
            </h3>

            {/* Service request picker */}
            <div>
              <label style={{ fontSize:'0.7rem', color:'#8fa3c0', textTransform:'uppercase', letterSpacing:'0.1em', display:'block', marginBottom:'0.3rem' }}>
                Service Request *
              </label>
              <select value={newApt.serviceRequestId}
                onChange={e => setNewApt(p => ({ ...p, serviceRequestId: e.target.value }))}
                style={{ width:'100%' }}>
                <option value="">— Select an accepted request —</option>
                {pendingReqs.map(r => (
                  <option key={r.id} value={r.id}>
                    #{r.id} · {r.owner_name || 'Owner'} · {r.make} {r.model} · {r.service_type}
                  </option>
                ))}
              </select>
              {pendingReqs.length === 0 && (
                <p style={{ fontSize:'0.7rem', color:'#ffc107', marginTop:'0.3rem' }}>
                  No accepted requests yet — accept a service request first.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label style={{ fontSize:'0.7rem', color:'#8fa3c0', textTransform:'uppercase', letterSpacing:'0.1em', display:'block', marginBottom:'0.3rem' }}>Date *</label>
                <input type="date" value={newApt.scheduledDate}
                  min={format(new Date(), 'yyyy-MM-dd')}
                  onChange={e => setNewApt(p => ({ ...p, scheduledDate: e.target.value }))}
                  style={{ width:'100%' }}/>
              </div>
              <div>
                <label style={{ fontSize:'0.7rem', color:'#8fa3c0', textTransform:'uppercase', letterSpacing:'0.1em', display:'block', marginBottom:'0.3rem' }}>Time *</label>
                <select value={newApt.scheduledTime}
                  onChange={e => setNewApt(p => ({ ...p, scheduledTime: e.target.value }))}
                  style={{ width:'100%' }}>
                  {hours.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label style={{ fontSize:'0.7rem', color:'#8fa3c0', textTransform:'uppercase', letterSpacing:'0.1em', display:'block', marginBottom:'0.3rem' }}>Bay *</label>
              <select value={newApt.bayNumber}
                onChange={e => setNewApt(p => ({ ...p, bayNumber: parseInt(e.target.value) }))}
                style={{ width:'100%' }}>
                {[1,2,3].map(b => <option key={b} value={b}>Bay {b}</option>)}
              </select>
            </div>

            <div>
              <label style={{ fontSize:'0.7rem', color:'#8fa3c0', textTransform:'uppercase', letterSpacing:'0.1em', display:'block', marginBottom:'0.3rem' }}>Notes</label>
              <input value={newApt.notes}
                onChange={e => setNewApt(p => ({ ...p, notes: e.target.value }))}
                placeholder="Optional notes…"
                style={{ width:'100%' }}/>
            </div>

            {error && <p style={{ fontSize:'0.75rem', color:'#ff6b6b' }}>{error}</p>}

            <div className="flex gap-3">
              <button className="btn-primary flex-1" onClick={handleCreate}
                disabled={saving || !newApt.serviceRequestId}>
                {saving ? 'Scheduling…' : 'Confirm Appointment'}
              </button>
              <button onClick={() => setShowAdd(false)}
                style={{ background:'rgba(45,95,138,0.2)', border:'1px solid rgba(45,95,138,0.4)', color:'#8fa3c0', borderRadius:6, padding:'0.5rem 1rem', cursor:'pointer', fontFamily:'DM Sans' }}>
                Cancel
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
