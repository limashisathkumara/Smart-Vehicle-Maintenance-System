import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard, Car, Wrench, BarChart3, Bell, LogOut,
  Sun, Moon, Menu, X, ShieldCheck, ChevronRight,
  ArrowRightLeft, Store, Settings, User, ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import LanguageSwitcher from '../common/LanguageSwitcher';
import { notifAPI } from '../../services/api';
import toast from 'react-hot-toast';

const NAV_ITEMS = [
  { to: '/dashboard',        icon: LayoutDashboard, labelKey: 'nav.dashboard'   },
  { to: '/vehicles',         icon: Car,             labelKey: 'nav.vehicles'    },
  { to: '/services',         icon: Wrench,          labelKey: 'nav.services'    },
  { to: '/service-requests', icon: Store,           labelKey: 'nav.bookService' },
  { to: '/transfer',         icon: ArrowRightLeft,  labelKey: 'nav.transfer'    },
  { to: '/analytics',        icon: BarChart3,       labelKey: 'nav.analytics'   },
];

/* ── User Avatar (Google photo or initials) ─────────────── */
function UserAvatar({ user, size = 'md' }) {
  const sizes = { sm:'w-7 h-7 text-xs', md:'w-9 h-9 text-sm', lg:'w-11 h-11 text-base' };
  const cls   = sizes[size] || sizes.md;

  if (user?.avatar_url) {
    return (
      <img
        src={user.avatar_url}
        alt={user.name}
        referrerPolicy="no-referrer"
        className={`${cls} rounded-xl object-cover shrink-0 ring-2 ring-white/20 dark:ring-slate-700`}
        onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='flex'; }}
      />
    );
  }
  const firstName = user?.name?.split(' ')[0] || 'U';
  return (
    <div className={`${cls} rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white font-bold shrink-0 shadow-sm`}>
      {firstName.charAt(0).toUpperCase()}
    </div>
  );
}

/* ── Provider badge (Google / Email) ────────────────────── */
function ProviderBadge({ provider }) {
  if (provider === 'google') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-1.5 py-0.5 rounded-full border border-red-200/60 dark:border-red-800/40">
        <svg width="8" height="8" viewBox="0 0 24 24">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
        Google
      </span>
    );
  }
  return null;
}

export default function AppLayout() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dark,        setDark]        = useState(() => document.documentElement.classList.contains('dark'));
  const [unread,      setUnread]      = useState(0);
  const [notifs,      setNotifs]      = useState([]);
  const [notifOpen,   setNotifOpen]   = useState(false);
  const [userMenuOpen,setUserMenuOpen]= useState(false);

  const notifRef   = useRef(null);
  const userRef    = useRef(null);

  useEffect(() => {
    notifAPI.getAll()
      .then(r => { setNotifs(r.data.notifications || []); setUnread(r.data.unread || 0); })
      .catch(() => {});
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (userRef.current  && !userRef.current.contains(e.target))  setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const toggleDark = () => {
    document.documentElement.classList.toggle('dark');
    const isDark = document.documentElement.classList.contains('dark');
    localStorage.setItem('va_dark', isDark);
    setDark(isDark);
  };

  const handleLogout = () => {
    logout();
    toast.success(t('nav.logout'));
    navigate('/login');
  };

  const handleMarkAllRead = async () => {
    await notifAPI.markAllRead();
    setUnread(0);
    setNotifs(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  // Map notification type/title to the correct page
  const getNotifLink = (n) => {
    const title = (n.title || '').toLowerCase();
    const msg   = (n.message || '').toLowerCase();
    const type  = (n.type || '').toLowerCase();
    if (type === 'transfer' || title.includes('transfer'))    return '/transfer';
    if (type === 'overdue'  || title.includes('overdue'))     return '/services';
    if (type === 'reminder' || title.includes('reminder'))    return '/services';
    if (type === 'service'  || title.includes('service'))     return '/services';
    if (title.includes('oil') || msg.includes('oil change'))  return '/services';
    if (title.includes('vehicle') || msg.includes('vehicle')) return '/vehicles';
    if (title.includes('booking') || type === 'booking')      return '/service-requests';
    if (title.includes('request') || type === 'request')      return '/service-requests';
    if (title.includes('analytic'))                           return '/analytics';
    return '/dashboard';
  };

  const handleNotifClick = async (n) => {
    if (!n.is_read) {
      notifAPI.markRead?.(n.id).catch(() => {});
      setNotifs(prev => prev.map(x => x.id === n.id ? { ...x, is_read: true } : x));
      setUnread(prev => Math.max(0, prev - 1));
    }
    setNotifOpen(false);
    navigate(getNotifLink(n));
  };

  const firstName = user?.name?.split(' ')[0] || 'User';

  /* ── Sidebar ── */
  const SidebarContent = ({ mobile = false }) => (
    <aside className={`flex flex-col h-full bg-white dark:bg-[#161b22] border-r border-slate-200/70 dark:border-[rgba(48,64,92,0.55)] ${mobile ? 'w-72' : 'w-64'}`}>
      {/* Logo */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-100 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-md shadow-brand-500/25">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z"/>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10l2 2h8.5M13 6h4l3 5v5h-7V6z"/>
            </svg>
          </div>
          <span className="font-bold text-slate-900 dark:text-white tracking-tight">{t('app.name')}</span>
        </div>
        {mobile && (
          <button onClick={() => setSidebarOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4"/>
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(({ to, icon: Icon, labelKey }) => (
          <NavLink key={to} to={to}
            onClick={() => mobile && setSidebarOpen(false)}
            className={({ isActive }) => `
              flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all duration-150
              ${isActive
                ? 'bg-brand-50 dark:bg-brand-900/25 text-brand-700 dark:text-brand-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
              }`}>
            {({ isActive }) => (
              <>
                <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-brand-600 dark:text-brand-400' : ''}`}/>
                <span className="flex-1 truncate">{t(labelKey)}</span>
                {isActive && <ChevronRight className="w-3.5 h-3.5 opacity-40 shrink-0"/>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User card */}
      <div className="px-3 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
        <Link to="/profile"
          onClick={() => mobile && setSidebarOpen(false)}
          className="flex items-center gap-3 px-2 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer transition-colors group">
          <UserAvatar user={user} size="md"/>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{user?.name}</p>
              <ProviderBadge provider={user?.auth_provider}/>
            </div>
            <p className="text-xs text-slate-400 truncate">{user?.email}</p>
          </div>
          <Settings className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-brand-500 transition-colors shrink-0"/>
        </Link>
      </div>
    </aside>
  );

  /* ── Main layout ── */
  return (
    <div className="flex h-screen bg-slate-50 dark:bg-[#0d1117] overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex lg:flex-shrink-0">
        <SidebarContent/>
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSidebarOpen(false)}/>
          <div className="absolute left-0 top-0 bottom-0 z-50 animate-slide-in">
            <SidebarContent mobile/>
          </div>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="sticky top-0 z-20 h-16 flex items-center gap-2 px-4 bg-white/90 dark:bg-[#161b22]/90 backdrop-blur-md border-b border-slate-200/70 dark:border-[rgba(48,64,92,0.55)] shrink-0">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
            <Menu className="w-5 h-5"/>
          </button>
          <div className="flex-1"/>

          <LanguageSwitcher/>

          {/* Dark toggle */}
          <button onClick={toggleDark} className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            {dark ? <Sun className="w-5 h-5"/> : <Moon className="w-5 h-5"/>}
          </button>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button onClick={() => { setNotifOpen(p => !p); setUserMenuOpen(false); }}
              className="relative p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <Bell className="w-5 h-5"/>
              {unread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 card shadow-2xl z-50 animate-scale-in overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    {t('nav.notifications', { defaultValue:'Notifications' })}
                  </span>
                  {unread > 0 && (
                    <button onClick={handleMarkAllRead} className="text-xs text-brand-600 dark:text-brand-400 hover:underline">
                      {t('nav.markAllRead', { defaultValue:'Mark all read' })}
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {notifs.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-slate-400">
                      {t('nav.noNotifications', { defaultValue:'No notifications' })}
                    </div>
                  ) : notifs.slice(0,8).map(n => (
                    <div key={n.id}
                      onClick={() => handleNotifClick(n)}
                      className={`px-4 py-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${!n.is_read ? 'bg-brand-50/50 dark:bg-brand-900/10' : ''}`}>
                      <div className="flex items-start gap-2">
                        <span className="text-base mt-0.5">
                          {n.type==='overdue'?'🔴':n.type==='reminder'?'🟡':n.type==='request'?'🔧':'🔔'}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{n.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{n.message}</p>
                        </div>
                        {!n.is_read && <div className="w-2 h-2 bg-brand-500 rounded-full shrink-0 mt-1"/>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User menu */}
          <div className="relative" ref={userRef}>
            <button
              onClick={() => { setUserMenuOpen(p => !p); setNotifOpen(false); }}
              className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <UserAvatar user={user} size="sm"/>
              <span className="hidden sm:block text-sm font-semibold text-slate-700 dark:text-slate-300 max-w-[100px] truncate">
                {firstName}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400"/>
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 top-12 w-56 card shadow-2xl z-50 animate-scale-in overflow-hidden">
                {/* Profile header */}
                <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <UserAvatar user={user} size="md"/>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{user?.name}</p>
                      <p className="text-xs text-slate-400 truncate">{user?.email}</p>
                      <ProviderBadge provider={user?.auth_provider}/>
                    </div>
                  </div>
                </div>
                {/* Menu items */}
                <div className="py-1">
                  <Link to="/profile" onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                    <User className="w-4 h-4 text-slate-400"/>
                    {t('nav.profile', { defaultValue:'My Profile' })}
                  </Link>
                  <Link to="/profile?tab=settings" onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                    <Settings className="w-4 h-4 text-slate-400"/>
                    {t('nav.settings', { defaultValue:'Settings' })}
                  </Link>
                </div>
                <div className="border-t border-slate-100 dark:border-slate-800 py-1">
                  <button onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                    <LogOut className="w-4 h-4"/>
                    {t('nav.logout')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
            <Outlet/>
          </div>
        </main>
      </div>
    </div>
  );
}
