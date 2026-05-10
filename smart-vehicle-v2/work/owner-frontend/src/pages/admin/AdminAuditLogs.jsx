import React, { useState, useEffect } from 'react';
import { Shield, ChevronLeft, ChevronRight } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

export default function AdminAuditLogs() {
  const [logs,    setLogs]    = useState([]);
  const [total,   setTotal]   = useState(0);
  const [page,    setPage]    = useState(1);
  const [loading, setLoading] = useState(true);
  const LIMIT = 50;

  useEffect(() => {
    setLoading(true);
    adminAPI.getAuditLogs({ page, limit: LIMIT })
      .then(r => { setLogs(r.data.logs || []); setTotal(r.data.total || 0); })
      .catch(() => toast.error('Failed to load audit logs'))
      .finally(() => setLoading(false));
  }, [page]);

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="space-y-5 animate-fade-up">
      <div>
        <h1 className="page-title">Audit Logs</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{total} total entries</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><Spinner size="xl"/></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {logs.map(log => (
              <div key={log.id} className="flex items-start gap-3 px-5 py-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                <div className="w-7 h-7 rounded-lg bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Shield className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400"/>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{log.action}</p>
                  <p className="text-xs text-slate-400">{log.user_name || 'System'} · {log.user_email}</p>
                  {log.entity && <p className="text-xs text-slate-400">{log.entity} #{log.entity_id}</p>}
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-slate-400">{new Date(log.created_at).toLocaleDateString('en-GB')}</p>
                  <p className="text-xs text-slate-300 dark:text-slate-600">{new Date(log.created_at).toLocaleTimeString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-400">Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage(p => p-1)} className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-40 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
              <ChevronLeft className="w-4 h-4"/>
            </button>
            <button disabled={page >= totalPages} onClick={() => setPage(p => p+1)} className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-40 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
              <ChevronRight className="w-4 h-4"/>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
