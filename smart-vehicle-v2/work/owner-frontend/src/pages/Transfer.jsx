import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  ArrowRightLeft, Car, User, KeyRound, CheckCircle2, ShieldCheck,
  Clock, AlertTriangle, Mail, Gauge, Fuel, Calendar,
  ChevronRight, History, X, RotateCcw, Info,
  CheckCircle, SendHorizonal, Hourglass, XCircle,
} from 'lucide-react';
import { transferAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/common/Spinner';
import toast from 'react-hot-toast';

const OTP_EXPIRY = 300;
const RESEND_CD  = 30;
const MAX_ATT    = 5;

const STEPS = [
  { id: 1, icon: Car,          labelKey: 'transfer.step1' },
  { id: 2, icon: User,         labelKey: 'transfer.step2' },
  { id: 3, icon: KeyRound,     labelKey: 'transfer.step3' },
  { id: 4, icon: Hourglass,    labelKey: 'transfer.step4' },
];

function StepBar({ step }) {
  const { t } = useTranslation();
  return (
    <div className="relative mb-8 px-2">
      <div className="absolute left-[10%] right-[10%] top-5 h-0.5 bg-slate-200 dark:bg-slate-700" />
      <div className="absolute top-5 h-0.5 bg-purple-500 transition-all duration-500"
        style={{ left: '10%', width: `${((step - 1) / (STEPS.length - 1)) * 80}%` }} />
      <div className="relative flex justify-between">
        {STEPS.map(s => {
          const Icon = s.icon;
          const isDone = step > s.id;
          const isCur  = step === s.id;
          return (
            <div key={s.id} className="flex flex-col items-center gap-2 w-1/4">
              <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center z-10 bg-white dark:bg-slate-900 transition-all duration-300
                ${isDone ? 'bg-purple-600 !bg-purple-600 border-purple-600 shadow-lg shadow-purple-500/30'
                : isCur  ? 'border-purple-500 shadow-lg shadow-purple-500/20'
                :           'border-slate-300 dark:border-slate-600'}`}>
                {isDone
                  ? <CheckCircle2 className="w-5 h-5 text-white" />
                  : <Icon className={`w-4 h-4 ${isCur ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400'}`} />}
              </div>
              <span className={`text-xs font-semibold hidden sm:block text-center leading-tight
                ${isCur  ? 'text-purple-600 dark:text-purple-400'
                : isDone ? 'text-slate-600 dark:text-slate-400'
                :          'text-slate-400'}`}>
                {t(s.labelKey)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OTPInput({ cells, onChange, onKeyDown, disabled }) {
  const refs = useRef([]);
  const handleChange = (i, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...cells];
    next[i] = val.slice(-1);
    onChange(next);
    if (val && i < 5) refs.current[i + 1]?.focus();
    if (!val && i > 0) refs.current[i - 1]?.focus();
  };
  const handleKey = (i, e) => {
    if (e.key === 'Backspace' && !cells[i] && i > 0) refs.current[i - 1]?.focus();
    if (e.key === 'ArrowLeft'  && i > 0) refs.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus();
    onKeyDown?.(e);
  };
  const handlePaste = (e) => {
    e.preventDefault();
    const p = e.clipboardData.getData('text').replace(/\D/g,'').slice(0,6);
    if (!p.length) return;
    const next = Array(6).fill('');
    [...p].forEach((c, i) => { if (i < 6) next[i] = c; });
    onChange(next);
    refs.current[Math.min(p.length, 5)]?.focus();
  };
  return (
    <div className="flex gap-2 sm:gap-3 justify-center" onPaste={handlePaste}>
      {cells.map((d, i) => (
        <input key={i} ref={el => refs.current[i] = el}
          type="text" inputMode="numeric" maxLength={1} value={d}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKey(i, e)}
          disabled={disabled}
          className={`otp-cell ${d ? 'filled' : ''}`}
          aria-label={`Digit ${i + 1}`}
        />
      ))}
    </div>
  );
}

function OTPStep({ maskedEmail, transferId, vehicleId, onVerified, onBack }) {
  const { t } = useTranslation();
  const [cells,     setCells]     = useState(Array(6).fill(''));
  const [timeLeft,  setTimeLeft]  = useState(OTP_EXPIRY);
  const [cooldown,  setCooldown]  = useState(RESEND_CD);
  const [attempts,  setAttempts]  = useState(0);
  const [expired,   setExpired]   = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [error,     setError]     = useState('');
  const timerRef = useRef(null);
  const cdRef    = useRef(null);

  const startTimer = useCallback(() => {
    setTimeLeft(OTP_EXPIRY); setExpired(false);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft(p => {
        if (p <= 1) { clearInterval(timerRef.current); setExpired(true); return 0; }
        return p - 1;
      });
    }, 1000);
  }, []);

  const startCD = useCallback(() => {
    setCooldown(RESEND_CD);
    clearInterval(cdRef.current);
    cdRef.current = setInterval(() => {
      setCooldown(p => { if (p <= 1) { clearInterval(cdRef.current); return 0; } return p - 1; });
    }, 1000);
  }, []);

  useEffect(() => { startTimer(); startCD(); return () => { clearInterval(timerRef.current); clearInterval(cdRef.current); }; }, []);

  const handleVerify = async () => {
    const otp = cells.join('');
    if (otp.length < 6) { toast.error('Enter all 6 digits'); return; }
    if (expired)         { toast.error('OTP has expired. Please resend.'); return; }
    if (attempts >= MAX_ATT) return;
    setError(''); setVerifying(true); setAttempts(a => a + 1);
    try {
      const res = await transferAPI.verifyOTP({ transfer_id: transferId, vehicle_id: vehicleId, otp });
      clearInterval(timerRef.current);
      // After OTP verify, transfer is now "pending_admin" — pass that to parent
      onVerified(res.data);
    } catch (err) {
      const msg = err.response?.data?.error || 'Invalid OTP';
      setError(msg);
      setCells(Array(6).fill(''));
    } finally { setVerifying(false); }
  };

  const fmt  = s => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  const pct  = (timeLeft / OTP_EXPIRY) * 100;
  const tCls = timeLeft > 120 ? 'text-emerald-500' : timeLeft > 60 ? 'text-amber-500' : 'text-red-500';
  const bCls = timeLeft > 120 ? 'bg-emerald-500'   : timeLeft > 60 ? 'bg-amber-500'   : 'bg-red-500';
  const isFull    = cells.every(c => c !== '');
  const isBlocked = attempts >= MAX_ATT;

  return (
    <div className="space-y-5 animate-fade-up">
      <button onClick={onBack} className="flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
        ← Back
      </button>
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center mx-auto mb-3 shadow-xl shadow-purple-500/25">
          <ShieldCheck className="w-8 h-8 text-white" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">OTP Verification</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Enter the code sent to your email to authorise this transfer</p>
      </div>
      <div className="flex items-center gap-3 p-4 rounded-xl bg-purple-50 dark:bg-purple-900/20 border border-purple-200/60 dark:border-purple-800/50">
        <div className="w-9 h-9 rounded-xl bg-purple-500 flex items-center justify-center shrink-0">
          <Mail className="w-4 h-4 text-white" />
        </div>
        <div>
          <p className="text-xs text-purple-600 dark:text-purple-400 font-semibold uppercase tracking-wide">OTP Sent To Your Email</p>
          <p className="text-sm font-bold text-purple-800 dark:text-purple-200">{maskedEmail}</p>
        </div>
      </div>
      <div className="text-center space-y-2">
        <div className={`flex items-center justify-center gap-2 text-3xl font-mono font-bold tabular-nums ${tCls}`}>
          <Clock className="w-6 h-6" />
          {expired ? 'Expired' : fmt(timeLeft)}
        </div>
        <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mx-8">
          <div className={`h-full ${bCls} rounded-full transition-all duration-1000`} style={{ width: `${pct}%` }} />
        </div>
      </div>
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0" /><span>{error}</span>
        </div>
      )}
      {isBlocked && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0" /><span>Too many attempts. Please restart the process.</span>
        </div>
      )}
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 text-center mb-3">Enter 6-digit OTP</label>
        <OTPInput cells={cells} onChange={setCells} onKeyDown={e => e.key === 'Enter' && handleVerify()} disabled={expired || isBlocked || verifying} />
      </div>
      {attempts > 0 && !isBlocked && (
        <p className="text-center text-xs text-slate-400">{attempts}/{MAX_ATT} attempts used</p>
      )}
      <button onClick={handleVerify} disabled={!isFull || expired || isBlocked || verifying}
        className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed">
        {verifying ? <><Spinner size="sm" /> Verifying…</> : <><ShieldCheck className="w-5 h-5" /> Verify OTP</>}
      </button>
      <div className="text-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Didn't receive it?{' '}
          <button onClick={async () => {
            if (cooldown > 0 || resending) return;
            setResending(true); setError('');
            try {
              await transferAPI.sendOTP({ vehicle_id: vehicleId, new_owner_email: '' });
              setCells(Array(6).fill('')); setAttempts(0);
              startTimer(); startCD(); toast.success('New OTP sent!');
            } catch (err) { toast.error(err.response?.data?.error || 'Failed to resend.'); }
            finally { setResending(false); }
          }} disabled={cooldown > 0 || resending}
            className={`font-semibold transition-colors ${cooldown > 0 || resending ? 'text-slate-400 cursor-not-allowed' : 'text-purple-600 dark:text-purple-400 hover:underline'}`}>
            {resending ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
          </button>
        </p>
      </div>
    </div>
  );
}

// ─── Transfer History ─────────────────────────────────────────────
function TransferHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    transferAPI.getHistory()
      .then(r => setHistory(r.data.history || []))
      .catch(() => toast.error('Failed to load transfer history.'))
      .finally(() => setLoading(false));
  }, []);

  const statusBadge = (status) => {
    const map = {
      pending_otp:   'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
      pending_admin: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
      approved:      'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
      rejected:      'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
    };
    return map[status] || 'bg-slate-100 text-slate-600';
  };

  const statusLabel = (status) => ({
    pending_otp:   'Pending OTP',
    pending_admin: 'Pending Admin Approval',
    approved:      'Approved',
    rejected:      'Rejected',
  }[status] || status);

  if (loading) return <div className="flex justify-center py-12"><Spinner size="xl" className="text-purple-500" /></div>;

  if (!history.length) return (
    <div className="text-center py-12">
      <History className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
      <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">No transfer requests yet.</p>
    </div>
  );

  return (
    <div className="space-y-3">
      {history.map(h => (
        <div key={h.id} className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700 hover:shadow-md transition-all">
          <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center shrink-0">
            <ArrowRightLeft className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-bold text-sm text-slate-900 dark:text-slate-100">
                {h.make} {h.model}
                <span className="ml-2 font-mono text-xs bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded">{h.license_plate}</span>
              </p>
              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusBadge(h.status)}`}>
                {statusLabel(h.status)}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              → {h.new_owner_name || h.new_owner_email} ({h.new_owner_email})
            </p>
            <div className="flex flex-wrap gap-3 mt-1.5 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {new Date(h.requested_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
              {h.transaction_ref && <span className="font-mono">{h.transaction_ref}</span>}
            </div>
            {h.status === 'rejected' && h.admin_note && (
              <p className="text-xs text-red-500 dark:text-red-400 mt-1 flex items-center gap-1">
                <XCircle className="w-3 h-3" /> Rejected: {h.admin_note}
              </p>
            )}
            {h.status === 'pending_admin' && (
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1">
                <Hourglass className="w-3 h-3" /> Awaiting System Admin approval
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ═══════════════════════ MAIN PAGE ═══════════════════════
export default function Transfer() {
  const { t }    = useTranslation();
  const { user } = useAuth();
  const [tab,         setTab]         = useState('transfer');
  const [step,        setStep]        = useState(1);
  const [vehicles,    setVehicles]    = useState([]);
  const [selVehicle,  setSelVehicle]  = useState(null);
  const [loadingVeh,  setLoadingVeh]  = useState(true);
  const [ownerCheck,  setOwnerCheck]  = useState(null);
  const [checking,    setChecking]    = useState(false);
  const [sending,     setSending]     = useState(false);
  const [transferId,  setTransferId]  = useState(null);
  const [maskedEmail, setMaskedEmail] = useState('');
  const [pendingResult, setPendingResult] = useState(null); // step 4 result

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm();
  const watchedEmail = watch('new_owner_email', '');

  useEffect(() => {
    transferAPI.getVehicles()
      .then(r => setVehicles(r.data.vehicles || []))
      .catch(() => toast.error('Failed to load vehicles.'))
      .finally(() => setLoadingVeh(false));
  }, []);

  // Debounced email check
  useEffect(() => {
    if (!watchedEmail || watchedEmail.length < 5 || !/\S+@\S+\.\S+/.test(watchedEmail)) {
      setOwnerCheck(null); return;
    }
    const timer = setTimeout(async () => {
      setChecking(true);
      try {
        const r = await transferAPI.checkOwner({ email: watchedEmail });
        setOwnerCheck(r.data);
      } catch (err) { setOwnerCheck({ exists: false, error: err.response?.data?.error }); }
      finally { setChecking(false); }
    }, 600);
    return () => clearTimeout(timer);
  }, [watchedEmail]);

  const handleSendOTP = async (data) => {
    setSending(true);
    try {
      const res = await transferAPI.sendOTP({ vehicle_id: selVehicle.id, new_owner_email: data.new_owner_email });
      setTransferId(res.data.transferId);
      setMaskedEmail(res.data.maskedEmail);
      setSelVehicle(prev => ({ ...prev, _newOwnerEmail: data.new_owner_email }));
      toast.success(`OTP sent to ${res.data.maskedEmail}`);
      setStep(3);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send OTP.');
    } finally { setSending(false); }
  };

  // Called when OTP is verified — step 4 shows "Pending Admin Approval"
  const handleOTPVerified = (result) => {
    setPendingResult(result);
    setStep(4);
    toast.success('OTP verified! Your request is now pending admin approval.');
  };

  const handleReset = () => {
    setStep(1); setSelVehicle(null); setOwnerCheck(null);
    setTransferId(null); setPendingResult(null); reset();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-up pb-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center shadow-lg shadow-purple-500/25">
            <ArrowRightLeft className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="page-title">Vehicle Ownership Transfer</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Transfer your vehicle to a new owner securely</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-xs font-semibold px-3 py-1.5 rounded-full shrink-0">
          <ShieldCheck className="w-3.5 h-3.5" /> Admin Approved
        </div>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
        {[{ id: 'transfer', icon: ArrowRightLeft, label: 'Transfer Vehicle' }, { id: 'history', icon: History, label: 'Transfer History' }]
          .map(({ id, icon: Icon, label }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-semibold rounded-lg transition-all
                ${tab === id ? 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'}`}>
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
      </div>

      {tab === 'history' && (
        <div className="card p-5">
          <div className="flex items-center gap-2.5 mb-5 pb-4 border-b border-slate-100 dark:border-slate-800">
            <History className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <h2 className="font-bold text-slate-900 dark:text-slate-100">Transfer History</h2>
          </div>
          <TransferHistory />
        </div>
      )}

      {tab === 'transfer' && (
        <div className="card overflow-hidden">
          <div className="px-6 pt-6 pb-2"><StepBar step={step} /></div>
          <div className="px-6 pb-6">

            {/* STEP 1: Select Vehicle */}
            {step === 1 && (
              <div className="space-y-4 animate-fade-up">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-lg">Select Vehicle to Transfer</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Choose which vehicle you want to transfer ownership of</p>
                </div>
                <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center shrink-0">
                    <User className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Current Owner</p>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{user?.name}</p>
                    <p className="text-xs text-slate-400">{user?.email}</p>
                  </div>
                  <span className="ml-auto text-xs bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 px-2 py-0.5 rounded-full font-semibold">You</span>
                </div>
                {loadingVeh ? (
                  <div className="space-y-3">{[1,2].map(i => <div key={i} className="skeleton h-20 rounded-xl" />)}</div>
                ) : vehicles.length === 0 ? (
                  <div className="text-center py-10">
                    <Car className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                    <p className="text-slate-500 font-medium text-sm">No approved vehicles found to transfer.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {vehicles.map(v => (
                      <button key={v.id} onClick={() => setSelVehicle(v)}
                        className={`w-full text-left flex items-center gap-4 p-4 rounded-xl border-2 transition-all duration-200
                          ${selVehicle?.id === v.id ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 shadow-md' : 'border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-700'}`}>
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${selVehicle?.id === v.id ? 'bg-purple-100 dark:bg-purple-900/40' : 'bg-slate-100 dark:bg-slate-800'}`}>
                          <Car className={`w-6 h-6 ${selVehicle?.id === v.id ? 'text-purple-600 dark:text-purple-400' : 'text-slate-500'}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">{v.make} {v.model}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300">{v.license_plate}</span>
                            <span className="text-xs text-slate-400">{v.year}</span>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                            <span className="flex items-center gap-1"><Gauge className="w-3 h-3" /> {(v.mileage||0).toLocaleString()} km</span>
                            {v.fuel_type && <span className="flex items-center gap-1"><Fuel className="w-3 h-3" /> {v.fuel_type}</span>}
                          </div>
                        </div>
                        {selVehicle?.id === v.id && (
                          <div className="w-7 h-7 rounded-full bg-purple-500 flex items-center justify-center shrink-0">
                            <CheckCircle2 className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
                <button onClick={() => selVehicle && setStep(2)} disabled={!selVehicle}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* STEP 2: New Owner Email */}
            {step === 2 && (
              <div className="space-y-5 animate-fade-up">
                <button onClick={() => setStep(1)} className="flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-600 transition-colors">← Back</button>
                <div className="flex items-center gap-3 p-4 rounded-xl bg-purple-50 dark:bg-purple-900/20 border border-purple-200/60 dark:border-purple-800/50">
                  <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/40 flex items-center justify-center shrink-0">
                    <Car className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-purple-800 dark:text-purple-200">{selVehicle?.make} {selVehicle?.model}</p>
                    <p className="text-xs text-purple-500">{selVehicle?.license_plate} · {selVehicle?.year}</p>
                  </div>
                  <button onClick={() => setStep(1)} className="text-purple-400 hover:text-purple-600 transition-colors"><X className="w-4 h-4" /></button>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-lg">Enter New Owner Details</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">The new owner must have a registered account in the system.</p>
                </div>

                {/* Info box about admin approval */}
                <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                  <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-blue-700 dark:text-blue-300 mb-0.5">Admin Approval Required</p>
                    <p className="text-xs text-blue-600 dark:text-blue-400 leading-relaxed">
                      After OTP verification, your transfer request will be sent to the System Admin for approval.
                      The vehicle ownership will only change after admin approval.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSubmit(handleSendOTP)} className="space-y-4">
                  <div>
                    <label className="label">New Owner Email *</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                      <input {...register('new_owner_email', {
                          required: 'Required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email' }
                        })}
                        type="email" placeholder="newowner@example.com"
                        className={`input input-icon-left pr-10 ${errors.new_owner_email ? 'border-red-400' : ownerCheck?.exists ? 'border-emerald-400' : ownerCheck?.self ? 'border-red-400' : ''}`}
                      />
                      <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                        {checking && <Spinner size="sm" className="text-brand-500" />}
                        {!checking && ownerCheck?.exists && <CheckCircle className="w-4 h-4 text-emerald-500" />}
                        {!checking && ownerCheck?.self && <AlertTriangle className="w-4 h-4 text-red-500" />}
                        {!checking && ownerCheck?.exists === false && !ownerCheck?.self && !ownerCheck?.error && <Info className="w-4 h-4 text-amber-500" />}
                      </div>
                    </div>
                    {errors.new_owner_email && <p className="text-red-500 text-xs mt-1">⚠ {errors.new_owner_email.message}</p>}
                    {!errors.new_owner_email && ownerCheck && (
                      <div className={`flex items-center gap-1.5 mt-1.5 text-xs font-medium
                        ${ownerCheck.exists ? 'text-emerald-600 dark:text-emerald-400' : ownerCheck.self ? 'text-red-500' : 'text-amber-600'}`}>
                        {ownerCheck.exists && <><CheckCircle className="w-3 h-3" /> Owner found: <strong>{ownerCheck.user.name}</strong></>}
                        {ownerCheck.self   && <><AlertTriangle className="w-3 h-3" /> Cannot transfer to yourself</>}
                        {!ownerCheck.exists && !ownerCheck.self && !ownerCheck.error && <><Info className="w-3 h-3" /> Owner not found in system</>}
                        {ownerCheck.error && !ownerCheck.self && <><AlertTriangle className="w-3 h-3" /> {ownerCheck.error}</>}
                      </div>
                    )}
                  </div>

                  <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-amber-700 dark:text-amber-300 mb-0.5">Important</p>
                      <p className="text-xs text-amber-600 dark:text-amber-400 leading-relaxed">
                        An OTP will be sent to YOUR email to verify you authorise this transfer.
                        The transfer will then go to the System Admin for final approval.
                      </p>
                    </div>
                  </div>

                  <button type="submit" disabled={sending || ownerCheck?.self || !ownerCheck?.exists}
                    className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                    {sending ? <><Spinner size="sm" /> Sending OTP…</> : <><SendHorizonal className="w-4 h-4" /> Send OTP to My Email</>}
                  </button>
                </form>
              </div>
            )}

            {/* STEP 3: OTP Verification */}
            {step === 3 && (
              <OTPStep
                maskedEmail={maskedEmail}
                transferId={transferId}
                vehicleId={selVehicle?.id}
                onVerified={handleOTPVerified}
                onBack={() => setStep(2)}
              />
            )}

            {/* STEP 4: Pending Admin Approval */}
            {step === 4 && (
              <div className="text-center space-y-6 animate-fade-up py-2">
                <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center mx-auto shadow-2xl shadow-amber-500/30">
                  <Hourglass className="w-12 h-12 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Pending Admin Approval</h3>
                  <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm">
                    Your OTP has been verified. The transfer request for{' '}
                    <strong>{selVehicle?.make} {selVehicle?.model}</strong> is now awaiting System Admin approval.
                  </p>
                </div>

                <div className="text-left bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-5 space-y-3">
                  <p className="text-sm font-bold text-amber-700 dark:text-amber-300 mb-3">What happens next?</p>
                  {[
                    ['1. Admin Review', 'The System Admin will review your transfer request'],
                    ['2. If Approved', 'The new owner gains full access to the vehicle and all its history'],
                    ['3. If Rejected', 'You will be notified with a reason and the vehicle stays in your name'],
                    ['4. Notification', 'Both you and the new owner will be notified of the decision'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-start gap-3">
                      <span className="text-xs font-bold text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">{k}</span>
                      <span className="text-xs text-amber-700 dark:text-amber-300">{v}</span>
                    </div>
                  ))}
                </div>

                {pendingResult?.transferId && (
                  <div className="text-left bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2">
                    <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Transfer Reference</p>
                    <p className="font-mono text-sm text-slate-700 dark:text-slate-300">Transfer ID: #{pendingResult.transferId}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => { setTab('history'); setStep(1); }}
                    className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white dark:bg-slate-800 border-2 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 font-semibold text-sm hover:bg-amber-50 transition-all">
                    <History className="w-4 h-4" /> View History
                  </button>
                  <button onClick={handleReset}
                    className="flex items-center justify-center gap-2 py-3 rounded-xl bg-purple-600 text-white font-semibold text-sm hover:bg-purple-500 transition-all">
                    <RotateCcw className="w-4 h-4" /> Transfer Another
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Security note */}
      {tab === 'transfer' && step < 4 && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-white dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60">
          <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            This transfer is secured with OTP verification and requires System Admin approval. Vehicle history including service records, maintenance, and repairs will be accessible to the new owner after approval.
          </p>
        </div>
      )}
    </div>
  );
}
