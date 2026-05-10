import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Bell, Search, Globe, CheckCircle, AlertTriangle, Calendar, X, CheckCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import ApiStatusBadge from '../ui/ApiStatusBadge';

const langs = [
  { code: 'en', label: 'EN', full: 'English' },
  { code: 'si', label: 'සිං', full: 'සිංහල' },
  { code: 'ta', label: 'தமி', full: 'தமிழ்' },
];

export default function Navbar({ title }) {
  const { t, i18n } = useTranslation();
  const { notifications, markNotificationRead, markAllRead, unreadCount } = useApp();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showLang, setShowLang]     = useState(false);
  const [currentLang, setCurrentLang] = useState(
    () => localStorage.getItem('garage_lang') || i18n.language || 'en'
  );

  // Sync language on mount
  useState(() => {
    const saved = localStorage.getItem('garage_lang');
    if (saved && saved !== i18n.language) {
      i18n.changeLanguage(saved);
    }
  });

  const notifIcons = { new_request: Bell, urgent: AlertTriangle, completed: CheckCircle, appointment: Calendar };

  return (
    <header className="flex items-center justify-between px-6 h-16 flex-shrink-0"
      style={{ background: 'rgba(10,22,40,0.95)', borderBottom: '1px solid rgba(45,95,138,0.3)',
               backdropFilter: 'blur(10px)', position: 'sticky', top: 0, zIndex: 40 }}>
      <div>
        <h1 style={{ fontFamily: 'Rajdhani', fontSize: '1.5rem', fontWeight: 700,
          letterSpacing: '0.08em', color: '#e8edf5', margin: 0 }}>{title}</h1>
        <div style={{ fontSize: '0.7rem', color: '#8fa3c0', letterSpacing: '0.08em' }}>
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* API status */}
        <ApiStatusBadge />

        {/* Search */}
        <div className="relative hidden md:block">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#8fa3c0' }} />
          <input placeholder={t('search')} style={{ paddingLeft: '2rem', width: '200px', fontSize: '0.8rem' }} />
        </div>

        {/* Language switcher */}
        <div className="relative">
          <button onClick={() => { setShowLang(!showLang); setShowNotifs(false); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors"
            style={{ background: 'rgba(45,95,138,0.2)', border: '1px solid rgba(45,95,138,0.4)',
                     color: '#8fa3c0', cursor: 'pointer' }}>
            <Globe size={14} />
            <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>
              {langs.find(l => l.code === currentLang)?.label}
            </span>
          </button>
          <AnimatePresence>
            {showLang && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                className="absolute right-0 top-full mt-2 rounded-xl overflow-hidden glass"
                style={{ minWidth: '140px', zIndex: 100, boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
                {langs.map(l => (
                  <button key={l.code} onClick={() => {
                      i18n.changeLanguage(l.code);
                      setCurrentLang(l.code);
                      localStorage.setItem('garage_lang', l.code);
                      setShowLang(false);
                    }}
                    className="flex items-center gap-2 w-full px-4 py-2.5 text-left transition-colors"
                    style={{ background: currentLang === l.code ? 'rgba(0,194,255,0.1)' : 'none', border: 'none',
                             color: currentLang === l.code ? '#00c2ff' : '#8fa3c0', cursor: 'pointer', fontSize: '0.85rem' }}
                    onMouseEnter={e => { if (currentLang !== l.code) e.currentTarget.style.background = 'rgba(45,95,138,0.2)'; }}
                    onMouseLeave={e => { if (currentLang !== l.code) e.currentTarget.style.background = 'none'; }}>
                    <span style={{ fontWeight: 700, width: '2rem' }}>{l.label}</span>
                    <span>{l.full}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Notifications */}
        <div className="relative">
          <button onClick={() => { setShowNotifs(!showNotifs); setShowLang(false); }}
            className="relative p-2 rounded-lg transition-colors"
            style={{ background: 'rgba(45,95,138,0.2)', border: '1px solid rgba(45,95,138,0.4)', color: '#8fa3c0', cursor: 'pointer' }}>
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: '#ff4757', color: 'white', fontSize: '0.6rem' }}>{unreadCount}</span>
            )}
          </button>
          <AnimatePresence>
            {showNotifs && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                className="absolute right-0 top-full mt-2 rounded-xl glass overflow-hidden"
                style={{ width: '320px', zIndex: 100, boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
                <div className="flex items-center justify-between px-4 py-3"
                  style={{ borderBottom: '1px solid rgba(45,95,138,0.3)' }}>
                  <span style={{ fontFamily: 'Rajdhani', fontWeight: 700, fontSize: '1rem',
                    letterSpacing: '0.05em', color: '#e8edf5' }}>{t('notifications')}</span>
                  <div className="flex items-center gap-2">
                    <button onClick={markAllRead} title="Mark all read"
                      style={{ background: 'none', border: 'none', color: '#8fa3c0', cursor: 'pointer', display: 'flex' }}>
                      <CheckCheck size={14} />
                    </button>
                    <button onClick={() => setShowNotifs(false)}
                      style={{ background: 'none', border: 'none', color: '#8fa3c0', cursor: 'pointer', display: 'flex' }}>
                      <X size={14} />
                    </button>
                  </div>
                </div>
                <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  {notifications.map(n => {
                    const Icon = notifIcons[n.type] || Bell;
                    const isRead = n.read || n.is_read;
                    return (
                      <div key={n.id} onClick={() => markNotificationRead(n.id)}
                        className="flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors"
                        style={{ background: isRead ? 'none' : 'rgba(0,194,255,0.05)',
                                 borderBottom: '1px solid rgba(45,95,138,0.2)' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(45,95,138,0.2)'}
                        onMouseLeave={e => e.currentTarget.style.background = isRead ? 'none' : 'rgba(0,194,255,0.05)'}>
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ background: n.type === 'urgent' ? 'rgba(255,107,53,0.2)'
                            : n.type === 'completed' ? 'rgba(0,229,160,0.2)' : 'rgba(0,194,255,0.2)' }}>
                          <Icon size={14} style={{ color: n.type === 'urgent' ? '#ff6b35'
                            : n.type === 'completed' ? '#00e5a0' : '#00c2ff' }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p style={{ fontSize: '0.8rem', color: '#e8edf5', lineHeight: 1.4, margin: 0 }}>
                            {n.message || n.title}
                          </p>
                          <p style={{ fontSize: '0.7rem', color: '#8fa3c0', margin: '2px 0 0' }}>
                            {n.time || (n.created_at ? new Date(n.created_at).toLocaleString() : '')}
                          </p>
                        </div>
                        {!isRead && <div className="notification-dot flex-shrink-0 mt-1" />}
                      </div>
                    );
                  })}
                  {notifications.length === 0 && (
                    <div className="py-8 text-center" style={{ color: '#8fa3c0', fontSize: '0.85rem' }}>
                      No notifications
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}