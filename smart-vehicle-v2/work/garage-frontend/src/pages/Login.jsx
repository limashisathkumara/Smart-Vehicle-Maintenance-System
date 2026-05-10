import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Wrench, Shield, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Login() {
  const { t } = useTranslation();
  const { login } = useApp();
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [pendingApproval, setPendingApproval] = useState(false);
  const [rejected, setRejected] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setPendingApproval(false); setRejected(false);
    if (!email || !password) { setError('Please fill all fields'); return; }
    setLoading(true);
    try {
      const res = await login(email, password);
      if (!res?.success) {
        const errData = res;
        if (errData?.pendingApproval) { setPendingApproval(true); }
        else if (errData?.rejected) { setRejected(true); setError(errData?.message || 'Registration rejected.'); }
        else { setError(errData?.message || 'Invalid credentials.'); }
      }
    } catch { setError('Login failed. Please try again.'); }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #040d1a 0%, #0a1628 50%, #071320 100%)' }}>

      <div className="absolute inset-0 opacity-10"
        style={{ backgroundImage: 'linear-gradient(rgba(0,194,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(0,194,255,0.3) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-10"
        style={{ background: 'radial-gradient(circle, #00c2ff, transparent)', filter: 'blur(60px)' }} />
      <div className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full opacity-10"
        style={{ background: 'radial-gradient(circle, #ff6b35, transparent)', filter: 'blur(60px)' }} />

      <motion.div initial={{ opacity:0, y:30 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.6 }}
        className="relative w-full max-w-md mx-4">

        <div className="text-center mb-8">
          <motion.div initial={{ scale:0 }} animate={{ scale:1 }} transition={{ delay:0.2, type:'spring', stiffness:200 }}
            className="inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-4"
            style={{ background:'linear-gradient(135deg,#00c2ff22,#00c2ff11)', border:'1px solid rgba(0,194,255,0.4)', boxShadow:'0 0 30px rgba(0,194,255,0.2)' }}>
            <Wrench size={36} style={{ color:'#00c2ff' }} />
          </motion.div>
          <h1 className="text-4xl font-bold mb-1" style={{ color:'#e8edf5', fontFamily:'Rajdhani', letterSpacing:'0.08em' }}>
            AUTO<span style={{ color:'#00c2ff' }}>CARE</span> PRO
          </h1>
          <p className="text-sm" style={{ color:'#8fa3c0' }}>Smart Vehicle Management System</p>
        </div>

        <div className="glass rounded-2xl p-8" style={{ boxShadow:'0 20px 60px rgba(0,0,0,0.5)', background:'rgba(255,255,255,0.03)', border:'1px solid rgba(0,194,255,0.15)', backdropFilter:'blur(20px)' }}>
          <div className="flex items-center gap-2 mb-6">
            <Shield size={18} style={{ color:'#00c2ff' }} />
            <h2 style={{ fontFamily:'Rajdhani', fontSize:'1.4rem', fontWeight:700, letterSpacing:'0.1em', color:'#e8edf5' }}>
              GARAGE ADMIN PORTAL
            </h2>
          </div>

          {error && (
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}
              className="flex items-center gap-2 p-3 rounded-xl mb-5"
              style={{ background:'rgba(255,80,80,0.1)', border:'1px solid rgba(255,80,80,0.3)' }}>
              <AlertCircle size={16} style={{ color:'#ff5050', flexShrink:0 }} />
              <p style={{ color:'#ff5050', fontSize:'0.85rem' }}>{error}</p>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold mb-2 uppercase tracking-widest" style={{ color:'#8fa3c0' }}>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="garage@example.com" required
                style={{ width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(0,194,255,0.2)', borderRadius:'0.75rem', padding:'0.75rem 1rem', color:'#e8edf5', fontSize:'0.9rem', outline:'none', boxSizing:'border-box' }}
                onFocus={e => e.target.style.borderColor='rgba(0,194,255,0.6)'}
                onBlur={e  => e.target.style.borderColor='rgba(0,194,255,0.2)'}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-2 uppercase tracking-widest" style={{ color:'#8fa3c0' }}>Password</label>
              <div style={{ position:'relative' }}>
                <input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••" required
                  style={{ width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(0,194,255,0.2)', borderRadius:'0.75rem', padding:'0.75rem 2.5rem 0.75rem 1rem', color:'#e8edf5', fontSize:'0.9rem', outline:'none', boxSizing:'border-box' }}
                  onFocus={e => e.target.style.borderColor='rgba(0,194,255,0.6)'}
                  onBlur={e  => e.target.style.borderColor='rgba(0,194,255,0.2)'}
                />
                <button type="button" onClick={() => setShowPass(p => !p)}
                  style={{ position:'absolute', right:'0.75rem', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'#8fa3c0', cursor:'pointer' }}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {pendingApproval && (
              <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}
                className="p-4 rounded-xl mb-2"
                style={{ background:'rgba(255,180,0,0.1)', border:'1px solid rgba(255,180,0,0.4)' }}>
                <p style={{ color:'#ffb400', fontSize:'0.9rem', fontWeight:700, marginBottom:'0.25rem' }}>⏳ Registration Pending</p>
                <p style={{ color:'#ffb400', fontSize:'0.8rem', opacity:0.85 }}>
                  Your garage registration is pending System Admin approval. You will be notified once reviewed. Please check back later.
                </p>
              </motion.div>
            )}

            {rejected && (
              <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}
                className="p-4 rounded-xl mb-2"
                style={{ background:'rgba(255,80,80,0.1)', border:'1px solid rgba(255,80,80,0.4)' }}>
                <p style={{ color:'#ff5050', fontSize:'0.9rem', fontWeight:700, marginBottom:'0.25rem' }}>❌ Registration Rejected</p>
                <p style={{ color:'#ff5050', fontSize:'0.8rem', opacity:0.85 }}>{error}</p>
              </motion.div>
            )}

            {/* Info */}
            <div style={{ background:'rgba(0,194,255,0.05)', border:'1px solid rgba(0,194,255,0.15)', borderRadius:'0.75rem', padding:'0.75rem 1rem' }}>
              <p style={{ color:'#8fa3c0', fontSize:'0.75rem' }}>
                🔐 Approved garages only. New garage?{' '}
                <a href="/register" style={{ color:'#00c2ff', fontWeight:600, textDecoration:'none' }}>Register here</a>
              </p>
            </div>

            <motion.button type="submit" disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.02 }}
              whileTap={{ scale: loading ? 1 : 0.98 }}
              style={{ width:'100%', padding:'0.875rem', borderRadius:'0.75rem', border:'none', cursor: loading ? 'not-allowed' : 'pointer', fontWeight:700, fontSize:'1rem', letterSpacing:'0.05em', background: loading ? 'rgba(0,194,255,0.3)' : 'linear-gradient(135deg,#00c2ff,#0099cc)', color:'#040d1a', opacity: loading ? 0.7 : 1 }}>
              {loading ? 'Signing in…' : 'Sign In →'}
            </motion.button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
