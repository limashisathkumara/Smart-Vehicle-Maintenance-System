import { useState } from 'react'
import { motion } from 'framer-motion'
import { PageHeader, SectionCard } from '../components/ui'
import { useAppDispatch, useAppSelector } from '../hooks/redux'
import { toggleDarkMode, setLanguage } from '../store/slices/uiSlice'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'

export default function SettingsPage() {
  const dispatch = useAppDispatch()
  const { darkMode, language } = useAppSelector(s => s.ui)
  const { i18n } = useTranslation()
  const [oilInterval, setOilInterval] = useState(5000)
  const [tyreInterval, setTyreInterval] = useState(10000)
  const [brakeInterval, setBrakeInterval] = useState(20000)
  const [emailNotif, setEmailNotif] = useState(true)
  const [smsNotif, setSmsNotif] = useState(false)
  const [overdueAlert, setOverdueAlert] = useState(true)

  const save = () => toast.success('Settings saved successfully!')

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <SectionCard className="mb-4">
      <div className="p-5 border-b border-slate-100 dark:border-slate-800">
        <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">{title}</h3>
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </SectionCard>
  )

  const Row = ({ label, desc, children }: { label: string; desc?: string; children: React.ReactNode }) => (
    <div className="flex items-center justify-between">
      <div>
        <div className="text-sm font-medium text-slate-800 dark:text-slate-200">{label}</div>
        {desc && <div className="text-xs text-slate-400 mt-0.5">{desc}</div>}
      </div>
      {children}
    </div>
  )

  const Toggle = ({ checked, onChange }: { checked: boolean; onChange: () => void }) => (
    <button onClick={onChange}
      className={`relative w-10 h-5.5 rounded-full transition-colors ${checked ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'}`}
      style={{ height: 22 }}>
      <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
  )

  return (
    <div className="p-6">
      <PageHeader title="System Settings" subtitle="Configure system behaviour and preferences" />

      <div className="max-w-2xl">
        <Section title="Service Interval Defaults">
          {[
            { label: 'Oil Change Interval', value: oilInterval, set: setOilInterval, unit: 'km' },
            { label: 'Tyre Rotation Interval', value: tyreInterval, set: setTyreInterval, unit: 'km' },
            { label: 'Brake Service Interval', value: brakeInterval, set: setBrakeInterval, unit: 'km' },
          ].map(item => (
            <Row key={item.label} label={item.label} desc={`Default reminder threshold in ${item.unit}`}>
              <div className="flex items-center gap-2">
                <input type="number" value={item.value} onChange={e => item.set(Number(e.target.value))}
                  className="input w-28 text-sm text-right" step={500} />
                <span className="text-xs text-slate-400">{item.unit}</span>
              </div>
            </Row>
          ))}
        </Section>

        <Section title="Notification Settings">
          <Row label="Email Notifications" desc="Send service reminders via email">
            <Toggle checked={emailNotif} onChange={() => setEmailNotif(!emailNotif)} />
          </Row>
          <Row label="SMS Notifications" desc="Send alerts via SMS to users">
            <Toggle checked={smsNotif} onChange={() => setSmsNotif(!smsNotif)} />
          </Row>
          <Row label="Overdue Service Alerts" desc="Alert admin when services are overdue">
            <Toggle checked={overdueAlert} onChange={() => setOverdueAlert(!overdueAlert)} />
          </Row>
        </Section>

        <Section title="Appearance">
          <Row label="Dark Mode" desc="Toggle dark/light interface theme">
            <Toggle checked={darkMode} onChange={() => dispatch(toggleDarkMode())} />
          </Row>
          <Row label="Language" desc="System interface language">
            <select value={language} onChange={e => { i18n.changeLanguage(e.target.value); dispatch(setLanguage(e.target.value)) }}
              className="input w-auto text-sm">
              <option value="en">English</option>
              <option value="si">Sinhala (සිංහල)</option>
              <option value="ta">Tamil (தமிழ்)</option>
            </select>
          </Row>
        </Section>

        <Section title="Security">
          <Row label="Admin Email" desc="Primary administrator email">
            <input type="email" defaultValue="admin@vehiclepro.lk" className="input w-64 text-sm" />
          </Row>
          <Row label="Session Timeout" desc="Auto logout after inactivity">
            <select className="input w-auto text-sm">
              <option>30 minutes</option><option>1 hour</option><option>4 hours</option>
            </select>
          </Row>
          <Row label="Two-Factor Auth" desc="Require 2FA for admin login">
            <Toggle checked={false} onChange={() => toast('2FA setup coming soon')} />
          </Row>
        </Section>

        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={save}
          className="btn-primary w-full py-3 text-sm font-semibold"
        >
          Save All Settings
        </motion.button>
      </div>
    </div>
  )
}
