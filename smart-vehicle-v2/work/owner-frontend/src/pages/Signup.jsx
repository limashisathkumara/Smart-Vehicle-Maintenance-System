import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { GoogleLogin } from '@react-oauth/google';
import { User, Mail, Lock, Phone, Eye, EyeOff, ArrowRight, ShieldCheck, AlertTriangle } from 'lucide-react';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import { Spinner } from '../components/common/Spinner';
import toast from 'react-hot-toast';

const STRENGTH_COLORS = ['bg-red-400', 'bg-orange-400', 'bg-amber-400', 'bg-emerald-500'];
const STRENGTH_LABELS = ['Weak', 'Fair', 'Good', 'Strong'];

function passwordStrength(pw) {
  let s = 0;
  if (pw.length >= 6) s++;
  if (pw.length >= 10) s++;
  if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(s, 3);
}

export default function Signup() {
  const { t }    = useTranslation();
  const navigate = useNavigate();
  const { login } = useAuth();

  const [loading,       setLoading]       = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPass,      setShowPass]      = useState(false);
  const [pwVal,         setPwVal]         = useState('');
  const [error,         setError]         = useState('');

  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setError(''); setLoading(true);
    try {
      await authAPI.signup(data);
      toast.success(t('auth.signupSuccess'));
      navigate('/verify-otp', { state: { email: data.email, name: data.name } });
    } catch (err) {
      const d = err.response?.data;
      if (d?.useGoogle) {
        setError(t('auth.useGoogleError'));
      } else {
        setError(d?.error || t('common.error'));
        if (d?.needsVerification) navigate('/verify-otp', { state: { email: data.email } });
      }
    } finally { setLoading(false); }
  };

  // ── Google sign-up success ────────────────────────────────
  const handleGoogleSuccess = async (credentialResponse) => {
    setGoogleLoading(true); setError('');
    try {
      const res = await authAPI.googleAuth({ credential: credentialResponse.credential });
      login(res.data.token, res.data.user);
      toast.success(t('auth.googleSignupSuccess'));
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error || t('common.error');
      setError(msg);
      toast.error(msg);
    } finally { setGoogleLoading(false); }
  };

  const handleGoogleError = () => {
    setError(t('auth.googleError'));
  };

  const strength = passwordStrength(pwVal);

  return (
    <div className="min-h-screen flex bg-white dark:bg-[#0d1117]">
      <div className="hidden lg:block lg:w-2 bg-gradient-to-b from-brand-500 via-brand-600 to-brand-800" />

      <div className="flex-1 flex flex-col">
        <header className="flex items-center justify-between px-6 sm:px-10 py-5 border-b border-slate-100 dark:border-slate-800/60">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z"/>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10l2 2h8.5M13 6h4l3 5v5h-7V6z"/>
              </svg>
            </div>
            <span className="font-bold text-slate-900 dark:text-white tracking-tight">{t('app.name')}</span>
          </Link>
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <Link to="/login" className="hidden sm:flex items-center text-sm text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 font-medium transition-colors">
              {t('auth.haveAccount')} <span className="ml-1 text-brand-600 dark:text-brand-400 font-semibold">{t('nav.login')}</span>
            </Link>
          </div>
        </header>

        <div className="flex-1 flex items-center justify-center px-5 sm:px-10 py-8">
          <div className="w-full max-w-[420px] animate-fade-up">

            <div className="mb-7">
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">{t('auth.signupTitle')}</h2>
              <p className="text-slate-500 dark:text-slate-400 mt-2">{t('auth.signupSubtitle')}</p>
            </div>

            {error && (
              <div className="error-box mb-5">
                <AlertTriangle className="w-4 h-4 shrink-0" /><span>{error}</span>
              </div>
            )}

            {/* ── Google Sign-Up ── */}
            <div className="mb-5">
              {googleLoading ? (
                <div className="w-full h-11 flex items-center justify-center gap-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <Spinner size="sm" className="text-slate-500" />
                  <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">{t('common.loading')}</span>
                </div>
              ) : (
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={handleGoogleError}
                  text="signup_with"
                  shape="rectangular"
                  theme="outline"
                  size="large"
                  width="100%"
                  logo_alignment="left"
                />
              )}
            </div>

            {/* Divider */}
            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{t('auth.orContinueWith')}</span>
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div>
                <label className="label">{t('auth.name')}</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input {...register('name', { required: t('validation.required'), minLength: { value:2, message:'Min 2 characters' } })}
                    type="text" placeholder={t('auth.namePlaceholder')} autoComplete="name"
                    className={`input input-icon-left ${errors.name ? 'border-red-400' : ''}`} />
                </div>
                {errors.name && <p className="text-red-500 text-xs mt-1.5">⚠ {errors.name.message}</p>}
              </div>

              <div>
                <label className="label">{t('auth.email')}</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input {...register('email', { required: t('validation.required'), pattern: { value:/^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t('validation.invalidEmail') } })}
                    type="email" placeholder={t('auth.emailPlaceholder')} autoComplete="email"
                    className={`input input-icon-left ${errors.email ? 'border-red-400' : ''}`} />
                </div>
                {errors.email && <p className="text-red-500 text-xs mt-1.5">⚠ {errors.email.message}</p>}
              </div>

              <div>
                <label className="label">{t('auth.phone')}</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input {...register('phone')} type="tel" placeholder={t('auth.phonePlaceholder')} autoComplete="tel"
                    className="input input-icon-left" />
                </div>
              </div>

              <div>
                <label className="label">{t('auth.password')}</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input {...register('password', { required: t('validation.required'), minLength: { value:6, message: t('validation.passwordMin') }, onChange: (e) => setPwVal(e.target.value) })}
                    type={showPass ? 'text' : 'password'} placeholder={t('auth.passwordPlaceholder')} autoComplete="new-password"
                    className={`input input-icon-left pr-11 ${errors.password ? 'border-red-400' : ''}`} />
                  <button type="button" onClick={() => setShowPass(p => !p)} tabIndex={-1}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && <p className="text-red-500 text-xs mt-1.5">⚠ {errors.password.message}</p>}
                {pwVal.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <div className="flex gap-1">
                      {[0,1,2,3].map(i => (
                        <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${i <= strength ? STRENGTH_COLORS[strength] : 'bg-slate-200 dark:bg-slate-700'}`} />
                      ))}
                    </div>
                    <p className={`text-xs font-semibold ${STRENGTH_COLORS[strength].replace('bg-','text-')}`}>
                      {STRENGTH_LABELS[strength]}
                    </p>
                  </div>
                )}
              </div>

              <div className="info-box !py-3">
                <ShieldCheck className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
                <p className="text-xs leading-relaxed">{t('auth.otpNote', { defaultValue:"We'll send a 6-digit OTP to verify your account." })}</p>
              </div>

              <button type="submit" disabled={loading} className="btn-primary !py-3.5 text-base mt-1">
                {loading ? <><Spinner size="sm" /> {t('common.loading')}</> : <>{t('auth.signupBtn')} <ArrowRight className="w-5 h-5" /></>}
              </button>
            </form>

            <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-6">
              {t('auth.haveAccount')}{' '}
              <Link to="/login" className="font-semibold text-brand-600 dark:text-brand-400 hover:underline">{t('nav.login')}</Link>
            </p>
            <div className="flex items-center justify-center gap-2 mt-6 text-xs text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t('auth.securityNote')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
