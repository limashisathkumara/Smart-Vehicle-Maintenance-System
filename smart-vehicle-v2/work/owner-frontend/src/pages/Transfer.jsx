import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  ArrowRightLeft, Car, User, KeyRound, CheckCircle2, ShieldCheck,
  Clock, AlertTriangle, Mail, Gauge, Fuel, Calendar,
  ChevronRight, History, X, RotateCcw, Info,
  CheckCircle, SendHorizonal, Hourglass, XCircle,
  Upload, FileText, Shield, Brain,
} from 'lucide-react';
import { transferAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/common/Spinner';
import toast from 'react-hot-toast';

const OTP_EXPIRY = 600; 
const RESEND_CD  = 60;
const MAX_ATT    = 5;

const STEPS = [
  { id: 1, icon: Car,       labelKey: 'transfer.step1' },
  { id: 2, icon: User,      labelKey: 'transfer.step2' },
  { id: 3, icon: Upload,    labelKey: 'transfer.step3' },
  { id: 4, icon: KeyRound,  labelKey: 'transfer.step4' },
  { id: 5, icon: Hourglass, labelKey: 'transfer.step5' },
];

const RISK_CFG = {
  low:    { cls:'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-400', icon:'✅', label:'Low Risk' },
  medium: { cls:'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-400',           icon:'⚠️', label:'Medium Risk' },
  high:   { cls:'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400',                       icon:'🚨', label:'High Risk' },
};

function StepBar({ step }) {
  const { t } = useTranslation();
  return (
    <div className="relative mb-8 px-2">
      <div className="absolute left-[5%] right-[5%] top-5 h-0.5 bg-slate-200 dark:bg-slate-700"/>
      <div className="absolute top-5 h-0.5 bg-purple-500 transition-all duration-500"
        style={{ left:'5%', width:`${((step-1)/(STEPS.length-1))*90}%` }}/>
      <div className="relative flex justify-between">
        {STEPS.map(s => {
          const Icon  = s.icon;
          const done  = step > s.id;
          const cur   = step === s.id;
          return (
            <div key={s.id} className="flex flex-col items-center gap-1.5 w-1/5">
              <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center z-10
                bg-white dark:bg-slate-900 transition-all duration-300
                ${done ? '!bg-purple-600 border-purple-600 shadow-lg shadow-purple-500/30'
                : cur  ? 'border-purple-500 shadow-md'
                :        'border-slate-300 dark:border-slate-600'}`}>
                {done
                  ? <CheckCircle2 className="w-5 h-5 text-white"/>
                  : <Icon className={`w-4 h-4 ${cur ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400'}`}/>}
              </div>
              <span className={`text-[10px] font-semibold hidden sm:block text-center leading-tight
                ${cur ? 'text-purple-600 dark:text-purple-400' : done ? 'text-slate-500' : 'text-slate-400'}`}>
                {t(s.labelKey, { defaultValue: `Step ${s.id}` })}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OTPInput({ cells, onChange, disabled }) {
  const refs = useRef([]);
  const handleChange = (i, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...cells]; next[i] = val.slice(-1); onChange(next);
    if (val && i < 5) refs.current[i+1]?.focus();
  };
  const handleKey = (i, e) => {
    if (e.key === 'Backspace' && !cells[i] && i > 0) { refs.current[i-1]?.focus(); }
    if (e.key === 'ArrowLeft'  && i > 0) refs.current[i-1]?.focus();
    if (e.key === 'ArrowRight' && i < 5) refs.current[i+1]?.focus();
  };
  const handlePaste = (e) => {
    e.preventDefault();
    const p = e.clipboardData.getData('text').replace(/\D/g,'').slice(0,6);
    if (!p.length) return;
    const next = Array(6).fill('');
    [...p].forEach((c,i) => { if (i<6) next[i]=c; });
    onChange(next);
    refs.current[Math.min(p.length,5)]?.focus();
  };
  return (
    <div className="flex gap-2 sm:gap-3 justify-center" onPaste={handlePaste}>
      {cells.map((d,i) => (
        <input key={i} ref={el => refs.current[i]=el}
          type="text" inputMode="numeric" maxLength={1} value={d}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKey(i, e)}
          disabled={disabled}
          className="w-11 h-12 text-center text-lg font-bold rounded-xl border-2
            border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800
            text-slate-900 dark:text-slate-100 focus:border-purple-500 focus:outline-none
            transition-all disabled:opacity-50"
        />
      ))}
    </div>
  );
}

// ── Secure OTP step: CURRENT OWNER verifies their own OTP only.
// The NEW OWNER must log in and verify separately from their own Transfer page.
// This prevents the current owner from bypassing new-owner consent.
function DualOTPStep({ maskedCurrentEmail, maskedNewEmail, transferId, vehicleId, onBothVerified, onBack, newOwnerEmail }) {
  const [curCells,    setCurCells]    = useState(Array(6).fill(''));
  const [curVerified, setCurVerified] = useState(false);
  const [newVerified, setNewVerified] = useState(false);
  const [timeLeft,    setTimeLeft]    = useState(OTP_EXPIRY);
  const [resendCD,    setResendCD]    = useState(RESEND_CD);
  const [verifying,   setVerifying]   = useState(false);
  const [resending,   setResending]   = useState(false);
  const [error,       setError]       = useState('');
  const timerRef  = useRef(null);
  const cdRef     = useRef(null);
  const pollRef   = useRef(null);

  const fmt = s => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;

  useEffect(() => {
    timerRef.current = setInterval(() => setTimeLeft(p => p > 0 ? p - 1 : 0), 1000);
    cdRef.current    = setInterval(() => setResendCD(p => p > 0 ? p - 1 : 0), 1000);
    return () => { clearInterval(timerRef.current); clearInterval(cdRef.current); };
  }, []);

  
  useEffect(() => {
    if (!curVerified || newVerified) return;
    pollRef.current = setInterval(async () => {
      try {
        const res = await transferAPI.getStatus(transferId);
        const t   = res.data.transfer;
        if (t?.new_owner_otp_verified) {
          setNewVerified(true);
          clearInterval(pollRef.current);
          setTimeout(() => onBothVerified({ status: 'pending_admin', transferId }), 600);
        }
        if (t?.status === 'pending_admin') {
          clearInterval(pollRef.current);
          setTimeout(() => onBothVerified({ status: 'pending_admin', transferId }), 600);
        }
      } catch (_) {}
    }, 8000);
    return () => clearInterval(pollRef.current);
  }, [curVerified, newVerified, transferId, onBothVerified]);

  const verify = async () => {
    const otp = curCells.join('');
    if (otp.length < 6) { toast.error('Enter all 6 digits'); return; }
    if (timeLeft <= 0)  { toast.error('OTP expired. Please resend.'); return; }
    setVerifying(true); setError('');
    try {
      const res = await transferAPI.verifyOTP({ transfer_id: transferId, vehicle_id: vehicleId, otp });
      setCurVerified(true);
      toast.success('Your OTP verified! Waiting for new owner to verify.');
      if (res.data.status === 'pending_admin') {
        setTimeout(() => onBothVerified(res.data), 600);
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Invalid OTP';
      setError(msg);
      setCurCells(Array(6).fill(''));
    } finally { setVerifying(false); }
  };

  const resend = async () => {
    if (resendCD > 0 || resending) return;
    setResending(true);
    try {
      await transferAPI.sendOTP({ vehicle_id: vehicleId, new_owner_email: newOwnerEmail });
      setTimeLeft(OTP_EXPIRY); setResendCD(RESEND_CD);
      setCurCells(Array(6).fill(''));
      toast.success('New OTPs sent to both parties!');
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to resend.'); }
    finally { setResending(false); }
  };

  const tCls = timeLeft > 120 ? 'text-emerald-500' : timeLeft > 60 ? 'text-amber-500' : 'text-red-500';
  const bCls = timeLeft > 120 ? 'bg-emerald-500'   : timeLeft > 60 ? 'bg-amber-500'   : 'bg-red-500';

  return (
    <div className="space-y-5 animate-fade-up">
      <button onClick={onBack} className="text-xs font-medium text-slate-400 hover:text-slate-600 transition-colors">← Back</button>

      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-purple-700
          flex items-center justify-center mx-auto mb-3 shadow-xl shadow-purple-500/25">
          <ShieldCheck className="w-8 h-8 text-white"/>
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Dual OTP Verification</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Both you and the new owner must verify independently
        </p>
      </div>

      {/* Timer */}
      <div className="text-center space-y-2">
        <div className={`flex items-center justify-center gap-2 text-2xl font-mono font-bold tabular-nums ${tCls}`}>
          <Clock className="w-5 h-5"/> {timeLeft > 0 ? fmt(timeLeft) : 'Expired'}
        </div>
        <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mx-8">
          <div className={`h-full ${bCls} rounded-full transition-all duration-1000`}
            style={{ width:`${(timeLeft/OTP_EXPIRY)*100}%` }}/>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-900/20
          border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0"/><span>{error}</span>
        </div>
      )}

      {/* ── Step 1: YOUR OTP ── */}
      <div className={`p-4 rounded-xl border-2 transition-all ${curVerified
        ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20'
        : 'border-purple-200 dark:border-purple-800'}`}>
        <div className="flex items-center gap-2 mb-3">
          {curVerified
            ? <CheckCircle2 className="w-5 h-5 text-emerald-600"/>
            : <Mail className="w-5 h-5 text-purple-600 dark:text-purple-400"/>}
          <h4 className="font-bold text-slate-900 dark:text-white text-sm">Step 1 — Your OTP (Current Owner)</h4>
          {maskedCurrentEmail && <span className="ml-auto text-xs text-slate-400">Sent to {maskedCurrentEmail}</span>}
        </div>
        {curVerified ? (
          <div className="text-center text-emerald-600 dark:text-emerald-400 font-semibold text-sm py-2">
            ✓ Verified
          </div>
        ) : (
          <>
            <OTPInput cells={curCells} onChange={setCurCells} disabled={verifying || timeLeft <= 0}/>
            <button onClick={verify}
              disabled={curCells.join('').length < 6 || verifying || timeLeft <= 0}
              className="w-full mt-3 py-2.5 bg-purple-600 hover:bg-purple-500 text-white
                font-semibold rounded-xl text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2">
              {verifying ? <><Spinner size="sm"/> Verifying…</> : 'Verify My OTP'}
            </button>
          </>
        )}
      </div>

      {/* ── Step 2: NEW OWNER must verify on THEIR OWN device ── */}
      <div className={`p-4 rounded-xl border-2 transition-all ${newVerified
        ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20'
        : curVerified
          ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/10'
          : 'border-slate-200 dark:border-slate-700 opacity-60'}`}>
        <div className="flex items-center gap-2 mb-3">
          {newVerified
            ? <CheckCircle2 className="w-5 h-5 text-emerald-600"/>
            : curVerified
              ? <Spinner size="sm" className="text-amber-500"/>
              : <User className="w-5 h-5 text-slate-400"/>}
          <h4 className="font-bold text-slate-900 dark:text-white text-sm">Step 2 — New Owner Verification</h4>
          {maskedNewEmail && <span className="ml-auto text-xs text-slate-400">OTP sent to {maskedNewEmail}</span>}
        </div>

        {newVerified ? (
          <div className="text-center text-emerald-600 dark:text-emerald-400 font-semibold text-sm py-2">
            ✓ New owner verified!
          </div>
        ) : curVerified ? (
          <div className="space-y-3">
            {/* Security notice — explains why input is not here */}
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-100 dark:bg-amber-900/30
              border border-amber-300 dark:border-amber-700">
              <Shield className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"/>
              <div>
                <p className="text-xs font-bold text-amber-800 dark:text-amber-300 mb-0.5">Security: New Owner Verifies Separately</p>
                <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
                  For your protection, the new owner must log in to their own account and go to
                  <strong> Transfer → Pending Approvals</strong> to enter their OTP.
                  This ensures only they can confirm the transfer.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 animate-pulse justify-center">
              <Spinner size="sm" className="text-amber-500"/>
              Waiting for new owner to verify… (auto-updates)
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400 text-center py-1">
            Complete Step 1 first, then the new owner will be prompted to verify.
          </p>
        )}
      </div>

      {/* Resend (only before current owner verifies) */}
      {!curVerified && (
        <div className="text-center">
          <button onClick={resend} disabled={resendCD > 0 || resending}
            className={`text-sm flex items-center gap-1.5 mx-auto transition-colors
              ${resendCD > 0 || resending ? 'text-slate-400 cursor-not-allowed' : 'text-purple-600 dark:text-purple-400 hover:underline'}`}>
            <RotateCcw className="w-3.5 h-3.5"/>
            {resending ? 'Sending…' : resendCD > 0 ? `Resend in ${resendCD}s` : 'Resend OTPs to both parties'}
          </button>
        </div>
      )}
    </div>
  );
}

// ── PendingNewOwnerOTP: shown when THIS user is the new owner and hasn't verified yet ──
function PendingNewOwnerOTP({ transfer, onVerified }) {
  const { user } = useAuth();
  const [cells,     setCells]     = useState(Array(6).fill(''));
  const [verifying, setVerifying] = useState(false);
  const [error,     setError]     = useState('');
  const [verified,  setVerified]  = useState(false);

  const verify = async () => {
    const otp = cells.join('');
    if (otp.length < 6) { toast.error('Enter all 6 digits'); return; }
    setVerifying(true); setError('');
    try {
      const res = await transferAPI.verifyOTP({
        transfer_id: transfer.id,
        vehicle_id:  transfer.vehicle_id,
        otp,
      });
      setVerified(true);
      toast.success('OTP verified! Transfer pending admin approval.');
      setTimeout(() => onVerified(res.data), 800);
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid OTP');
      setCells(Array(6).fill(''));
    } finally { setVerifying(false); }
  };

  if (verified) return (
    <div className="text-center text-emerald-600 font-semibold text-sm py-3">
      <CheckCircle2 className="w-5 h-5 inline mr-1"/> Verified! Awaiting admin approval.
    </div>
  );

  return (
    <div className="mt-3 p-4 rounded-xl bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 space-y-3">
      <p className="text-xs font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
        <KeyRound className="w-3.5 h-3.5"/> Your OTP was sent to your email — enter it below to confirm acceptance
      </p>
      {error && (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-red-50 dark:bg-red-900/20
          border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-xs">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0"/>{error}
        </div>
      )}
      <OTPInput cells={cells} onChange={setCells} disabled={verifying}/>
      <button onClick={verify}
        disabled={cells.join('').length < 6 || verifying}
        className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-semibold
          rounded-xl text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2">
        {verifying ? <><Spinner size="sm"/> Verifying…</> : 'Confirm Transfer Acceptance'}
      </button>
    </div>
  );
}

// Transfer history component
function TransferHistory() {
  const { user } = useAuth();
  const [history, setHistory]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    setLoading(true);
    transferAPI.getHistory()
      .then(r => setHistory(r.data.history || r.data.transfers || []))
      .catch(() => toast.error('Failed to load transfer history.'))
      .finally(() => setLoading(false));
  }, [refreshKey]);

  // Transfers pending THIS user's OTP (they are the new owner and haven't verified yet)
  const pendingMyOTP = history.filter(h =>
    h.status === 'pending_otp' &&
    h.new_owner_email === user?.email &&
    !h.new_owner_otp_verified
  );

  const statusBadge = s => ({
    pending_otp:   'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    pending_admin: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    approved:      'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    rejected:      'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  }[s] || 'bg-slate-100 text-slate-600');

  const statusLabel = s => ({
    pending_otp:   '🔐 Pending OTP',
    pending_admin: '⏳ Pending Admin Approval',
    approved:      '✅ Approved',
    rejected:      '❌ Rejected',
    cancelled:     '🚫 Cancelled',
  }[s] || s);

  if (loading) return <div className="flex justify-center py-12"><Spinner size="xl" className="text-purple-500"/></div>;

  return (
    <div className="space-y-4">
      {/* ── Action Required: New Owner OTP ── */}
      {pendingMyOTP.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"/>
            <h3 className="text-sm font-bold text-purple-700 dark:text-purple-300">Action Required — Enter Your OTP</h3>
          </div>
          {pendingMyOTP.map(h => (
            <div key={h.id} className="rounded-xl border-2 border-purple-400 dark:border-purple-600
              bg-purple-50/50 dark:bg-purple-900/10 p-4">
              <div className="flex items-start gap-3 mb-1">
                <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5 text-purple-600 dark:text-purple-400"/>
                </div>
                <div className="flex-1">
                  <p className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    {h.make} {h.model}
                    <span className="ml-2 font-mono text-xs bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded">{h.license_plate}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Transfer requested by current owner — check your email for the OTP
                  </p>
                </div>
              </div>
              <PendingNewOwnerOTP
                transfer={h}
                onVerified={() => setRefreshKey(k => k + 1)}
              />
            </div>
          ))}
          <div className="border-t border-slate-200 dark:border-slate-700 pt-3"/>
        </div>
      )}

      {/* ── Full history list ── */}
      {history.length === 0 ? (
        <div className="text-center py-12">
          <History className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3"/>
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">No transfer requests yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map(h => (
            <div key={h.id} className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50
              border border-slate-200/60 dark:border-slate-700 hover:shadow-md transition-all">
              <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center shrink-0">
                <ArrowRightLeft className="w-5 h-5 text-purple-600 dark:text-purple-400"/>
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
                  → {h.new_owner_name || h.new_owner_email}
                </p>
            <div className="flex flex-wrap gap-3 mt-1 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3"/>
                {new Date(h.requested_at).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}
              </span>
              {h.transaction_ref && <span className="font-mono">{h.transaction_ref}</span>}
              {h.risk_level && (
                <span className={`font-semibold ${h.risk_level==='high' ? 'text-red-500' : h.risk_level==='medium' ? 'text-amber-500' : 'text-emerald-500'}`}>
                  {h.risk_level==='high' ? '🚨' : h.risk_level==='medium' ? '⚠️' : '✅'} {h.risk_level} risk
                </span>
              )}
            </div>
            {h.status==='rejected' && h.admin_note && (
              <p className="text-xs text-red-500 dark:text-red-400 mt-1 flex items-center gap-1">
                <XCircle className="w-3 h-3"/> Rejected: {h.admin_note}
              </p>
            )}
            {h.status==='pending_admin' && (
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1">
                <Hourglass className="w-3 h-3"/> Awaiting System Admin approval
              </p>
            )}
            {/* OTP status */}
            <div className="flex gap-2 mt-1.5">
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${h.current_owner_otp_verified ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                Owner OTP {h.current_owner_otp_verified ? '✓' : '⏳'}
              </span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${h.new_owner_otp_verified ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                New Owner OTP {h.new_owner_otp_verified ? '✓' : '⏳'}
              </span>
            </div>
          </div>
        </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════ MAIN PAGE ═══════════════════════
export default function Transfer() {
  const { t }    = useTranslation();
  const { user } = useAuth();
  const [tab,           setTab]           = useState('transfer');
  const [step,          setStep]          = useState(1);
  const [vehicles,      setVehicles]      = useState([]);
  const [selVehicle,    setSelVehicle]    = useState(null);
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [loadingVeh,    setLoadingVeh]    = useState(true);
  const [ownerCheck,    setOwnerCheck]    = useState(null);
  const [checking,      setChecking]      = useState(false);
  const [sending,       setSending]       = useState(false);
  const [transferId,    setTransferId]    = useState(null);
  const [riskLevel,     setRiskLevel]     = useState(null);
  const [riskFlags,     setRiskFlags]     = useState([]);
  const [maskedCurEmail,setMaskedCurEmail]= useState('');
  const [maskedNewEmail,setMaskedNewEmail]= useState('');
  const [pendingResult, setPendingResult] = useState(null);
  const [docs,          setDocs]          = useState([]);

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm();
  const watchedEmail = watch('new_owner_email', '');

  useEffect(() => {
    transferAPI.getVehicles()
      .then(r => setVehicles(r.data.vehicles || []))
      .catch(() => toast.error('Failed to load vehicles.'))
      .finally(() => setLoadingVeh(false));
  }, []);

  // Debounced new owner email check
  useEffect(() => {
    if (!watchedEmail || watchedEmail.length < 5 || !/\S+@\S+\.\S+/.test(watchedEmail)) {
      setOwnerCheck(null); return;
    }
    const timer = setTimeout(async () => {
      setChecking(true);
      try {
        const r = await transferAPI.checkOwner({ email: watchedEmail });
        setOwnerCheck(r.data);
        if (r.data?.exists) setNewOwnerEmail(watchedEmail);
      } catch (err) { setOwnerCheck({ exists: false, error: err.response?.data?.error }); }
      finally { setChecking(false); }
    }, 600);
    return () => clearTimeout(timer);
  }, [watchedEmail]);

  const handleSendOTP = async (data) => {
    // Step 2 form submit → go to doc upload (step 3)
    if (!selVehicle) { toast.error('Please select a vehicle.'); return; }
    if (!ownerCheck?.exists) { toast.error('New owner not found in system.'); return; }
    setStep(3);
  };

  const handleBothVerified = (result) => {
    setPendingResult(result);
    setStep(5);
    toast.success('Both verified! Awaiting admin approval.');
  };

  const handleReset = () => {
    setStep(1); setSelVehicle(null); setOwnerCheck(null);
    setTransferId(null); setPendingResult(null);
    setRiskLevel(null); setRiskFlags([]); setDocs([]);
    setNewOwnerEmail('');
    reset();
  };

  const handleFileAdd = (e) => {
    const files = Array.from(e.target.files || []);
    setDocs(prev => [...prev, ...files.map(f => ({ name:f.name, size:f.size }))]);
  };

  const DOC_TYPES = [
    { label:'Vehicle Registration Book (CR Book)', required:true  },
    { label:'Current Owner NIC — Front',           required:true  },
    { label:'Current Owner NIC — Back',            required:true  },
    { label:'Selfie Holding NIC',                  required:true  },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-up pb-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-purple-700
            flex items-center justify-center shadow-lg shadow-purple-500/25">
            <ArrowRightLeft className="w-6 h-6 text-white"/>
          </div>
          <div>
            <h1 className="page-title">Vehicle Ownership Transfer</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Secure dual-verified transfer</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/20
          border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400
          text-xs font-semibold px-3 py-1.5 rounded-full shrink-0">
          <ShieldCheck className="w-3.5 h-3.5"/> Admin Approved
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
        {[{ id:'transfer', icon:ArrowRightLeft, label:'Transfer Vehicle' },
          { id:'history',  icon:History,        label:'Transfer History' }].map(({ id, icon:Icon, label }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-semibold rounded-lg transition-all
              ${tab===id ? 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            <Icon className="w-4 h-4"/> {label}
          </button>
        ))}
      </div>

      {tab==='history' && (
        <div className="card p-5">
          <div className="flex items-center gap-2.5 mb-5 pb-4 border-b border-slate-100 dark:border-slate-800">
            <History className="w-5 h-5 text-purple-600 dark:text-purple-400"/>
            <h2 className="font-bold text-slate-900 dark:text-slate-100">Transfer History</h2>
          </div>
          <TransferHistory/>
        </div>
      )}

      {tab==='transfer' && (
        <div className="card overflow-hidden">
          <div className="px-6 pt-6 pb-2"><StepBar step={step}/></div>
          <div className="px-6 pb-6">

            {/* ── STEP 1: Select Vehicle ── */}
            {step===1 && (
              <div className="space-y-4 animate-fade-up">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-lg">Select Vehicle to Transfer</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Choose which vehicle you want to transfer</p>
                </div>
                {/* Current owner info */}
                <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50
                  border border-slate-200/60 dark:border-slate-700">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center shrink-0">
                    <User className="w-5 h-5 text-brand-600 dark:text-brand-400"/>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Current Owner (You)</p>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{user?.name}</p>
                    <p className="text-xs text-slate-400">{user?.email}</p>
                  </div>
                  <span className="text-xs bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 px-2 py-0.5 rounded-full font-semibold">You</span>
                </div>

                {loadingVeh ? (
                  <div className="space-y-3">{[1,2].map(i => <div key={i} className="skeleton h-20 rounded-xl"/>)}</div>
                ) : vehicles.length===0 ? (
                  <div className="text-center py-10">
                    <Car className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3"/>
                    <p className="text-slate-500 text-sm font-medium">No approved vehicles to transfer.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {vehicles.map(v => (
                      <button key={v.id} onClick={() => setSelVehicle(v)}
                        className={`w-full text-left flex items-center gap-4 p-4 rounded-xl border-2 transition-all
                          ${selVehicle?.id===v.id ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 shadow-md'
                          : 'border-slate-200 dark:border-slate-700 hover:border-purple-300'}`}>
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0
                          ${selVehicle?.id===v.id ? 'bg-purple-100 dark:bg-purple-900/40' : 'bg-slate-100 dark:bg-slate-800'}`}>
                          <Car className={`w-6 h-6 ${selVehicle?.id===v.id ? 'text-purple-600' : 'text-slate-500'}`}/>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm text-slate-900 dark:text-slate-100">{v.make} {v.model}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">{v.license_plate}</span>
                            <span className="text-xs text-slate-400">{v.year}</span>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                            <span className="flex items-center gap-1"><Gauge className="w-3 h-3"/> {(v.mileage||0).toLocaleString()} km</span>
                            {v.fuel_type && <span className="flex items-center gap-1"><Fuel className="w-3 h-3"/> {v.fuel_type}</span>}
                          </div>
                        </div>
                        {selVehicle?.id===v.id && (
                          <div className="w-7 h-7 rounded-full bg-purple-500 flex items-center justify-center shrink-0">
                            <CheckCircle2 className="w-4 h-4 text-white"/>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                <button onClick={() => selVehicle && setStep(2)} disabled={!selVehicle}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-purple-600
                    hover:bg-purple-500 text-white font-semibold rounded-xl transition-all
                    disabled:opacity-40 disabled:cursor-not-allowed">
                  Next <ChevronRight className="w-4 h-4"/>
                </button>
              </div>
            )}

            {/* ── STEP 2: New Owner Details ── */}
            {step===2 && (
              <div className="space-y-5 animate-fade-up">
                <button onClick={() => setStep(1)} className="text-xs font-medium text-slate-400 hover:text-slate-600 transition-colors">← Back</button>

                {/* Selected vehicle chip */}
                <div className="flex items-center gap-3 p-4 rounded-xl bg-purple-50 dark:bg-purple-900/20
                  border border-purple-200/60 dark:border-purple-800/50">
                  <Car className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0"/>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-purple-800 dark:text-purple-200">{selVehicle?.make} {selVehicle?.model}</p>
                    <p className="text-xs text-purple-500">{selVehicle?.license_plate} · {selVehicle?.year}</p>
                  </div>
                  <button onClick={() => setStep(1)} className="text-purple-400 hover:text-purple-600"><X className="w-4 h-4"/></button>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-lg">New Owner Details</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">The new owner must be registered in the system</p>
                </div>

                {/* Admin approval info */}
                <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20
                  border border-blue-200 dark:border-blue-800">
                  <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5"/>
                  <div>
                    <p className="text-sm font-bold text-blue-700 dark:text-blue-300 mb-0.5">Dual OTP + Admin Approval</p>
                    <p className="text-xs text-blue-600 dark:text-blue-400 leading-relaxed">
                      OTPs will be sent to <strong>both you and the new owner</strong>. Both must verify.
                      Then the System Admin reviews and approves the transfer.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSubmit(handleSendOTP)} className="space-y-4">
                  <div>
                    <label className="label">New Owner Email *</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"/>
                      <input {...register('new_owner_email', {
                          required:'Required',
                          pattern:{ value:/^[^\s@]+@[^\s@]+\.[^\s@]+$/, message:'Invalid email' }
                        })}
                        type="email" placeholder="newowner@example.com"
                        className={`input input-icon-left pr-10
                          ${errors.new_owner_email ? 'border-red-400' : ownerCheck?.exists ? 'border-emerald-400' : ''}`}
                      />
                      <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                        {checking && <Spinner size="sm" className="text-brand-500"/>}
                        {!checking && ownerCheck?.exists && <CheckCircle className="w-4 h-4 text-emerald-500"/>}
                        {!checking && ownerCheck?.self  && <AlertTriangle className="w-4 h-4 text-red-500"/>}
                      </div>
                    </div>
                    {errors.new_owner_email && <p className="text-red-500 text-xs mt-1">⚠ {errors.new_owner_email.message}</p>}
                    {!errors.new_owner_email && ownerCheck && (
                      <div className={`flex items-center gap-1.5 mt-1.5 text-xs font-medium
                        ${ownerCheck.exists ? 'text-emerald-600 dark:text-emerald-400'
                        : ownerCheck.self   ? 'text-red-500'
                        : 'text-amber-600'}`}>
                        {ownerCheck.exists && <><CheckCircle className="w-3 h-3"/> Found: <strong>{ownerCheck.user?.name}</strong> — OTP will be sent to verify consent</>}
                        {ownerCheck.self   && <><AlertTriangle className="w-3 h-3"/> Cannot transfer to yourself</>}
                        {!ownerCheck.exists && !ownerCheck.self && <><Info className="w-3 h-3"/> Owner not found — they must register first</>}
                      </div>
                    )}
                  </div>

                  <button type="submit"
                    disabled={sending || ownerCheck?.self || !ownerCheck?.exists}
                    className="w-full flex items-center justify-center gap-2 px-5 py-3.5
                      bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-xl
                      transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                    {sending
                      ? <><Spinner size="sm"/> Sending OTPs…</>
                      : <><SendHorizonal className="w-4 h-4"/> Send OTPs to Both Parties</>}
                  </button>
                </form>
              </div>
            )}

            {/* ── STEP 3: Document Upload ── */}
            {step===3 && (
              <div className="space-y-5 animate-fade-up">
                <button onClick={() => setStep(2)} className="text-xs font-medium text-slate-400 hover:text-slate-600 transition-colors">← Back</button>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-lg">Upload Documents</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Required for admin verification</p>
                </div>
                <div className="space-y-3">
                  {DOC_TYPES.map((doc, i) => (
                    <div key={i} className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 text-purple-600 dark:text-purple-400"/>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                          {doc.label} {doc.required && <span className="text-red-500">*</span>}
                        </p>
                        <p className="text-xs text-slate-400">JPG, PNG or PDF · Max 5MB</p>
                      </div>
                      <label className="btn-secondary !w-auto px-3 text-xs cursor-pointer">
                        <input type="file" accept="image/*,.pdf" className="hidden" onChange={handleFileAdd}/>
                        Upload
                      </label>
                    </div>
                  ))}
                </div>
                {docs.length>0 && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">{docs.length} file(s) ready</p>
                    {docs.map((d,i) => (
                      <div key={i} className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400">
                        <span>✓ {d.name}</span>
                        <button onClick={() => setDocs(prev => prev.filter((_,j)=>j!==i))} className="text-red-400 hover:text-red-600">
                          <X className="w-3 h-3"/>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <button
                  onClick={async () => {
                    if (!selVehicle) { toast.error('Please select a vehicle first.'); setStep(1); return; }
                    const vehicleId = parseInt(selVehicle.id);
                    if (!vehicleId || isNaN(vehicleId)) { toast.error('Vehicle ID invalid. Please reselect.'); setStep(1); return; }
                    const email = newOwnerEmail || watch('new_owner_email');
                    if (!email) { toast.error('Please go back and enter the new owner email.'); setStep(2); return; }
                    setSending(true);
                    try {
                      const res = await transferAPI.sendOTP({ vehicle_id: vehicleId, new_owner_email: email });
                      setTransferId(res.data.transferId);
                      setRiskLevel(res.data.risk);
                      setRiskFlags(res.data.riskFlags || []);
                      setMaskedCurEmail(res.data.maskedEmail || res.data.maskedCurrentEmail || '');
                      setMaskedNewEmail(res.data.maskedNewEmail || '');
                      toast.success('OTPs sent to both parties!');
                      setStep(4);
                    } catch (err) {
                      toast.error(err.response?.data?.error || 'Failed to send OTP.');
                    } finally { setSending(false); }
                  }}
                  disabled={sending}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3.5
                    bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-xl transition-all disabled:opacity-50">
                  {sending ? <><Spinner size="sm"/> Sending OTPs…</> : <>Send OTPs to Both Parties <ChevronRight className="w-4 h-4"/></>}
                </button>
              </div>
            )}

            {/* ── STEP 4: Dual OTP ── */}
            {step===4 && (
              <>
                {/* Risk badge */}
                {riskLevel && (
                  <div className={`flex items-center gap-2 p-3 rounded-xl border text-sm font-semibold mb-4
                    ${RISK_CFG[riskLevel]?.cls}`}>
                    <Shield className="w-4 h-4"/>
                    {RISK_CFG[riskLevel]?.icon} {RISK_CFG[riskLevel]?.label}
                    {riskFlags.length>0 && <span className="font-normal ml-1">— {riskFlags.join(', ')}</span>}
                  </div>
                )}
                <DualOTPStep
                  maskedCurrentEmail={maskedCurEmail}
                  maskedNewEmail={maskedNewEmail}
                  transferId={transferId}
                  vehicleId={selVehicle?.id}
                  onBothVerified={handleBothVerified}
                  onBack={() => setStep(2)}
                  newOwnerEmail={newOwnerEmail || watch('new_owner_email')}
                />
              </>
            )}

            {/* ── STEP 5: Pending Admin Approval ── */}
            {step===5 && (
              <div className="text-center space-y-6 animate-fade-up py-2">
                <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-amber-400 to-amber-600
                  flex items-center justify-center mx-auto shadow-2xl shadow-amber-500/30">
                  <Hourglass className="w-12 h-12 text-white"/>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Pending Admin Review</h3>
                  <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm">
                    Both OTPs verified! Transfer of <strong>{selVehicle?.make} {selVehicle?.model}</strong> is awaiting System Admin approval.
                  </p>
                </div>

                {/* Progress timeline */}
                <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
                  {[
                    { label:'OTP Verified',      done:true  },
                    { label:'Admin Review',       done:false, active:true },
                    { label:'Ownership Updated',  done:false },
                  ].map((s,i) => (
                    <div key={i} className="text-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-2
                        ${s.done   ? 'bg-emerald-100 dark:bg-emerald-900/20 text-emerald-600'
                        : s.active ? 'bg-amber-100 dark:bg-amber-900/20 text-amber-600'
                        :            'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                        {s.done ? <CheckCircle2 className="w-5 h-5"/> : s.active ? <Clock className="w-5 h-5"/> : <div className="w-4 h-4 rounded-full border-2 border-slate-300"/>}
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{s.label}</span>
                    </div>
                  ))}
                </div>

                <div className="text-left bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-5 space-y-3">
                  <p className="text-sm font-bold text-amber-700 dark:text-amber-300">What happens next?</p>
                  {[
                    ['1. Admin Review',  'System Admin reviews your documents and details'],
                    ['2. If Approved',   'New owner gets full access including all service history'],
                    ['3. If Rejected',   'You are notified with a reason, vehicle stays in your name'],
                    ['4. Notification',  'Both parties notified of the final decision'],
                  ].map(([k,v]) => (
                    <div key={k} className="flex items-start gap-3">
                      <span className="text-xs font-bold text-amber-600 dark:text-amber-400 shrink-0">{k}</span>
                      <span className="text-xs text-amber-700 dark:text-amber-300">{v}</span>
                    </div>
                  ))}
                </div>

                {pendingResult?.transferId && (
                  <div className="text-left bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-4">
                    <p className="text-xs text-slate-400 font-medium uppercase tracking-wide mb-1">Reference</p>
                    <p className="font-mono text-sm text-slate-700 dark:text-slate-300">#{pendingResult.transferId}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => { setTab('history'); handleReset(); }}
                    className="flex items-center justify-center gap-2 py-3 rounded-xl
                      bg-white dark:bg-slate-800 border-2 border-amber-300 dark:border-amber-700
                      text-amber-700 dark:text-amber-300 font-semibold text-sm hover:bg-amber-50 transition-all">
                    <History className="w-4 h-4"/> View History
                  </button>
                  <button onClick={handleReset}
                    className="flex items-center justify-center gap-2 py-3 rounded-xl
                      bg-purple-600 text-white font-semibold text-sm hover:bg-purple-500 transition-all">
                    <RotateCcw className="w-4 h-4"/> Transfer Another
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Security note */}
      {tab==='transfer' && step<5 && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-white dark:bg-slate-800/40
          border border-slate-200/60 dark:border-slate-700/60">
          <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5"/>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Secured with <strong>dual OTP verification</strong> (both parties must verify) and <strong>System Admin approval</strong>.
            After approval, the new owner gets full access to all service records, maintenance history and ownership timeline.
          </p>
        </div>
      )}
    </div>
  );
}
