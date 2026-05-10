import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const pageTitles = {
  '/': 'Dashboard',
  '/requests': 'Service Requests',
  '/processing': 'Service Processing',
  '/appointments': 'Appointments',
  '/history': 'Vehicle History',
  '/customers': 'Customers',
  '/analytics': 'Analytics',
  '/notifications': 'Notifications',
  '/settings': 'Settings',
};

export default function Layout() {
  const location = useLocation();
  const title = pageTitles[location.pathname] || 'AutoCare Pro';

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--navy)' }}>
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar title={title} />
        <main className="flex-1 overflow-y-auto p-6"
          style={{ background: 'linear-gradient(180deg, rgba(10,22,40,0.5) 0%, var(--navy) 100%)' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
