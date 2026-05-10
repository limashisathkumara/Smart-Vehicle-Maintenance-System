import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, Building2, DollarSign, Bell, Save, CheckCircle } from 'lucide-react';
import { servicePricing } from '../utils/mockData';

const tabs = [
  { id: 'profile', label: 'Garage Profile', icon: Building2 },
  { id: 'pricing', label: 'Service Pricing', icon: DollarSign },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');
  const [saved, setSaved] = useState(false);
  const [pricing, setPricing] = useState(servicePricing);
  const [notifSettings, setNotifSettings] = useState({
    newRequest: true, urgentService: true, appointmentReminder: true,
    dailySummary: false, weeklyReport: true, smsAlerts: false,
  });
  const [profile, setProfile] = useState({
    name: 'AutoCare Pro Service Center',
    address: '123 Galle Road, Colombo 7, Sri Lanka',
    phone: '+94 11 234 5678',
    email: 'info@autocaepro.lk',
    hours: '08:00 - 18:00',
    bays: 3,
    registration: 'REG-2018-COL-0045',
  });

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-5 fade-in-up max-w-4xl">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(0,194,255,0.15)', border: '1px solid rgba(0,194,255,0.3)' }}>
          <Settings size={20} style={{ color: '#00c2ff' }} />
        </div>
        <div>
          <h2 style={{ fontFamily: 'Rajdhani', fontSize: '1.5rem', fontWeight: 700, color: '#e8edf5', margin: 0 }}>Settings</h2>
          <p style={{ fontSize: '0.8rem', color: '#8fa3c0', margin: 0 }}>Manage your garage configuration</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'rgba(15,32,68,0.8)', border: '1px solid rgba(45,95,138,0.3)', width: 'fit-content' }}>
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg transition-all text-sm"
            style={{
              background: activeTab === tab.id ? 'rgba(0,194,255,0.15)' : 'transparent',
              border: activeTab === tab.id ? '1px solid rgba(0,194,255,0.4)' : '1px solid transparent',
              color: activeTab === tab.id ? '#00c2ff' : '#8fa3c0',
              cursor: 'pointer', fontFamily: 'DM Sans', fontWeight: activeTab === tab.id ? 600 : 400,
            }}>
            <tab.icon size={14} />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="glass rounded-xl p-6 space-y-4">
          <h3 style={{ fontFamily: 'Rajdhani', fontSize: '1.1rem', fontWeight: 700, color: '#e8edf5', margin: 0 }}>Garage Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              ['Garage Name', 'name', 'text'],
              ['Registration No.', 'registration', 'text'],
              ['Phone Number', 'phone', 'tel'],
              ['Email Address', 'email', 'email'],
              ['Operating Hours', 'hours', 'text'],
              ['Number of Service Bays', 'bays', 'number'],
            ].map(([label, field, type]) => (
              <div key={field}>
                <label style={{ fontSize: '0.72rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block', marginBottom: '0.4rem' }}>{label}</label>
                <input type={type} value={profile[field]} onChange={e => setProfile(p => ({ ...p, [field]: e.target.value }))} />
              </div>
            ))}
            <div className="md:col-span-2">
              <label style={{ fontSize: '0.72rem', color: '#8fa3c0', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block', marginBottom: '0.4rem' }}>Address</label>
              <input value={profile.address} onChange={e => setProfile(p => ({ ...p, address: e.target.value }))} />
            </div>
          </div>

          {/* Map placeholder */}
          <div className="rounded-xl overflow-hidden" style={{ height: 200, background: 'rgba(22,41,82,0.5)', border: '1px solid rgba(45,95,138,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: '2rem' }}>📍</div>
            <p style={{ color: '#8fa3c0', fontSize: '0.85rem', margin: 0 }}>AutoCare Pro — 123 Galle Road, Colombo 7</p>
            <p style={{ color: '#8fa3c0', fontSize: '0.75rem', margin: 0 }}>Map integration: Connect Google Maps API</p>
          </div>
        </motion.div>
      )}

      {/* Pricing Tab */}
      {activeTab === 'pricing' && (
        <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="glass rounded-xl p-6">
          <h3 style={{ fontFamily: 'Rajdhani', fontSize: '1.1rem', fontWeight: 700, color: '#e8edf5', marginBottom: '1.25rem' }}>Service Pricing (LKR)</h3>
          <div className="space-y-3">
            {pricing.map((item, i) => (
              <div key={i} className="flex items-center gap-4 p-3 rounded-lg" style={{ background: 'rgba(45,95,138,0.1)', border: '1px solid rgba(45,95,138,0.25)' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, color: '#e8edf5', fontSize: '0.9rem' }}>{item.service}</div>
                  <div style={{ fontSize: '0.72rem', color: '#8fa3c0' }}>Est. duration: {item.duration}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.75rem', color: '#8fa3c0' }}>Rs.</span>
                  <input type="number" value={item.price}
                    onChange={e => setPricing(prev => prev.map((p, j) => j === i ? { ...p, price: parseInt(e.target.value) || 0 } : p))}
                    style={{ width: '100px', textAlign: 'right' }} />
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="glass rounded-xl p-6 space-y-4">
          <h3 style={{ fontFamily: 'Rajdhani', fontSize: '1.1rem', fontWeight: 700, color: '#e8edf5', margin: 0 }}>Notification Preferences</h3>
          {[
            ['newRequest', 'New Service Request', 'Alert when a new service request arrives'],
            ['urgentService', 'Urgent Service Alert', 'Notify for critical/urgent vehicle conditions'],
            ['appointmentReminder', 'Appointment Reminder', 'Reminders for upcoming appointments'],
            ['dailySummary', 'Daily Summary', 'End-of-day summary report'],
            ['weeklyReport', 'Weekly Report', 'Weekly performance analytics digest'],
            ['smsAlerts', 'SMS Alerts', 'Send alerts via SMS to registered mobile'],
          ].map(([key, label, desc]) => (
            <div key={key} className="flex items-center justify-between p-4 rounded-lg"
              style={{ background: 'rgba(45,95,138,0.1)', border: '1px solid rgba(45,95,138,0.25)' }}>
              <div>
                <div style={{ fontWeight: 600, color: '#e8edf5', fontSize: '0.9rem' }}>{label}</div>
                <div style={{ fontSize: '0.75rem', color: '#8fa3c0' }}>{desc}</div>
              </div>
              <button onClick={() => setNotifSettings(p => ({ ...p, [key]: !p[key] }))}
                className="relative transition-all"
                style={{
                  width: 44, height: 24, borderRadius: 12, cursor: 'pointer', border: 'none',
                  background: notifSettings[key] ? 'rgba(0,194,255,0.8)' : 'rgba(45,95,138,0.4)',
                  transition: 'background 0.2s',
                }}>
                <div style={{
                  width: 18, height: 18, borderRadius: '50%', background: 'white',
                  position: 'absolute', top: 3, transition: 'left 0.2s',
                  left: notifSettings[key] ? 23 : 3,
                }} />
              </button>
            </div>
          ))}
        </motion.div>
      )}

      {/* Save Button */}
      <div className="flex items-center gap-4">
        <button onClick={handleSave} className="btn-primary flex items-center gap-2 px-6 py-2.5">
          <Save size={16} /> Save Changes
        </button>
        {saved && (
          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2" style={{ color: '#00e5a0' }}>
            <CheckCircle size={16} />
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Changes saved!</span>
          </motion.div>
        )}
      </div>
    </div>
  );
}
