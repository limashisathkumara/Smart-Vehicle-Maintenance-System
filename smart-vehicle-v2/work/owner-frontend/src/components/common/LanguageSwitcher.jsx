import React from 'react';
import { useTranslation } from 'react-i18next';

const LANGS = [
  { code: 'en', label: 'EN', full: 'English' },
  { code: 'si', label: 'සි', full: 'Sinhala' },
  { code: 'ta', label: 'த',  full: 'Tamil'   },
];

export default function LanguageSwitcher({ light = false }) {
  const { i18n } = useTranslation();
  const current  = i18n.language?.slice(0, 2) || 'en';

  return (
    <div className="flex items-center gap-1" role="group" aria-label="Language selector">
      {LANGS.map(({ code, label, full }) => (
        <button
          key={code}
          onClick={() => i18n.changeLanguage(code)}
          title={full}
          aria-pressed={current === code}
          className={`
            px-2.5 py-1 rounded-lg text-xs font-bold transition-all duration-150
            ${current === code
              ? light
                ? 'bg-white/20 text-white ring-1 ring-white/30'
                : 'bg-brand-600 text-white shadow-sm'
              : light
                ? 'text-white/60 hover:text-white hover:bg-white/10'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }
          `}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
