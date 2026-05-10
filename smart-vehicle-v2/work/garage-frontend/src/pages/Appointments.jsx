import { useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, Clock, User, Car, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { appointments } from '../utils/mockData';
import { format, addDays, subDays, startOfWeek } from 'date-fns';

const BAY_COLORS = {
  1: { bg: 'rgba(0,194,255,0.15)', border: 'rgba(0,194,255,0.4)', text: '#00c2ff' },
  2: { bg: 'rgba(0,229,160,0.15)', border: 'rgba(0,229,160,0.4)', text: '#00e5a0' },
  3: { bg: 'rgba(255,107,53,0.15)', border: 'rgba(255,107,53,0.4)', text: '#ff6b35' },
};

const hours = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Appointments() {
  const [view, setView] = useState('day');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [apts, setApts] = useState(appointments);
  const [showAdd, setShowAdd] = useState(false);
  const [newApt, setNewApt] = useState({ time: '09:00', customer: '', vehicle: '', service: '', bay: 1 });

  const formattedDate = format(selectedDate, 'EEEE, MMMM d, yyyy');

  const addAppointment = () => {
    if (!newApt.customer) return;
    setApts(prev => [...prev, { id: `A${Date.now()}`, ...newApt, duration: 60 }]);
    setShowAdd(false);
    setNewApt({ time: '09:00', customer: '', vehicle: '', service: '', bay: 1 });
  };

  return (
    <div className="space-y-5 fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 style={{ fontFamily: 'Rajdhani', fontSize: '1.5rem', fontWeight: 700, color: '#e8edf5', margin: 0 }}>Appointments</h2>
          <p style={{ fontSize: '0.8rem', color: '#8fa3c0', margin: 0 }}>Manage daily workload & scheduling</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid rgba(45,95,138,0.4)' }}>
            {['day', 'week'].map(v => (
              <button key={v} onClick={() => setView(v)} className="px-4 py-1.5 text-xs font-semibold capitalize transition-colors"
                style={{
                  background: view === v ? 'rgba(0,194,255,0.2)' : 'transparent',
                  color: view === v ? '#00c2ff' : '#8fa3c0',
                  border: 'none', cursor: 'pointer', fontFamily: 'DM Sans',
                }}>
                {v}
              </button>
            ))}
          </div>
          <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-2">
            <Plus size={14} /> New
          </button>
        </div>
      </div>

      {/* Date Navigator */}
      <div className="glass rounded-xl p-4 flex items-center justify-between">
        <button onClick={() => setSelectedDate(d => subDays(d, 1))} style={{ background: 'rgba(45,95,138,0.2)', border: '1px solid rgba(45,95,138,0.4)', color: '#8fa3c0', cursor: 'pointer', borderRadius: 8, padding: '0.5rem' }}>
          <ChevronLeft size={16} />
        </button>
        <div className="text-center">
          <div style={{ fontFamily: 'Rajdhani', fontSize: '1.2rem', fontWeight: 700, color: '#e8edf5' }}>{formattedDate}</div>
          <div style={{ fontSize: '0.75rem', color: '#8fa3c0' }}>{apts.length} appointments scheduled</div>
        </div>
        <button onClick={() => setSelectedDate(d => addDays(d, 1))} style={{ background: 'rgba(45,95,138,0.2)', border: '1px solid rgba(45,95,138,0.4)', color: '#8fa3c0', cursor: 'pointer', borderRadius: 8, padding: '0.5rem' }}>
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Bay Legend */}
      <div className="flex gap-4">
        {[1, 2, 3].map(bay => (
          <div key={bay} className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
            style={{ background: BAY_COLORS[bay].bg, border: `1px solid ${BAY_COLORS[bay].border}` }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: BAY_COLORS[bay].text }} />
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: BAY_COLORS[bay].text }}>Bay {bay}</span>
          </div>
        ))}
      </div>

      {view === 'day' ? (
        /* Day view timeline */
        <div className="glass rounded-xl overflow-hidden">
          <div className="grid" style={{ gridTemplateColumns: '80px 1fr 1fr 1fr' }}>
            {/* Header */}
            <div style={{ padding: '0.75rem', borderBottom: '1px solid rgba(45,95,138,0.4)', fontSize: '0.7rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Time</div>
            {[1, 2, 3].map(bay => (
              <div key={bay} style={{ padding: '0.75rem', borderBottom: '1px solid rgba(45,95,138,0.4)', borderLeft: '1px solid rgba(45,95,138,0.3)', textAlign: 'center' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: BAY_COLORS[bay].text, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Bay {bay}</span>
              </div>
            ))}

            {/* Time slots */}
            {hours.map(hour => (
              <>
                <div key={hour} style={{ padding: '0.75rem 1rem', borderBottom: '1px solid rgba(45,95,138,0.2)', fontSize: '0.75rem', fontWeight: 600, color: '#8fa3c0', fontFamily: 'Rajdhani' }}>
                  {hour}
                </div>
                {[1, 2, 3].map(bay => {
                  const apt = apts.find(a => a.time === hour && a.bay === bay);
                  return (
                    <div key={bay} style={{ padding: '0.4rem', borderBottom: '1px solid rgba(45,95,138,0.2)', borderLeft: '1px solid rgba(45,95,138,0.3)', minHeight: '56px' }}>
                      {apt && (
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                          className="rounded-lg p-2 h-full cursor-pointer"
                          style={{ background: BAY_COLORS[bay].bg, border: `1px solid ${BAY_COLORS[bay].border}` }}>
                          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: BAY_COLORS[bay].text, lineHeight: 1.2 }}>{apt.customer}</div>
                          <div style={{ fontSize: '0.68rem', color: '#8fa3c0' }}>{apt.vehicle}</div>
                          <div style={{ fontSize: '0.68rem', color: '#8fa3c0' }}>{apt.service}</div>
                        </motion.div>
                      )}
                    </div>
                  );
                })}
              </>
            ))}
          </div>
        </div>
      ) : (
        /* Week view */
        <div className="glass rounded-xl p-5">
          <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
            {days.map((day, i) => {
              const d = addDays(startOfWeek(selectedDate, { weekStartsOn: 1 }), i);
              const isToday = format(d, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
              return (
                <div key={day}>
                  <div className="text-center mb-2 p-2 rounded-lg" style={{ background: isToday ? 'rgba(0,194,255,0.15)' : 'transparent', border: isToday ? '1px solid rgba(0,194,255,0.3)' : '1px solid transparent' }}>
                    <div style={{ fontSize: '0.7rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{day}</div>
                    <div style={{ fontFamily: 'Rajdhani', fontSize: '1.3rem', fontWeight: 700, color: isToday ? '#00c2ff' : '#e8edf5' }}>{format(d, 'd')}</div>
                  </div>
                  <div className="space-y-1">
                    {i < 3 && apts.slice(0, 2).map(apt => (
                      <div key={apt.id} className="p-2 rounded-lg" style={{ background: BAY_COLORS[apt.bay].bg, border: `1px solid ${BAY_COLORS[apt.bay].border}` }}>
                        <div style={{ fontSize: '0.68rem', fontWeight: 700, color: BAY_COLORS[apt.bay].text }}>{apt.time}</div>
                        <div style={{ fontSize: '0.65rem', color: '#8fa3c0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{apt.customer}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add Appointment Modal */}
      {showAdd && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 flex items-center justify-center z-50 p-4"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }} onClick={() => setShowAdd(false)}>
          <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="glass rounded-2xl p-6 w-full max-w-md space-y-4"
            onClick={e => e.stopPropagation()}>
            <h3 style={{ fontFamily: 'Rajdhani', fontSize: '1.3rem', fontWeight: 700, color: '#e8edf5', margin: 0 }}>New Appointment</h3>
            <div className="grid grid-cols-2 gap-3">
              <div><label style={{ fontSize: '0.7rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block', marginBottom: '0.3rem' }}>Time</label>
                <select value={newApt.time} onChange={e => setNewApt(p => ({ ...p, time: e.target.value }))}>
                  {hours.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
              <div><label style={{ fontSize: '0.7rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block', marginBottom: '0.3rem' }}>Bay</label>
                <select value={newApt.bay} onChange={e => setNewApt(p => ({ ...p, bay: parseInt(e.target.value) }))}>
                  {[1, 2, 3].map(b => <option key={b} value={b}>Bay {b}</option>)}
                </select>
              </div>
            </div>
            <div><label style={{ fontSize: '0.7rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block', marginBottom: '0.3rem' }}>Customer Name</label>
              <input value={newApt.customer} onChange={e => setNewApt(p => ({ ...p, customer: e.target.value }))} placeholder="Customer name" />
            </div>
            <div><label style={{ fontSize: '0.7rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block', marginBottom: '0.3rem' }}>Vehicle</label>
              <input value={newApt.vehicle} onChange={e => setNewApt(p => ({ ...p, vehicle: e.target.value }))} placeholder="Toyota Prius 2020" />
            </div>
            <div><label style={{ fontSize: '0.7rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block', marginBottom: '0.3rem' }}>Service</label>
              <input value={newApt.service} onChange={e => setNewApt(p => ({ ...p, service: e.target.value }))} placeholder="Oil Change" />
            </div>
            <div className="flex gap-3">
              <button className="btn-primary flex-1" onClick={addAppointment}>Add Appointment</button>
              <button onClick={() => setShowAdd(false)} style={{ background: 'rgba(45,95,138,0.2)', border: '1px solid rgba(45,95,138,0.4)', color: '#8fa3c0', borderRadius: 6, padding: '0.5rem 1rem', cursor: 'pointer', fontFamily: 'DM Sans' }}>Cancel</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
