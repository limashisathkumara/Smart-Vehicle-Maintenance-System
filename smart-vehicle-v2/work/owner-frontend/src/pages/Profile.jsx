import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { GoogleLogin } from '@react-oauth/google';
import {
  User, Mail, Phone, ShieldCheck, Camera, CheckCircle,
  AlertTriangle, Globe, Key, Link2, Unlink,
} from 'lucide-react';
import { authAPI } from '../services/api';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import { Spinner } from '../components/common/Spinner';
import toast from 'react-hot-toast';

/* ── Google logo ── */
function GoogleIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );
}

/* ── Avatar component ── */
function ProfileAvatar({ user, size = 96 }) {
  const [imgError, setImgError] = useState(false);
  const firstName = user?.name?.split(' ')[0] || 'U';

  if (user?.avatar_url && !imgError) {
    return (
      <img src={user.avatar_url} alt={user.name} referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="rounded-2xl object-cover ring-4 ring-white dark:ring-slate-800 shadow-xl"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div className="rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white font-bold shadow-xl ring-4 ring-white dark:ring-slate-800"
      style={{ width: size, height: size, fontSize: size * 0.35 }}>
      {firstName.charAt(0).toUpperCase()}
    </div>
  );
}

export default function Profile() {
  const { t }    = useTranslation();
  const { user, login } = useAuth();
  const [searchParams]  = useSearchParams();
  const activeTab = searchParams.get('tab') || 'profile';

  const [tab,          setTab]          = useState(activeTab);
  const [saving,       setSaving]       = useState(false);
  const [linkingGoogle,setLinkingGoogle]= useState(false);
  const [profile,      setProfile]      = useState(user || {});

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  // Load fresh profile from server
  useEffect(() => {
    authAPI.getMe().then(r => {
      setProfile(r.data.user);
      reset({
        name:  r.data.user.name,
        phone: r.data.user.phone || '',
      });
    }).catch(() => {});
  }, []);

  // ── Save profile (name + phone) ──────────────────────────
  const onSaveProfile = async (data) => {
    setSaving(true);
    try {
      const res = await api.put('/auth/profile', data);
      const updated = res.data.user;
      setProfile(updated);
      // Refresh auth context with new name
      const token = localStorage.getItem('va_token');
      login(token, { ...user, ...updated });
      toast.success(t('profile.saved'));
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.error'));
    } finally { setSaving(false); }
  };

  // ── Link Google account ───────────────────────────────────
  const handleLinkGoogle = async (credentialResponse) => {
    setLinkingGoogle(true);
    try {
      const res = await api.post('/auth/google/link', { credential: credentialResponse.credential });
      setProfile(prev => ({ ...prev, google_id: res.data.google_id, avatar_url: res.data.avatar_url, auth_provider: 'google' }));
      const token = localStorage.getItem('va_token');
      login(token, { ...user, google_id: res.data.google_id, avatar_url: res.data.avatar_url, auth_provider: 'google' });
      toast.success(t('profile.googleLinked'));
    } catch (err) {
      toast.error(err.response?.data?.error || t('common.error'));
    } finally { setLinkingGoogle(false); }
  };

  const isGoogleLinked = !!profile.google_id;
  const isGoogleOnly   = profile.auth_provider === 'google' && !profile.password;

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-up pb-8">

      {/* Hero card */}
      <div className="card overflow-hidden">
        <div className="h-24 bg-gradient-to-br from-brand-600 via-brand-700 to-[#075985] relative">
          <div className="absolute inset-0 opacity-[0.06]"
            style={{ backgroundImage:'linear-gradient(rgba(255,255,255,0.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.5) 1px,transparent 1px)', backgroundSize:'20px 20px' }}/>
        </div>
        <div className="px-6 pb-6">
          <div className="flex items-end gap-4 -mt-10 mb-4">
            <ProfileAvatar user={profile} size={80}/>
            <div className="pb-1 flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">{profile.name}</h1>
                {isGoogleLinked && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-2 py-0.5 rounded-full border border-red-200/60 dark:border-red-800/40">
                    <GoogleIcon size={10}/> Google
                  </span>
                )}
                {profile.is_verified && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-200/60 dark:border-emerald-800/40">
                    <ShieldCheck className="w-3 h-3"/> {t('profile.verified')}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-400 mt-0.5">{profile.email}</p>
            </div>
          </div>

          {/* Tab bar */}
          <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {[
              { id:'profile',  label: t('profile.tabProfile')  },
              { id:'security', label: t('profile.tabSecurity') },
              { id:'settings', label: t('profile.tabSettings') },
            ].map(({ id, label }) => (
              <button key={id} onClick={() => setTab(id)}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all
                  ${tab === id
                    ? 'bg-white dark:bg-slate-900 text-brand-700 dark:text-brand-300 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── PROFILE TAB ── */}
      {tab === 'profile' && (
        <div className="card p-6 space-y-5">
          <h2 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <User className="w-4 h-4 text-brand-500"/> {t('profile.personalInfo')}
          </h2>
          <form onSubmit={handleSubmit(onSaveProfile)} className="space-y-4">
            <div>
              <label className="label">{t('auth.name')}</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"/>
                <input {...register('name',{required:t('validation.required')})}
                  className={`input input-icon-left ${errors.name?'border-red-400':''}`}
                  placeholder={t('auth.namePlaceholder')}/>
              </div>
              {errors.name && <p className="text-red-500 text-xs mt-1">⚠ {errors.name.message}</p>}
            </div>

            <div>
              <label className="label">{t('auth.email')}</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"/>
                <input readOnly value={profile.email || ''} className="input input-icon-left bg-slate-50 dark:bg-slate-800/50 cursor-not-allowed text-slate-500"/>
              </div>
              <p className="text-xs text-slate-400 mt-1">{t('profile.emailReadOnly')}</p>
            </div>

            <div>
              <label className="label">{t('auth.phone')}</label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"/>
                <input {...register('phone')} type="tel" placeholder="+94 77 123 4567"
                  className="input input-icon-left"/>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700">
              <Globe className="w-4 h-4 text-slate-400 shrink-0"/>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{t('profile.language')}</p>
                <p className="text-xs text-slate-400">{t('profile.languageSub')}</p>
              </div>
              <LanguageSwitcher/>
            </div>

            <button type="submit" disabled={saving} className="btn-primary !w-auto px-6">
              {saving ? <><Spinner size="sm"/> {t('common.saving')}</> : t('profile.btnSave')}
            </button>
          </form>
        </div>
      )}

      {/* ── SECURITY TAB ── */}
      {tab === 'security' && (
        <div className="space-y-4">
          {/* Google account linking */}
          <div className="card p-6">
            <h2 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-4">
              <Link2 className="w-4 h-4 text-slate-500"/> {t('profile.connectedAccounts')}
            </h2>
            <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                <GoogleIcon size={20}/>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Google</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isGoogleLinked ? t('profile.googleConnected') : t('profile.googleNotConnected')}
                </p>
              </div>
              {isGoogleLinked ? (
                <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                  <CheckCircle className="w-4 h-4"/> {t('profile.connected')}
                </div>
              ) : (
                <div className="w-36">
                  {linkingGoogle ? (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Spinner size="sm"/> {t('common.loading')}
                    </div>
                  ) : (
                    <GoogleLogin
                      onSuccess={handleLinkGoogle}
                      onError={() => toast.error(t('auth.googleError'))}
                      text="continue_with"
                      shape="rectangular"
                      theme="outline"
                      size="medium"
                      width="144"
                    />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Auth provider info */}
          <div className="card p-6">
            <h2 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-4">
              <ShieldCheck className="w-4 h-4 text-emerald-500"/> {t('profile.accountSecurity')}
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-sm text-slate-600 dark:text-slate-400">{t('profile.signInMethod')}</span>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 capitalize">
                  {isGoogleLinked ? (
                    <span className="flex items-center gap-1.5"><GoogleIcon size={14}/> Google</span>
                  ) : 'Email & Password'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-sm text-slate-600 dark:text-slate-400">{t('profile.emailVerified')}</span>
                <span className={`text-sm font-semibold ${profile.is_verified ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                  {profile.is_verified ? `✅ ${t('profile.yes')}` : `⚠️ ${t('profile.no')}`}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-slate-600 dark:text-slate-400">{t('profile.memberSince')}</span>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {profile.created_at
                    ? new Date(profile.created_at).toLocaleDateString('en-GB', { day:'2-digit', month:'long', year:'numeric' })
                    : '—'}
                </span>
              </div>
            </div>

            {/* Google-only user can't change password */}
            {isGoogleOnly && (
              <div className="mt-4 flex items-start gap-2.5 p-3.5 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200/60 dark:border-blue-800/50 text-sm text-blue-700 dark:text-blue-400">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5"/>
                <span>{t('profile.googleOnlyNote')}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── SETTINGS TAB ── */}
      {tab === 'settings' && (
        <div className="card p-6 space-y-5">
          <h2 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Globe className="w-4 h-4 text-brand-500"/> {t('profile.preferences')}
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700">
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{t('profile.displayLanguage')}</p>
                <p className="text-xs text-slate-400 mt-0.5">{t('profile.displayLanguageSub')}</p>
              </div>
              <LanguageSwitcher/>
            </div>
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700">
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{t('profile.accountRole')}</p>
                <p className="text-xs text-slate-400 mt-0.5">{t('profile.accountRoleSub')}</p>
              </div>
              <span className="badge badge-blue capitalize">{profile.role || 'owner'}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
