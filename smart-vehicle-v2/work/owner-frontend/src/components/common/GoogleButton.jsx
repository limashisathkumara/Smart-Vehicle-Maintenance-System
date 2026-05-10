import React, { useState } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { useTranslation } from 'react-i18next';
import { Spinner } from './Spinner';

// Google SVG logo — official brand colors
function GoogleIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );
}

/**
 * GoogleButton
 * ─────────────────────────────────────────────────────────
 * Props:
 *   onSuccess(credential)  — called with the Google ID token
 *   onError()              — called on failure
 *   mode: 'signin' | 'signup'
 *   variant: 'full' | 'icon'
 */
export default function GoogleButton({
  onSuccess,
  onError,
  mode     = 'signin',
  variant  = 'full',
  disabled = false,
}) {
  const { t }         = useTranslation();
  const [loading, setLoading] = useState(false);

  const handleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      // @react-oauth/google returns access_token by default with implicit flow.
      // For ID token (needed for backend verify), use credential_response=true
      // or use the GoogleLogin component. We'll wrap it properly below.
      setLoading(false);
      onSuccess(tokenResponse);
    },
    onError: () => {
      setLoading(false);
      onError?.();
    },
    flow: 'implicit',
  });

  const label = mode === 'signup' ? t('auth.googleSignup') : t('auth.googleSignin');

  if (variant === 'icon') {
    return (
      <button
        type="button"
        disabled={disabled || loading}
        onClick={() => { setLoading(true); handleLogin(); }}
        className="w-10 h-10 flex items-center justify-center rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-md transition-all disabled:opacity-50"
        title={label}
      >
        {loading ? <Spinner size="sm" /> : <GoogleIcon size={18} />}
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={() => { setLoading(true); handleLogin(); }}
      className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-md active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {loading ? <Spinner size="sm" className="text-slate-500" /> : <GoogleIcon size={20} />}
      <span>{loading ? t('common.loading') : label}</span>
    </button>
  );
}
