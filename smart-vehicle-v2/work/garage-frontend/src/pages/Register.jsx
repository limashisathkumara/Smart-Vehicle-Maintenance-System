import { useState } from 'react';
import { motion } from 'framer-motion';
import { Wrench, Eye, EyeOff, AlertCircle, CheckCircle, Building2, User, Phone, MapPin, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';

const SERVICE_TYPES = [
  { value: 'garage',         label: 'Garage' },
  { value: 'service_center', label: 'Service Center' },
  { value: 'tyre_center',    label: 'Tyre Center' },
  { value: 'wash_center',    label: 'Wash Center' },
  { value: 'repair_center',  label: 'Repair Center' },
  { value: 'other',          label: 'Other' },
];

const inputStyle = {
  width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(0,194,255,0.2)',
  borderRadius: '0.75rem', padding: '0.75rem 1rem', color: '#e8edf5', fontSize: '0.9rem',
  outline: 'none', boxSizing: 'border-box',
};

const labelStyle = { display: 'block', color: '#8fa3c0', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.08em' };

function Field({ label, children }) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  );
}

export default function Register() {
  const { registerGarage } = useApp();
  const [step, setStep] = useState(1); // 1=personal, 2=garage details, 3=submitted
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '',
    garageName: '', businessRegistrationNo: '', serviceType: 'garage',
    address: '', city: '', district: '', contactNumber: '', openingHours: '',
    description: '',
  });

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password || !form.garageName) {
      setError('Please fill all required fields.'); return;
    }
    setError(''); setLoading(true);
    try {
      const result = await registerGarage(form);
      if (result?.success) {
        setStep(3);
      } else {
        setError(result?.message || 'Registration failed. Please try again.');
      }
    } catch (err) {
      setError('Registration failed. Please try again.');
    } finally { setLoading(false); }
  };

  const inputFocus = (e) => e.target.style.borderColor = 'rgba(0,194,255,0.6)';
  const inputBlur  = (e) => e.target.style.borderColor = 'rgba(0,194,255,0.2)';

  if (step === 3) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #040d1a 0%, #0a1628 50%, #071320 100%)' }}>
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center p-8 max-w-md">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center mx-auto mb-6 shadow-2xl">
            <CheckCircle size={48} color="white" />
          </div>
          <h1 style={{ color: '#e8edf5', fontSize: '1.8rem', fontWeight: 700, marginBottom: '1rem' }}>Registration Submitted!</h1>
          <p style={{ color: '#8fa3c0', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
            Your garage registration has been submitted successfully. An OTP has been sent to your email for verification.
          </p>
          <div style={{ background: 'rgba(0,194,255,0.08)', border: '1px solid rgba(0,194,255,0.2)', borderRadius: '1rem', padding: '1.5rem', textAlign: 'left' }}>
            <p style={{ color: '#00c2ff', fontWeight: 700, marginBottom: '0.75rem' }}>What happens next?</p>
            {[
              '1. Verify your email with the OTP sent to you',
              '2. The System Admin will review your registration',
              '3. You will be notified once your garage is approved',
              '4. After approval, you can log in to the Garage Dashboard',
            ].map(step => (
              <p key={step} style={{ color: '#8fa3c0', fontSize: '0.85rem', marginBottom: '0.5rem' }}>{step}</p>
            ))}
          </div>
          <a href="/login" style={{ display: 'inline-block', marginTop: '2rem', padding: '0.875rem 2rem', borderRadius: '0.75rem', background: 'linear-gradient(135deg,#00c2ff,#0099cc)', color: '#040d1a', fontWeight: 700, textDecoration: 'none' }}>
            Go to Login
          </a>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden py-8"
      style={{ background: 'linear-gradient(135deg, #040d1a 0%, #0a1628 50%, #071320 100%)' }}>
      <div className="absolute inset-0 opacity-10"
        style={{ backgroundImage: 'linear-gradient(rgba(0,194,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(0,194,255,0.3) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />

      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
        className="relative w-full max-w-2xl mx-4">

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-3"
            style={{ background: 'linear-gradient(135deg,#00c2ff22,#00c2ff11)', border: '1px solid rgba(0,194,255,0.4)' }}>
            <Wrench size={30} style={{ color: '#00c2ff' }} />
          </div>
          <h1 className="text-3xl font-bold mb-1" style={{ color: '#e8edf5', fontFamily: 'Rajdhani', letterSpacing: '0.08em' }}>
            AUTO<span style={{ color: '#00c2ff' }}>CARE</span> PRO
          </h1>
          <p style={{ color: '#8fa3c0', fontSize: '0.85rem' }}>Register your Garage / Service Center</p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-4 mb-6">
          {[{ n: 1, label: 'Account', icon: User }, { n: 2, label: 'Garage', icon: Building2 }].map(({ n, label, icon: Icon }) => (
            <div key={n} className="flex items-center gap-2">
              <div className="flex items-center gap-2">
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: step >= n ? 'linear-gradient(135deg,#00c2ff,#0099cc)' : 'rgba(255,255,255,0.08)',
                  border: `1px solid ${step >= n ? '#00c2ff' : 'rgba(0,194,255,0.2)'}`,
                  color: step >= n ? '#040d1a' : '#8fa3c0', fontWeight: 700, fontSize: '0.85rem',
                }}>
                  {n}
                </div>
                <span style={{ color: step >= n ? '#00c2ff' : '#8fa3c0', fontSize: '0.8rem', fontWeight: 600 }}>{label}</span>
              </div>
              {n < 2 && <div style={{ width: 40, height: 1, background: step > n ? '#00c2ff' : 'rgba(0,194,255,0.2)' }} />}
            </div>
          ))}
        </div>

        <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(0,194,255,0.15)', borderRadius: '1.25rem', padding: '2rem', backdropFilter: 'blur(20px)' }}>

          {error && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="flex items-center gap-2 p-3 rounded-xl mb-5"
              style={{ background: 'rgba(255,80,80,0.1)', border: '1px solid rgba(255,80,80,0.3)' }}>
              <AlertCircle size={16} style={{ color: '#ff5050', flexShrink: 0 }} />
              <p style={{ color: '#ff5050', fontSize: '0.85rem' }}>{error}</p>
            </motion.div>
          )}

          <form onSubmit={step === 1 ? (e) => { e.preventDefault(); setError(''); setStep(2); } : handleSubmit}>

            {/* STEP 1: Personal / Account Details */}
            {step === 1 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                <div style={{ color: '#00c2ff', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <User size={14} /> Account Details
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Your Full Name *">
                    <input type="text" value={form.name} onChange={set('name')} placeholder="John Silva" required
                      style={inputStyle} onFocus={inputFocus} onBlur={inputBlur} />
                  </Field>
                  <Field label="Email Address *">
                    <input type="email" value={form.email} onChange={set('email')} placeholder="owner@garage.com" required
                      style={inputStyle} onFocus={inputFocus} onBlur={inputBlur} />
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Phone Number">
                    <input type="tel" value={form.phone} onChange={set('phone')} placeholder="+94 77 123 4567"
                      style={inputStyle} onFocus={inputFocus} onBlur={inputBlur} />
                  </Field>
                  <Field label="Password *">
                    <div style={{ position: 'relative' }}>
                      <input type={showPass ? 'text' : 'password'} value={form.password} onChange={set('password')}
                        placeholder="Min. 8 characters" required minLength={8}
                        style={{ ...inputStyle, paddingRight: '2.5rem' }} onFocus={inputFocus} onBlur={inputBlur} />
                      <button type="button" onClick={() => setShowPass(p => !p)}
                        style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#8fa3c0', cursor: 'pointer' }}>
                        {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </Field>
                </div>

                <button type="submit" style={{ width: '100%', padding: '0.875rem', borderRadius: '0.75rem', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '1rem', background: 'linear-gradient(135deg,#00c2ff,#0099cc)', color: '#040d1a', marginTop: '0.5rem' }}>
                  Next: Garage Details →
                </button>

                <p style={{ textAlign: 'center', color: '#8fa3c0', fontSize: '0.8rem', marginTop: '1rem' }}>
                  Already registered?{' '}
                  <a href="/login" style={{ color: '#00c2ff', textDecoration: 'none', fontWeight: 600 }}>Sign in here</a>
                </p>
              </motion.div>
            )}

            {/* STEP 2: Garage Details */}
            {step === 2 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                <div style={{ color: '#00c2ff', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Building2 size={14} /> Garage / Service Center Details
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Garage / Business Name *">
                    <input type="text" value={form.garageName} onChange={set('garageName')} placeholder="Lanka Motors Service Center" required
                      style={inputStyle} onFocus={inputFocus} onBlur={inputBlur} />
                  </Field>
                  <Field label="Business Registration No.">
                    <input type="text" value={form.businessRegistrationNo} onChange={set('businessRegistrationNo')} placeholder="PV 12345"
                      style={inputStyle} onFocus={inputFocus} onBlur={inputBlur} />
                  </Field>
                </div>

                <Field label="Service Type *">
                  <select value={form.serviceType} onChange={set('serviceType')}
                    style={{ ...inputStyle, cursor: 'pointer' }} onFocus={inputFocus} onBlur={inputBlur}>
                    {SERVICE_TYPES.map(st => <option key={st.value} value={st.value} style={{ background: '#0a1628', color: '#e8edf5' }}>{st.label}</option>)}
                  </select>
                </Field>

                <Field label="Address">
                  <input type="text" value={form.address} onChange={set('address')} placeholder="45 Galle Road, Colombo 03"
                    style={inputStyle} onFocus={inputFocus} onBlur={inputBlur} />
                </Field>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="City">
                    <input type="text" value={form.city} onChange={set('city')} placeholder="Colombo"
                      style={inputStyle} onFocus={inputFocus} onBlur={inputBlur} />
                  </Field>
                  <Field label="District">
                    <input type="text" value={form.district} onChange={set('district')} placeholder="Colombo District"
                      style={inputStyle} onFocus={inputFocus} onBlur={inputBlur} />
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Contact Number">
                    <input type="tel" value={form.contactNumber} onChange={set('contactNumber')} placeholder="+94 11 234 5678"
                      style={inputStyle} onFocus={inputFocus} onBlur={inputBlur} />
                  </Field>
                  <Field label="Opening Hours">
                    <input type="text" value={form.openingHours} onChange={set('openingHours')} placeholder="Mon-Sat 8am-6pm"
                      style={inputStyle} onFocus={inputFocus} onBlur={inputBlur} />
                  </Field>
                </div>

                <Field label="Description">
                  <textarea value={form.description} onChange={set('description')} rows={3}
                    placeholder="Brief description of your garage services..."
                    style={{ ...inputStyle, resize: 'none' }} onFocus={inputFocus} onBlur={inputBlur} />
                </Field>

                <div style={{ background: 'rgba(0,194,255,0.05)', border: '1px solid rgba(0,194,255,0.15)', borderRadius: '0.75rem', padding: '0.75rem 1rem' }}>
                  <p style={{ color: '#8fa3c0', fontSize: '0.75rem' }}>
                    🔐 After submission, an OTP will be sent to your email for verification. Your registration will then be reviewed by the System Admin. You can log in only after approval.
                  </p>
                </div>

                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(1)}
                    style={{ flex: 1, padding: '0.875rem', borderRadius: '0.75rem', border: '1px solid rgba(0,194,255,0.3)', background: 'transparent', color: '#00c2ff', fontWeight: 700, cursor: 'pointer' }}>
                    ← Back
                  </button>
                  <motion.button type="submit" disabled={loading} whileHover={{ scale: loading ? 1 : 1.02 }} whileTap={{ scale: loading ? 1 : 0.98 }}
                    style={{ flex: 2, padding: '0.875rem', borderRadius: '0.75rem', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: '1rem', background: loading ? 'rgba(0,194,255,0.3)' : 'linear-gradient(135deg,#00c2ff,#0099cc)', color: '#040d1a', opacity: loading ? 0.7 : 1 }}>
                    {loading ? 'Submitting…' : 'Submit Registration →'}
                  </motion.button>
                </div>
              </motion.div>
            )}
          </form>
        </div>
      </motion.div>
    </div>
  );
}
