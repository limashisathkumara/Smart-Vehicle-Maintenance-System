import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { LayoutDashboard, ClipboardList, Wrench, CalendarDays, History, Users, BarChart3, Bell, Settings, LogOut, ChevronLeft, Zap } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const navItems = [
  { to: '/', icon: LayoutDashboard, key: 'dashboard' },
  { to: '/requests', icon: ClipboardList, key: 'serviceRequests' },
  { to: '/processing', icon: Wrench, key: 'serviceProcessing' },
  { to: '/appointments', icon: CalendarDays, key: 'appointments' },
  { to: '/history', icon: History, key: 'serviceHistory' },
  { to: '/customers', icon: Users, key: 'customers' },
  { to: '/analytics', icon: BarChart3, key: 'analytics' },
  { to: '/settings', icon: Settings, key: 'settings' },
];

export default function Sidebar() {
  const { t } = useTranslation();
  const { sidebarOpen, setSidebarOpen, logout, user } = useApp();

  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarOpen ? 240 : 72 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="sidebar-bg flex flex-col h-screen sticky top-0 z-50 flex-shrink-0"
      style={{ borderRight: '1px solid rgba(45,95,138,0.3)' }}
    >
      {/* Logo */}
      <div className="flex items-center justify-between p-4 h-16" style={{ borderBottom: '1px solid rgba(45,95,138,0.3)' }}>
        <AnimatePresence>
          {sidebarOpen && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex items-center gap-2 overflow-hidden">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #00c2ff22, #00c2ff44)', border: '1px solid rgba(0,194,255,0.4)' }}>
                <Zap size={16} style={{ color: '#00c2ff' }} />
              </div>
              <div>
                <div style={{ fontFamily: 'Rajdhani', fontWeight: 700, fontSize: '1rem', color: '#e8edf5', letterSpacing: '0.1em', lineHeight: 1 }}>
                  AUTO<span style={{ color: '#00c2ff' }}>CARE</span>
                </div>
                <div style={{ fontSize: '0.6rem', color: '#8fa3c0', letterSpacing: '0.15em' }}>PRO SYSTEM</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <button onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1.5 rounded-lg transition-colors flex-shrink-0"
          style={{ color: '#8fa3c0', background: 'rgba(45,95,138,0.2)', border: 'none', cursor: 'pointer' }}>
          <motion.div animate={{ rotate: sidebarOpen ? 0 : 180 }}>
            <ChevronLeft size={16} />
          </motion.div>
        </button>
      </div>

      {/* Nav items */}
      <nav className="flex-1 py-4 overflow-y-auto overflow-x-hidden">
        {navItems.map(({ to, icon: Icon, key }) => (
          <NavLink key={to} to={to} end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 mx-2 my-0.5 px-3 py-2.5 rounded-lg transition-all cursor-pointer ${isActive ? 'nav-item-active' : ''}`
            }
            style={({ isActive }) => ({
              color: isActive ? '#00c2ff' : '#8fa3c0',
              textDecoration: 'none',
              fontSize: '0.875rem',
              fontWeight: isActive ? 600 : 400,
            })}
          >
            {({ isActive }) => (
              <>
                <Icon size={18} className="flex-shrink-0" style={{ color: isActive ? '#00c2ff' : '#8fa3c0' }} />
                <AnimatePresence>
                  {sidebarOpen && (
                    <motion.span initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                      className="whitespace-nowrap overflow-hidden">
                      {t(key)}
                    </motion.span>
                  )}
                </AnimatePresence>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User + Logout */}
      <div style={{ borderTop: '1px solid rgba(45,95,138,0.3)' }} className="p-3">
        {sidebarOpen && (
          <div className="flex items-center gap-3 mb-3 px-2">
            <div className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold"
              style={{ background: 'linear-gradient(135deg, #00c2ff, #0060aa)', color: 'white' }}>
              {user?.name?.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <div className="text-xs font-semibold truncate" style={{ color: '#e8edf5' }}>{user?.name}</div>
              <div className="text-xs truncate" style={{ color: '#8fa3c0' }}>Administrator</div>
            </div>
          </div>
        )}
        <button onClick={logout}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg transition-colors"
          style={{ color: '#ff4757', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.875rem' }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,71,87,0.1)'}
          onMouseLeave={e => e.currentTarget.style.background = 'none'}>
          <LogOut size={18} className="flex-shrink-0" />
          {sidebarOpen && <span>Logout</span>}
        </button>
      </div>
    </motion.aside>
  );
}
