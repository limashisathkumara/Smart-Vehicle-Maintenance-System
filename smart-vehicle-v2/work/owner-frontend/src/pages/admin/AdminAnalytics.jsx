import React, { useState, useEffect } from 'react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { Activity, Users, Wrench, DollarSign } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

const COLORS = ['#0284c7','#0ea5e9','#38bdf8','#7dd3fc','#bae6fd','#0369a1','#075985','#0c4a6e'];

export default function AdminAnalytics() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getAnalytics()
      .then(r => setData(r.data))
      .catch(() => toast.error('Failed to load analytics'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center py-20"><Spinner size="xl"/></div>;

  const userGrowth  = (data?.userGrowth  || []).map(r => ({ month: r.month, Users: parseInt(r.count) }));
  const revenue     = (data?.revenueByMonth || []).map(r => ({ month: r.month, Revenue: parseFloat(r.revenue || 0), Services: parseInt(r.services || 0) }));
  const serviceTypes= (data?.servicesByType || []).map((r, i) => ({ name: r.service_type.length > 14 ? r.service_type.slice(0,13)+'…' : r.service_type, value: parseInt(r.count), cost: parseFloat(r.total_cost || 0) }));

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="page-title">System Analytics</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">Platform-wide trends and insights</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="card p-5">
          <h2 className="font-bold text-slate-900 dark:text-slate-100 mb-4">User Growth (Last 12 Months)</h2>
          {userGrowth.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={userGrowth} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="ugGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#0284c7" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)"/>
                <XAxis dataKey="month" tick={{ fontSize: 11 }}/>
                <YAxis tick={{ fontSize: 11 }}/>
                <Tooltip/>
                <Area type="monotone" dataKey="Users" stroke="#0284c7" fill="url(#ugGrad)" strokeWidth={2}/>
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card p-5">
          <h2 className="font-bold text-slate-900 dark:text-slate-100 mb-4">Revenue Trend (Last 12 Months)</h2>
          {revenue.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={revenue} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)"/>
                <XAxis dataKey="month" tick={{ fontSize: 10 }}/>
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`}/>
                <Tooltip formatter={v => `LKR ${parseFloat(v).toLocaleString()}`}/>
                <Bar dataKey="Revenue" fill="#0284c7" radius={[4,4,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card p-5">
          <h2 className="font-bold text-slate-900 dark:text-slate-100 mb-4">Services by Type</h2>
          {serviceTypes.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={serviceTypes} cx="50%" cy="50%" outerRadius={80} innerRadius={40} dataKey="value" nameKey="name" paddingAngle={2}>
                  {serviceTypes.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                </Pie>
                <Tooltip formatter={v => `${v} services`}/>
                <Legend iconType="circle" iconSize={8} formatter={v => <span style={{ fontSize: 11 }}>{v}</span>}/>
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card p-5">
          <h2 className="font-bold text-slate-900 dark:text-slate-100 mb-4">Top Service Types by Revenue</h2>
          {serviceTypes.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={serviceTypes.sort((a,b) => b.cost - a.cost).slice(0,8)} layout="vertical" margin={{ top: 5, right: 10, left: 60, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)"/>
                <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`}/>
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }}/>
                <Tooltip formatter={v => `LKR ${parseFloat(v).toLocaleString()}`}/>
                <Bar dataKey="cost" fill="#0369a1" radius={[0,4,4,0]}/>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
