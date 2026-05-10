import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Mail, ShieldCheck, RefreshCw, Clock, AlertTriangle,
  CheckCircle2, ArrowLeft, Inbox,
} from 'lucide-react';
import { authAPI } from '../services/api';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import { Spinner } from '../components/common/Spinner';
import toast from 'react-hot-toast';

const OTP_LENGTH     = 6;
const OTP_EXPIRY_SEC = 300;  // 5 minutes (matches backend)
const RESEND_CD_SEC  = 30;
const MAX_ATTEMPTS   = 3;

export default function VerifyOTP() {
  const { t }    = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const email    = location.state?.email || '';
  const name     = location.state?.name  || '';

  const [cells, setCells]       = useState(Array(OTP_LENGTH).fill(''));
  const [timeLeft, setTimeLeft] = useState(OTP_EXPIRY_SEC);
  const [resendCD, setResendCD] = useState(RESEND_CD_SEC);
  const [attempts, setAttempts] = useState(0);
  const [expired, setExpired]   = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError]       = useState('');
  const [fraudWarn, setFraudWarn] = useState('');

  const inputRefs = useRef([]);
  const timerRef  = useRef(null);
  const resendRef = useRef(null);

  // Redirect if no email passed
  useEffect(() => {
    if (!email) navigate('/signup', { replace: true });
  }, [email, navigate]);

  // Main countdown
  const startTimer = useCallback(() => {
    setTimeLeft(OTP_EXPIRY_SEC);
    setExpired(false);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { clearInterval(timerRef.current); setExpired(true); return 0; }
        return prev - 1;
      });
    }, 1000);
  }, []);

  // Resend cooldown
  const startResendCD = useCallback(() => {
    setResendCD(RESEND_CD_SEC);
    clearInterval(resendRef.current);
    resendRef.current = setInterval(() => {
      setResendCD(prev => {
        if (prev <= 1) { clearInterval(resendRef.current); return 0; }
        return prev - 1;
      });
    }, 1000);
  }, []);

  useEffect(() => {
    startTimer();
    startResendCD();
    setTimeout(() => inputRefs.current[0]?.focus(), 100);
    return () => { clearInterval(timerRef.current); clearInterval(resendRef.current); };
  }, [startTimer, startResendCD]);

  // ── Cell handlers ──────────────────────────────────────────
  const handleChange = (i, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...cells];
    next[i] = val.slice(-1);
    setCells(next);
    if (val && i < OTP_LENGTH - 1) inputRefs.current[i + 1]?.focus();
    if (!val && i > 0)             inputRefs.current[i - 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !cells[i] && i > 0) inputRefs.current[i - 1]?.focus();
    if (e.key === 'ArrowLeft'  && i > 0)             inputRefs.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < OTP_LENGTH - 1) inputRefs.current[i + 1]?.focus();
    if (e.key === 'Enter') handleVerify();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (pasted.length) {
      const next = Array(OTP_LENGTH).fill('');
      [...pasted].forEach((ch, i) => { if (i < OTP_LENGTH) next[i] = ch; });
      setCells(next);
      const lastIdx = Math.min(pasted.length, OTP_LENGTH - 1);
      inputRefs.current[lastIdx]?.focus();
    }
  };

  // ── Verify ─────────────────────────────────────────────────
  const handleVerify = async () => {
    const otp = cells.join('');
    if (otp.length < OTP_LENGTH) { toast.error('Enter all 6 digits'); return; }
    if (expired) { toast.error(t('auth.otpExpired')); return; }
    if (attempts >= MAX_ATTEMPTS) return;

    setError('');
    setVerifying(true);
    const newAtt = attempts + 1;
    setAttempts(newAtt);

    try {
      await authAPI.verifyOTP({ email, otp });
      clearInterval(timerRef.current);
      setVerified(true);
      toast.success(t('auth.otpSuccess'));
      setTimeout(() => navigate('/login', { state: { justVerified: true } }), 1800);
    } catch (err) {
      const msg = err.response?.data?.error || t('common.error');
      setError(msg);
      setCells(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
      if (newAtt >= 2) setFraudWarn(`⚠️ ${newAtt} failed attempt${newAtt > 1 ? 's' : ''}. Max 3 before lockout.`);
    } finally {
      setVerifying(false);
    }
  };

  // ── Resend ─────────────────────────────────────────────────
  const handleResend = async () => {
    if (resendCD > 0) return;
    setResending(true);
    setError('');
    setFraudWarn('');
    try {
      await authAPI.resendOTP({ email, purpose: 'signup' });
      setCells(Array(OTP_LENGTH).fill(''));
      setAttempts(0);
      startTimer();
      startResendCD();
      inputRefs.current[0]?.focus();
      toast.success('New OTP sent to ' + email);
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to resend. Try again.';
      toast.error(msg);
    } finally {
      setResending(false);
    }
  };

  // ── Timer display ──────────────────────────────────────────
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const pct = (timeLeft / OTP_EXPIRY_SEC) * 100;
  const timerCls = timeLeft > 120 ? 'text-emerald-500' : timeLeft > 60 ? 'text-amber-500' : 'text-red-500';
  const barCls   = timeLeft > 120 ? 'bg-emerald-500'  : timeLeft > 60 ? 'bg-amber-500'  : 'bg-red-500';
  const isFull   = cells.every(c => c !== '');
  const isBlocked = attempts >= MAX_ATTEMPTS;
  const maskedEmail = email.replace(/(.{2})(.*)(@.*)/, '$1***$3');

  // ── Success screen ─────────────────────────────────────────
  if (verified) {
    return (
      <div className="min-h-screen auth-bg auth-grid flex items-center justify-center px-4">
        <div className="text-center animate-fade-up space-y-5">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center mx-auto shadow-2xl shadow-emerald-500/30 animate-bounce-in">
            <CheckCircle2 className="w-10 h-10 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Email Verified!</h2>
            <p className="text-slate-500 dark:text-slate-400 mt-1.5">Redirecting you to sign in…</p>
          </div>
          <div className="flex items-center justify-center gap-2 text-emerald-500">
            <Spinner size="sm" className="text-emerald-500" />
            <span className="text-sm">Please wait</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen auth-bg auth-grid flex flex-col">
      {/* Top nav */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto w-full">
        <Link to="/signup" className="flex items-center gap-2 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors text-sm font-medium">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
        <LanguageSwitcher />
      </nav>

      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md animate-fade-up">
          <div className="auth-card p-8 space-y-6">

            {/* Header */}
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center mx-auto mb-4 shadow-xl shadow-brand-500/25">
                <Mail className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('auth.verifyTitle')}</h1>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-1.5">
                {t('auth.verifySubtitle')}
              </p>
              <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-50 dark:bg-brand-900/30 border border-brand-200/60 dark:border-brand-800/50">
                <Mail className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                <span className="text-sm font-semibold text-brand-700 dark:text-brand-300">{maskedEmail}</span>
              </div>
            </div>

            {/* Inbox tip */}
            <div className="info-box !py-2.5 text-xs">
              <Inbox className="w-4 h-4 shrink-0" />
              <span>{t('auth.otpHint')}</span>
            </div>

            {/* Timer */}
            <div className="text-center space-y-2">
              <div className={`flex items-center justify-center gap-2 text-2xl font-mono font-bold tabular-nums ${timerCls}`}>
                <Clock className="w-5 h-5" />
                {expired ? 'Expired' : fmt(timeLeft)}
              </div>
              <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mx-6">
                <div
                  className={`h-full ${barCls} rounded-full transition-all duration-1000`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="text-xs text-slate-400">Code expires in {fmt(timeLeft)}</p>
            </div>

            {/* Fraud / error alerts */}
            {fraudWarn && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700 dark:text-amber-400">{fraudWarn}</p>
              </div>
            )}
            {error && (
              <div className="error-box">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {isBlocked && (
              <div className="error-box">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Maximum attempts reached. Please request a new code.</span>
              </div>
            )}

            {/* OTP cells */}
            <div>
              <label className="label text-center block mb-3">{t('auth.enterOtp')}</label>
              <div className="flex gap-2 justify-center" onPaste={handlePaste}>
                {cells.map((digit, i) => (
                  <input
                    key={i}
                    ref={el => inputRefs.current[i] = el}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={e => handleChange(i, e.target.value)}
                    onKeyDown={e => handleKeyDown(i, e)}
                    disabled={expired || isBlocked || verifying}
                    className={`otp-cell ${digit ? 'filled' : ''}`}
                    aria-label={`OTP digit ${i + 1}`}
                  />
                ))}
              </div>
              <p className="text-center text-xs text-slate-400 mt-2">Paste your code or type it in</p>
            </div>

            {/* Verify button */}
            <button
              onClick={handleVerify}
              disabled={!isFull || expired || isBlocked || verifying}
              className="btn-primary"
            >
              {verifying
                ? <><Spinner size="sm" /> Verifying…</>
                : <><ShieldCheck className="w-5 h-5" /> {t('auth.verifyBtn')}</>
              }
            </button>

            {/* Attempt counter */}
            {attempts > 0 && !isBlocked && (
              <p className="text-center text-xs text-slate-400">
                {attempts} / {MAX_ATTEMPTS} {t('common.attempts')} used
              </p>
            )}

            {/* Resend */}
            <div className="text-center pt-1">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t('auth.didntReceive')}{' '}
                <button
                  onClick={handleResend}
                  disabled={resendCD > 0 || resending}
                  className={`font-semibold transition-colors ${
                    resendCD > 0 || resending
                      ? 'text-slate-400 cursor-not-allowed'
                      : 'text-brand-600 dark:text-brand-400 hover:underline'
                  }`}
                >
                  {resending
                    ? 'Sending…'
                    : resendCD > 0
                      ? `${t('auth.resendIn')} ${resendCD}${t('auth.seconds')}`
                      : t('auth.resendOtp')
                  }
                </button>
              </p>
            </div>

            {/* Change email link */}
            <div className="text-center">
              <Link to="/signup" className="btn-ghost text-xs">
                <ArrowLeft className="w-3.5 h-3.5" /> {t('auth.changeEmail')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
