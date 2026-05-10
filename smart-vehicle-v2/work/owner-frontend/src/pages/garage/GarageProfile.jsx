import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Store, MapPin, Phone, Mail, FileText, CheckCircle, Clock } from 'lucide-react';
import { garageAPI } from '../../services/api';
import { Spinner } from '../../components/common/Spinner';
import toast from 'react-hot-toast';

export default function GarageProfile() {
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [garage,  setGarage]  = useState(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  useEffect(() => {
    garageAPI.getProfile()
      .then(r => {
        setGarage(r.data.garage);
        if (r.data.garage) reset(r.data.garage);
      })
      .catch(() => toast.error('Failed to load profile'))
      .finally(() => setLoading(false));
  }, []);

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      await garageAPI.upsertProfile(data);
      toast.success('Profile saved!');
      const r = await garageAPI.getProfile();
      setGarage(r.data.garage);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save.');
    } finally { setSaving(false); }
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner size="xl"/></div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-up">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center shadow-lg">
          <Store className="w-6 h-6 text-white"/>
        </div>
        <div>
          <h1 className="page-title">Garage Profile</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Manage your service center details</p>
        </div>
      </div>

      {garage && (
        <div className={`flex items-center gap-2.5 p-3.5 rounded-xl border text-sm ${garage.is_approved ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300' : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'}`}>
          {garage.is_approved ? <CheckCircle className="w-4 h-4 shrink-0"/> : <Clock className="w-4 h-4 shrink-0"/>}
          {garage.is_approved ? 'Your garage is approved and visible to customers.' : 'Your garage is pending admin approval.'}
        </div>
      )}

      <div className="card p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Garage Name *</label>
            <input {...register('name', { required: 'Garage name is required' })} placeholder="Lanka Motors Service Center" className={`input ${errors.name ? 'border-red-400' : ''}`}/>
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label className="label">Address</label>
            <input {...register('address')} placeholder="45 Galle Road, Colombo 03" className="input"/>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Phone</label>
              <input {...register('phone')} type="tel" placeholder="+94 11 234 5678" className="input"/>
            </div>
            <div>
              <label className="label">Email</label>
              <input {...register('email')} type="email" placeholder="info@garage.lk" className="input"/>
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea {...register('description')} rows={3} className="input resize-none" placeholder="Describe your services, specializations, working hours…"/>
          </div>
          <button type="submit" disabled={saving} className="btn-primary !w-auto px-6">
            {saving ? <><Spinner size="sm"/> Saving…</> : 'Save Profile'}
          </button>
        </form>
      </div>
    </div>
  );
}
