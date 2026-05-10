import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { GoogleLogin } from '@react-oauth/google';
import {
  Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck,
  CheckCircle2, AlertTriangle, Car, Wrench, Bell, BarChart3,
} from 'lucide-react';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import { Spinner } from '../components/common/Spinner';
import toast from 'react-hot-toast';

const FEATURES = [
  { icon: Car,       key: 'featureVehicles'  },
  { icon: Wrench,    key: 'featureServices'  },
  { icon: Bell,      key: 'featureReminders' },
  { icon: BarChart3, key: 'featureAnalytics' },
];

// ── Google SVG icon ──────────────────────────────────────────
function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );
}

export default function Login() {
  const { t }      = useTranslation();
  const navigate   = useNavigate();
  const location   = useLocation();
  const { login, isAuthenticated } = useAuth();

  const [loading,       setLoading]       = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPass,      setShowPass]      = useState(false);
  const [error,         setError]         = useState('');
  const [needsVerif,    setNeedsVerif]    = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState('');

  const justVerified = location.state?.justVerified;
  const fromEmail    = location.state?.email || '';

  useEffect(() => {
    if (isAuthenticated) navigate('/dashboard', { replace: true });
  }, [isAuthenticated, navigate]);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm({
    defaultValues: { email: fromEmail },
  });
  useEffect(() => { if (fromEmail) setValue('email', fromEmail); }, [fromEmail, setValue]);

  // ── Standard email/password login ──────────────────────────
  const onSubmit = async (data) => {
    setError(''); setNeedsVerif(false); setLoading(true);
    try {
      const res = await authAPI.login(data);
      login(res.data.token, res.data.user);
      toast.success(t('auth.loginSuccess'));
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const d = err.response?.data;
      if (d?.needsVerification) {
        setNeedsVerif(true);
        setVerifiedEmail(d.email || data.email);
      } else if (d?.useGoogle) {
        setError(t('auth.useGoogleError'));
      } else {
        setError(d?.error || t('common.error'));
      }
    } finally { setLoading(false); }
  };

  // ── Google sign-in success ──────────────────────────────────
  const handleGoogleSuccess = async (credentialResponse) => {
    setGoogleLoading(true); setError('');
    try {
      const res = await authAPI.googleAuth({ credential: credentialResponse.credential });
      login(res.data.token, res.data.user);
      toast.success(t('auth.googleLoginSuccess'));
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error || t('common.error');
      setError(msg);
      toast.error(msg);
    } finally { setGoogleLoading(false); }
  };

  const handleGoogleError = () => {
    setError(t('auth.googleError'));
    toast.error(t('auth.googleError'));
  };

  return (
    <div className="min-h-screen flex">
      {/* ── LEFT hero panel ───────────────────────────────── */}
      <div className="hidden lg:flex lg:w-[52%] xl:w-[55%] relative overflow-hidden bg-gradient-to-br from-[#0284c7] via-[#0369a1] to-[#075985] flex-col justify-between p-12 xl:p-16">
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-white/5" />
        <div className="absolute top-1/2 -left-20 w-64 h-64 rounded-full bg-white/5" />
        <div className="absolute -bottom-24 right-1/4 w-80 h-80 rounded-full bg-white/5" />
        <div className="absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage:'linear-gradient(rgba(255,255,255,0.6) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.6) 1px,transparent 1px)', backgroundSize:'40px 40px' }} />

        {/* logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shadow-lg">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z"/>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10l2 2h8.5M13 6h4l3 5v5h-7V6z"/>
            </svg>
          </div>
          <span className="text-white font-bold text-xl tracking-tight">{t('app.name')}</span>
        </div>

        {/* hero content */}
        <div className="relative z-10 space-y-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm border border-white/20 rounded-full px-4 py-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-white/90 text-xs font-semibold tracking-wide uppercase">{t('auth.heroTag')}</span>
            </div>
            <h1 className="text-4xl xl:text-5xl font-bold text-white leading-[1.15] tracking-tight">
              {t('auth.heroTitle')}
            </h1>
            <p className="text-white/70 text-lg leading-relaxed max-w-sm">{t('auth.heroSubtitle')}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {FEATURES.map(({ icon: Icon, key }) => (
              <div key={key} className="flex items-center gap-2.5 bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/15">
                <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-white" />
                </div>
                <span className="text-white/90 text-xs font-medium leading-tight">{t('auth.' + key)}</span>
              </div>
            ))}
          </div>
          <div className="flex gap-8 pt-2">
            {['statUsers','statServices','statUptime'].map((k, i) => (
              <div key={k} className="text-center">
                <p className="text-2xl font-bold text-white">{['50k+','200k+','99.9%'][i]}</p>
                <p className="text-white/60 text-xs mt-0.5">{t('auth.' + k)}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="relative z-10 flex items-center gap-2 text-white/50 text-xs">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{t('auth.securityNote')}</span>
        </div>
      </div>

      {/* ── RIGHT form panel ──────────────────────────────── */}
      <div className="flex-1 flex flex-col bg-white dark:bg-[#0d1117]">
        {/* top bar */}
        <header className="flex items-center justify-between px-6 sm:px-10 py-5 border-b border-slate-100 dark:border-slate-800/60">
          <Link to="/" className="flex items-center gap-2.5 lg:invisible">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z"/>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10l2 2h8.5M13 6h4l3 5v5h-7V6z"/>
              </svg>
            </div>
            <span className="font-bold text-slate-900 dark:text-white">{t('app.name')}</span>
          </Link>
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <Link to="/signup" className="hidden sm:flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 font-medium transition-colors">
              {t('auth.noAccount')} <span className="ml-1 text-brand-600 dark:text-brand-400 font-semibold">{t('nav.signup')}</span>
            </Link>
          </div>
        </header>

        {/* form */}
        <div className="flex-1 flex items-center justify-center px-5 sm:px-10 py-8">
          <div className="w-full max-w-[420px] animate-fade-up">

            <div className="mb-8">
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                {t('auth.loginTitle')} 👋
              </h2>
              <p className="text-slate-500 dark:text-slate-400 mt-2">{t('auth.loginSubtitle')}</p>
            </div>

            {/* Alerts */}
            {justVerified && (
              <div className="success-box mb-5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{t('auth.otpSuccess')}</span>
              </div>
            )}
            {needsVerif && (
              <div className="flex flex-col gap-2 mb-5 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-amber-700 dark:text-amber-400">{t('auth.needsVerification')}</p>
                </div>
                <button onClick={() => navigate('/verify-otp', { state: { email: verifiedEmail } })}
                  className="text-sm font-semibold text-brand-600 dark:text-brand-400 hover:underline text-left">
                  → {t('auth.goToVerify')}
                </button>
              </div>
            )}
            {error && (
              <div className="error-box mb-5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* ── Google Sign-In Button ── */}
            <div className="mb-5">
              <div className="relative" style={{ minHeight: 44 }}>
                {googleLoading ? (
                  <div className="w-full h-11 flex items-center justify-center gap-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                    <Spinner size="sm" className="text-slate-500" />
                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">{t('common.loading')}</span>
                  </div>
                ) : (
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={handleGoogleError}
                    text="signin_with"
                    shape="rectangular"
                    theme="outline"
                    size="large"
                    width="100%"
                    logo_alignment="left"
                  />
                )}
              </div>
            </div>

            {/* Divider */}
            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{t('auth.orContinueWith')}</span>
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
            </div>

            {/* Demo hint */}
            <div className="mb-5 p-3.5 rounded-xl bg-sky-50 dark:bg-brand-900/20 border border-sky-200 dark:border-brand-800/50">
              <p className="text-xs font-semibold text-sky-700 dark:text-brand-300 mb-2">💡 {t('auth.demoHint')}</p>
              <button type="button"
                onClick={() => { setValue('email','kasun@example.com'); setValue('password','password123'); }}
                className="text-xs font-mono bg-white dark:bg-slate-800 border border-sky-200 dark:border-brand-800 text-sky-700 dark:text-brand-300 px-3 py-1.5 rounded-lg hover:bg-sky-50 dark:hover:bg-brand-900/30 transition-colors w-full text-center">
                kasun@example.com / password123
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
              <div>
                <label className="label">{t('auth.email')}</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    {...register('email', {
                      required: t('validation.required'),
                      pattern: { value:/^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t('validation.invalidEmail') },
                    })}
                    type="email" placeholder={t('auth.emailPlaceholder')} autoComplete="email"
                    className={`input input-icon-left ${errors.email ? 'border-red-400' : ''}`}
                  />
                </div>
                {errors.email && <p className="text-red-500 text-xs mt-1.5">⚠ {errors.email.message}</p>}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="label !mb-0">{t('auth.password')}</label>
                  <button type="button" className="text-xs text-brand-600 dark:text-brand-400 hover:underline">
                    {t('auth.forgotPassword')}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    {...register('password', { required: t('validation.required') })}
                    type={showPass ? 'text' : 'password'}
                    placeholder={t('auth.passwordPlaceholder')} autoComplete="current-password"
                    className={`input input-icon-left pr-11 ${errors.password ? 'border-red-400' : ''}`}
                  />
                  <button type="button" onClick={() => setShowPass(p => !p)} tabIndex={-1}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && <p className="text-red-500 text-xs mt-1.5">⚠ {errors.password.message}</p>}
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input type="checkbox" className="w-4 h-4 rounded accent-brand-600" />
                <span className="text-sm text-slate-600 dark:text-slate-400">{t('auth.rememberMe')}</span>
              </label>

              <button type="submit" disabled={loading}
                className="btn-primary !py-3.5 text-base">
                {loading
                  ? <><Spinner size="sm" /> {t('common.loading')}</>
                  : <>{t('auth.loginBtn')} <ArrowRight className="w-5 h-5" /></>}
              </button>
            </form>

            <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-6 sm:hidden">
              {t('auth.noAccount')}{' '}
              <Link to="/signup" className="font-semibold text-brand-600 dark:text-brand-400 hover:underline">{t('nav.signup')}</Link>
            </p>

            <div className="flex items-center justify-center gap-2 mt-8 text-xs text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t('auth.securityNote')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
