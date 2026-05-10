import { useApp } from '../../context/AppContext';
import { Wifi, WifiOff } from 'lucide-react';

export default function ApiStatusBadge() {
  const { apiOnline } = useApp();
  return (
    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg"
      style={{
        background: apiOnline ? 'rgba(0,229,160,0.1)' : 'rgba(255,183,0,0.1)',
        border: `1px solid ${apiOnline ? 'rgba(0,229,160,0.3)' : 'rgba(255,183,0,0.3)'}`,
      }}>
      {apiOnline
        ? <Wifi size={12} style={{ color: '#00e5a0' }} />
        : <WifiOff size={12} style={{ color: '#ffb700' }} />}
      <span style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.06em',
        color: apiOnline ? '#00e5a0' : '#ffb700' }}>
        {apiOnline ? 'LIVE' : 'DEMO'}
      </span>
    </div>
  );
}
