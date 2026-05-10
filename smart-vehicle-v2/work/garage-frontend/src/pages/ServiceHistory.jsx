import { useState } from 'react';
import { motion } from 'framer-motion';
import { History, Search, Filter, Calendar, Gauge, DollarSign, Wrench, ChevronDown, ChevronUp } from 'lucide-react';
import { serviceHistory } from '../utils/mockData';

export default function ServiceHistory() {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [expanded, setExpanded] = useState(null);

  const serviceTypes = ['all', ...new Set(serviceHistory.map(h => h.serviceType))];

  const filtered = serviceHistory.filter(h => {
    const matchSearch = h.customer.toLowerCase().includes(search.toLowerCase()) ||
      h.vehicle.toLowerCase().includes(search.toLowerCase()) ||
      h.plate.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === 'all' || h.serviceType === filterType;
    return matchSearch && matchType;
  });

  return (
    <div className="space-y-5 fade-in-up">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(167,139,250,0.15)', border: '1px solid rgba(167,139,250,0.3)' }}>
          <History size={20} style={{ color: '#a78bfa' }} />
        </div>
        <div>
          <h2 style={{ fontFamily: 'Rajdhani', fontSize: '1.5rem', fontWeight: 700, color: '#e8edf5', margin: 0 }}>Vehicle Service History</h2>
          <p style={{ fontSize: '0.8rem', color: '#8fa3c0', margin: 0 }}>Full maintenance records per vehicle</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#8fa3c0' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by customer, vehicle, plate..."
            style={{ paddingLeft: '2rem', width: '260px' }} />
        </div>
        <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{ width: 'auto' }}>
          {serviceTypes.map(t => <option key={t} value={t}>{t === 'all' ? 'All Services' : t}</option>)}
        </select>
      </div>

      {/* History Cards */}
      <div className="space-y-3">
        {filtered.map((record, i) => (
          <motion.div key={record.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="glass rounded-xl overflow-hidden">
            {/* Card Header */}
            <div className="flex items-center justify-between p-4 cursor-pointer"
              onClick={() => setExpanded(expanded === record.id ? null : record.id)}>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: 'rgba(0,194,255,0.1)', border: '1px solid rgba(0,194,255,0.25)' }}>
                  <Wrench size={18} style={{ color: '#00c2ff' }} />
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <span style={{ fontFamily: 'Rajdhani', fontSize: '1.05rem', fontWeight: 700, color: '#e8edf5' }}>{record.vehicle}</span>
                    <span className="badge badge-completed">{record.serviceType}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#8fa3c0' }}>{record.plate} · {record.customer}</div>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="hidden md:flex items-center gap-5">
                  <div className="text-right">
                    <div style={{ fontSize: '0.68rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Date</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#e8edf5' }}>{record.date}</div>
                  </div>
                  <div className="text-right">
                    <div style={{ fontSize: '0.68rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Mileage</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#e8edf5' }}>{record.mileage.toLocaleString()} km</div>
                  </div>
                  <div className="text-right">
                    <div style={{ fontSize: '0.68rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Cost</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#00e5a0' }}>Rs. {record.cost.toLocaleString()}</div>
                  </div>
                </div>
                {expanded === record.id ? <ChevronUp size={16} style={{ color: '#8fa3c0' }} /> : <ChevronDown size={16} style={{ color: '#8fa3c0' }} />}
              </div>
            </div>

            {/* Expanded Details */}
            {expanded === record.id && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                style={{ borderTop: '1px solid rgba(45,95,138,0.3)' }}>
                <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p style={{ fontSize: '0.68rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 4px' }}>Technician</p>
                    <p style={{ fontSize: '0.9rem', color: '#e8edf5', fontWeight: 600, margin: 0 }}>{record.technician}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: '0.68rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 4px' }}>Next Service Date</p>
                    <p style={{ fontSize: '0.9rem', color: '#00e5a0', fontWeight: 600, margin: 0 }}>{record.nextService}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: '0.68rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 4px' }}>Next Mileage</p>
                    <p style={{ fontSize: '0.9rem', color: '#ffb700', fontWeight: 600, margin: 0 }}>{record.nextMileage.toLocaleString()} km</p>
                  </div>
                  <div>
                    <p style={{ fontSize: '0.68rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 4px' }}>Parts Replaced</p>
                    <div className="flex flex-wrap gap-1">
                      {record.parts.map((p, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-full" style={{ fontSize: '0.7rem', background: 'rgba(0,194,255,0.1)', color: '#00c2ff', border: '1px solid rgba(0,194,255,0.25)' }}>
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        ))}
        {filtered.length === 0 && (
          <div className="glass rounded-xl p-12 text-center" style={{ color: '#8fa3c0' }}>No history records found</div>
        )}
      </div>
    </div>
  );
}
