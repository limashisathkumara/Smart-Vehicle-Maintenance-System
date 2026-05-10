# VehiclePro Admin Panel

A production-grade System Admin Web Application for a Smart Vehicle Maintenance System.

## 🚀 Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

**Demo credentials:**
- Email: `admin@vehiclepro.lk`
- Password: `admin123`

## 🏗️ Tech Stack

| Tech | Purpose |
|------|---------|
| React 18 + Vite | Frontend framework |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| React Router v6 | Protected routing |
| Redux Toolkit | Global state |
| Recharts | Analytics charts |
| Framer Motion | Animations |
| react-i18next | Multi-language (EN/SI/TA) |
| react-hot-toast | Notifications |

## 📁 Project Structure

```
src/
├── components/
│   ├── layout/        # AdminLayout with sidebar
│   └── ui/            # Reusable UI components
├── features/          # Feature-based organization
├── pages/             # All page components
├── services/          # Mock data / API layer
├── store/             # Redux store + slices
├── hooks/             # Custom hooks
├── types/             # TypeScript types
└── i18n/              # Translations
```

## 📦 Modules

- **Dashboard** — Metrics, charts, alerts
- **Users** — CRUD, search, filter, paginate, activate/deactivate
- **Vehicles** — Fleet monitoring, service tracking
- **Services** — Service records with multi-filter
- **Service Centers** — Approve/reject, manage garages
- **Analytics** — Interactive charts (area, bar, line, pie)
- **Reports** — PDF/CSV export with date filters
- **Audit Logs** — Complete admin action trail
- **Settings** — Intervals, notifications, appearance

## 🌍 Languages

Switch language from the topbar dropdown: English / Sinhala / Tamil

## 🌙 Dark Mode

Click the moon icon in the topbar. Preference is saved to localStorage.

## 🔐 Auth

JWT-based mock authentication. Protected routes redirect unauthenticated users to `/login`.
