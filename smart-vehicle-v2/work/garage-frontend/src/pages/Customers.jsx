import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Search, Phone, Mail, Car, History,
  X, RefreshCw, TrendingUp, DollarSign,
  Calendar, AlertCircle, ChevronRight,
} from 'lucide-react';
import { customerAPI } from '../services/api';

const COLORS = ['#00c2ff','#00e5a0','#ff6b35','#a78bfa','#ffb700','#ff4d4d'];

function Avatar({ name, size = 12, idx = 0 }) {
  const color = COLORS[idx % COLORS.length];
  return (
    <div style={{
      width: size*4, height: size*4, borderRadius: '50%',
      background: `linear-gradient(135deg, ${color}33, ${color}11)`,
      border: `1px solid ${color}44`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'Rajdhani', fontWeight: 700, fontSize: size*0.32+'rem',
      color, flexShrink: 0,
    }}>
      {name?.charAt(0)?.toUpperCase()}
    </div>
  );
}

function StatBox({ label, value, color = '#00c2ff' }) {
  return (
    <div style={{
      padding: '0.75rem', borderRadius: 10, textAlign: 'center',
      background: `${color}10`, border: `1px solid ${color}25`,
    }}>
      <div style={{ fontFamily:'Rajdhani', fontSize:'1.6rem', fontWeight:700, color, lineHeight:1 }}>{value}</div>
      <div style={{ fontSize:'0.65rem', color:'#8fa3c0', textTransform:'uppercase', letterSpacing:'0.08em', marginTop:2 }}>{label}</div>
    </div>
  );
}

export default function Customers() {
  const [customers,  setCustomers]  = useState([]);
  const [selected,   setSelected]   = useState(null);
  const [search,     setSearch]     = useState('');
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error,      setError]      = useState(null);

  const load = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else             setLoading(true);
    setError(null);
    try {
      const res = await customerAPI.getAll(search ? { search } : {});
      setCustomers(res.data.customers || []);
    } catch (err) {
      console.error('[Customers]', err);
      setError('Failed to load customers. Make sure the backend is running.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search]);

  // Initial load
  useEffect(() => { load(); }, []);

  // Search with debounce
  useEffect(() => {
    const timer = setTimeout(() => load(), 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Auto-refresh every 60 seconds so new bookings appear automatically
  useEffect(() => {
    const interval = setInterval(() => load(true), 60000);
    return () => clearInterval(interval);
  }, [load]);

  const handleRefresh = () => load(true);

  // Parse vehicles string from backend (joined with " | ")
  const parseVehicles = (vehicleStr) => {
    if (!vehicleStr) return [];
    return vehicleStr.split(' | ').filter(Boolean);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try { return new Date(dateStr).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' }); }
    catch { return dateStr; }
  };

  const formatCurrency = (val) =>
    `LKR ${parseFloat(val || 0).toLocaleString()}`;

  return (
    <div className="space-y-5 fade-in-up">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background:'rgba(0,229,160,0.15)', border:'1px solid rgba(0,229,160,0.3)' }}>
            <Users size={20} style={{ color:'#00e5a0' }}/>
          </div>
          <div>
            <h2 style={{ fontFamily:'Rajdhani', fontSize:'1.5rem', fontWeight:700, color:'#e8edf5', margin:0 }}>
              Customers
            </h2>
            <p style={{ fontSize:'0.8rem', color:'#8fa3c0', margin:0 }}>
              {loading ? 'Loading...' : `${customers.length} registered vehicle owners`}
            </p>
          </div>
        </div>
        <button onClick={handleRefresh} disabled={refreshing}
          className="p-2 rounded-lg transition-all"
          style={{ background:'rgba(45,95,138,0.2)', border:'1px solid rgba(45,95,138,0.4)' }}
          title="Refresh">
          <RefreshCw size={16} style={{ color:'#8fa3c0', animation: refreshing ? 'spin 0.8s linear infinite' : 'none' }}/>
        </button>
      </div>

      {/* Search */}
      <div className="relative" style={{ maxWidth:320 }}>
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color:'#8fa3c0' }}/>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, email, phone..."
          style={{ paddingLeft:'2rem', width:'100%' }}/>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl"
          style={{ background:'rgba(255,77,77,0.1)', border:'1px solid rgba(255,77,77,0.3)' }}>
          <AlertCircle size={18} style={{ color:'#ff4d4d', flexShrink:0 }}/>
          <span style={{ color:'#ff4d4d', fontSize:'0.85rem' }}>{error}</span>
          <button onClick={handleRefresh} style={{ marginLeft:'auto', color:'#ff4d4d', fontSize:'0.8rem', fontWeight:600 }}>Retry</button>
        </div>
      )}

      {/* Loading skeletons */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="glass rounded-xl p-5" style={{ border:'1px solid rgba(45,95,138,0.3)' }}>
              <div className="flex items-center gap-3 mb-4">
                <div style={{ width:48, height:48, borderRadius:'50%', background:'rgba(45,95,138,0.3)', animation:'pulse 1.5s infinite' }}/>
                <div style={{ flex:1 }}>
                  <div style={{ height:14, background:'rgba(45,95,138,0.3)', borderRadius:6, marginBottom:6, animation:'pulse 1.5s infinite' }}/>
                  <div style={{ height:10, background:'rgba(45,95,138,0.2)', borderRadius:6, width:'60%', animation:'pulse 1.5s infinite' }}/>
                </div>
              </div>
              {[1,2,3].map(j => (
                <div key={j} style={{ height:10, background:'rgba(45,95,138,0.2)', borderRadius:6, marginBottom:8, animation:'pulse 1.5s infinite' }}/>
              ))}
            </div>
          ))}
        </div>
      ) : customers.length === 0 ? (
        <div className="glass rounded-xl p-16 text-center" style={{ border:'1px solid rgba(45,95,138,0.3)' }}>
          <Users size={48} style={{ color:'#8fa3c0', margin:'0 auto 12px', opacity:0.3 }}/>
          <p style={{ color:'#8fa3c0', fontWeight:600 }}>
            {search ? 'No customers match your search' : 'No customers yet'}
          </p>
          <p style={{ color:'#8fa3c0', fontSize:'0.8rem', marginTop:4, opacity:0.7 }}>
            {!search && 'Customers appear automatically when vehicle owners book services at your garage.'}
          </p>
        </div>
      ) : (
        /* Customer cards grid */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {customers.map((c, i) => {
            const vehicles = parseVehicles(c.vehicles);
            return (
              <motion.div key={c.id}
                initial={{ opacity:0, y:15 }} animate={{ opacity:1, y:0 }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ scale:1.02, transition:{ duration:0.15 } }}
                onClick={() => setSelected(c)}
                className="glass rounded-xl p-5 cursor-pointer transition-all"
                style={{ border: selected?.id === c.id
                  ? '1px solid rgba(0,194,255,0.6)' : '1px solid rgba(45,95,138,0.3)' }}>

                {/* Top: avatar + name */}
                <div className="flex items-center gap-3 mb-4">
                  <Avatar name={c.name} size={12} idx={i}/>
                  <div className="flex-1 min-w-0">
                    <div style={{ fontWeight:700, color:'#e8edf5', fontSize:'0.95rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {c.name}
                    </div>
                    <div style={{ fontSize:'0.72rem', color: COLORS[i % COLORS.length], fontWeight:600 }}>
                      Customer #{c.id}
                    </div>
                  </div>
                  <ChevronRight size={14} style={{ color:'#8fa3c0', flexShrink:0 }}/>
                </div>

                {/* Contact info */}
                <div className="space-y-1.5 mb-4">
                  <div className="flex items-center gap-2">
                    <Mail size={11} style={{ color:'#8fa3c0', flexShrink:0 }}/>
                    <span style={{ fontSize:'0.75rem', color:'#8fa3c0', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {c.email}
                    </span>
                  </div>
                  {c.phone && (
                    <div className="flex items-center gap-2">
                      <Phone size={11} style={{ color:'#8fa3c0', flexShrink:0 }}/>
                      <span style={{ fontSize:'0.75rem', color:'#8fa3c0' }}>{c.phone}</span>
                    </div>
                  )}
                  {vehicles.length > 0 && (
                    <div className="flex items-start gap-2">
                      <Car size={11} style={{ color:'#8fa3c0', flexShrink:0, marginTop:2 }}/>
                      <span style={{ fontSize:'0.75rem', color:'#8fa3c0', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                        {vehicles[0]}{vehicles.length > 1 ? ` +${vehicles.length - 1} more` : ''}
                      </span>
                    </div>
                  )}
                </div>

                {/* Stats footer */}
                <div className="flex items-center justify-between pt-3"
                  style={{ borderTop:'1px solid rgba(45,95,138,0.3)' }}>
                  <div>
                    <span style={{ fontSize:'0.65rem', color:'#8fa3c0', textTransform:'uppercase', letterSpacing:'0.08em' }}>
                      Total Services
                    </span>
                    <div style={{ fontFamily:'Rajdhani', fontSize:'1.4rem', fontWeight:700, color:'#00c2ff', lineHeight:1 }}>
                      {c.total_services || 0}
                    </div>
                  </div>
                  <div className="text-right">
                    <span style={{ fontSize:'0.65rem', color:'#8fa3c0', textTransform:'uppercase', letterSpacing:'0.08em' }}>
                      Total Spent
                    </span>
                    <div style={{ fontSize:'0.82rem', fontWeight:700, color:'#00e5a0' }}>
                      {formatCurrency(c.total_spent)}
                    </div>
                  </div>
                  <div className="text-right">
                    <span style={{ fontSize:'0.65rem', color:'#8fa3c0', textTransform:'uppercase', letterSpacing:'0.08em' }}>
                      Last Visit
                    </span>
                    <div style={{ fontSize:'0.75rem', fontWeight:600, color:'#e8edf5' }}>
                      {formatDate(c.last_service)}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Customer Detail Slide Panel */}
      <AnimatePresence>
        {selected && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            className="fixed inset-0 flex items-center justify-end z-50"
            style={{ background:'rgba(0,0,0,0.6)', backdropFilter:'blur(4px)' }}
            onClick={() => setSelected(null)}>

            <motion.div initial={{ x:400 }} animate={{ x:0 }} exit={{ x:400 }}
              transition={{ type:'spring', damping:25 }}
              className="h-full w-full max-w-md glass overflow-y-auto"
              style={{ borderLeft:'1px solid rgba(45,95,138,0.5)' }}
              onClick={e => e.stopPropagation()}>

              <div className="p-6">
                {/* Panel header */}
                <div className="flex items-center justify-between mb-6">
                  <h3 style={{ fontFamily:'Rajdhani', fontSize:'1.3rem', fontWeight:700, color:'#e8edf5', margin:0 }}>
                    Customer Profile
                  </h3>
                  <button onClick={() => setSelected(null)}
                    style={{ background:'none', border:'none', color:'#8fa3c0', cursor:'pointer', padding:4 }}>
                    <X size={20}/>
                  </button>
                </div>

                {/* Avatar + name */}
                <div className="flex items-center gap-4 mb-6">
                  <Avatar name={selected.name} size={16} idx={customers.indexOf(selected)}/>
                  <div>
                    <div style={{ fontFamily:'Rajdhani', fontSize:'1.4rem', fontWeight:700, color:'#e8edf5' }}>
                      {selected.name}
                    </div>
                    <div style={{ fontSize:'0.75rem', color:'#00c2ff' }}>Customer #{selected.id}</div>
                  </div>
                </div>

                {/* Contact cards */}
                <div className="space-y-2 mb-5">
                  {[
                    [Mail,  'Email',  selected.email],
                    [Phone, 'Phone',  selected.phone || '—'],
                  ].map(([Icon, label, val]) => (
                    <div key={label} className="flex items-center gap-3 p-3 rounded-lg"
                      style={{ background:'rgba(45,95,138,0.15)', border:'1px solid rgba(45,95,138,0.3)' }}>
                      <Icon size={15} style={{ color:'#00c2ff', flexShrink:0 }}/>
                      <div>
                        <div style={{ fontSize:'0.65rem', color:'#8fa3c0', textTransform:'uppercase', letterSpacing:'0.08em' }}>{label}</div>
                        <div style={{ fontSize:'0.85rem', color:'#e8edf5' }}>{val}</div>
                      </div>
                    </div>
                  ))}

                  {/* Vehicles */}
                  <div className="p-3 rounded-lg"
                    style={{ background:'rgba(45,95,138,0.15)', border:'1px solid rgba(45,95,138,0.3)' }}>
                    <div className="flex items-center gap-2 mb-2">
                      <Car size={15} style={{ color:'#00c2ff' }}/>
                      <span style={{ fontSize:'0.65rem', color:'#8fa3c0', textTransform:'uppercase', letterSpacing:'0.08em' }}>Vehicles</span>
                    </div>
                    {parseVehicles(selected.vehicles).length > 0
                      ? parseVehicles(selected.vehicles).map((v, i) => (
                          <div key={i} style={{ fontSize:'0.85rem', color:'#e8edf5', marginBottom:2 }}>{v}</div>
                        ))
                      : <div style={{ fontSize:'0.85rem', color:'#8fa3c0' }}>No vehicles registered</div>
                    }
                  </div>
                </div>

                {/* Stats row */}
                <div className="grid grid-cols-3 gap-2 mb-5">
                  <StatBox label="Services"   value={selected.total_services || 0}          color="#00c2ff"/>
                  <StatBox label="Total Spent" value={`LKR\n${parseFloat(selected.total_spent||0).toLocaleString()}`} color="#00e5a0"/>
                  <StatBox label="Last Visit"  value={formatDate(selected.last_service)}     color="#a78bfa"/>
                </div>

                {/* Service history — loaded from service_requests */}
                <CustomerHistory customerId={selected.id} formatDate={formatDate}/>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Service history sub-component (loads per customer) ────────────
function CustomerHistory({ customerId, formatDate }) {
  const [history,  setHistory]  = useState([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    if (!customerId) return;
    setLoading(true);
    // Fetch all service requests for this customer from this garage
    import('../services/api').then(({ serviceRequestAPI }) => {
      serviceRequestAPI.getAll({})
        .then(res => {
          const all = res.data.serviceRequests || res.data.requests || [];
          setHistory(all.filter(r => r.owner_id === customerId));
        })
        .catch(() => setHistory([]))
        .finally(() => setLoading(false));
    });
  }, [customerId]);

  const STATUS_COLORS = {
    completed:   '#00e5a0',
    accepted:    '#00c2ff',
    pending:     '#ffb700',
    rejected:    '#ff4d4d',
    in_progress: '#ff6b35',
    scheduled:   '#a78bfa',
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <History size={15} style={{ color:'#8fa3c0' }}/>
        <h4 style={{ fontFamily:'Rajdhani', fontSize:'0.95rem', fontWeight:700, color:'#8fa3c0',
          letterSpacing:'0.08em', textTransform:'uppercase', margin:0 }}>
          Service History at Your Garage
        </h4>
      </div>

      {loading ? (
        <div style={{ color:'#8fa3c0', fontSize:'0.85rem', textAlign:'center', padding:'1rem 0' }}>Loading history...</div>
      ) : history.length === 0 ? (
        <div style={{ color:'#8fa3c0', fontSize:'0.85rem', textAlign:'center', padding:'1rem 0', opacity:0.7 }}>
          No service requests at your garage yet
        </div>
      ) : (
        <div className="space-y-2">
          {history.map((h, i) => {
            const statusColor = STATUS_COLORS[h.status] || '#8fa3c0';
            return (
              <div key={h.id || i} className="p-3 rounded-lg"
                style={{ background:'rgba(45,95,138,0.15)', border:'1px solid rgba(45,95,138,0.25)' }}>
                <div className="flex items-center justify-between mb-1">
                  <span style={{ fontSize:'0.82rem', fontWeight:700, color:'#e8edf5' }}>{h.service_type}</span>
                  <span style={{ fontSize:'0.7rem', fontWeight:700, padding:'2px 8px', borderRadius:99,
                    background:`${statusColor}22`, color:statusColor, border:`1px solid ${statusColor}44`,
                    textTransform:'capitalize' }}>
                    {h.status?.replace('_',' ')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div style={{ fontSize:'0.72rem', color:'#8fa3c0' }}>
                    {h.make} {h.model} · {h.license_plate}
                  </div>
                  {(h.final_cost > 0 || h.estimated_cost > 0) && (
                    <span style={{ fontSize:'0.78rem', fontWeight:700, color:'#00e5a0' }}>
                      LKR {parseFloat(h.final_cost || h.estimated_cost || 0).toLocaleString()}
                    </span>
                  )}
                </div>
                <div style={{ fontSize:'0.68rem', color:'#8fa3c0', marginTop:2 }}>
                  {formatDate(h.created_at)}
                  {h.description && ` · ${h.description}`}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}