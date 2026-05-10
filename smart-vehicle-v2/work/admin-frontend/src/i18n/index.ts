import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

const resources = {
  en: {
    translation: {
      dashboard: 'Dashboard', users: 'Users', vehicles: 'Vehicles', services: 'Services',
      serviceCenters: 'Service Centers', garageApprovals: 'Garage Approvals', ownershipTransfers: 'Ownership Transfers', analytics: 'Analytics', reports: 'Reports',
      auditLogs: 'Audit Logs', settings: 'Settings', logout: 'Logout',
      totalUsers: 'Total Users', totalVehicles: 'Total Vehicles',
      serviceRequests: 'Service Requests', activeCenters: 'Active Centers',
      overdueServices: 'Overdue Services', search: 'Search...', filter: 'Filter',
      export: 'Export', approve: 'Approve', reject: 'Reject', activate: 'Activate',
      deactivate: 'Deactivate', viewDetails: 'View Details', actions: 'Actions',
      status: 'Status', active: 'Active', inactive: 'Inactive', pending: 'Pending',
      name: 'Name', email: 'Email', phone: 'Phone', date: 'Date', type: 'Type',
      systemAlerts: 'System Alerts', recentActivity: 'Recent Activity',
      welcome: 'Welcome back', adminPanel: 'Admin Panel',
    }
  },
  si: {
    translation: {
      dashboard: 'උසස් පෙළ', users: 'පරිශීලකයින්', vehicles: 'වාහන',
      services: 'සේවාවන්', serviceCenters: 'සේවා මධ්‍යස්ථාන',
      analytics: 'විශ්ලේෂණ', reports: 'වාර්තා', auditLogs: 'විගණන',
      settings: 'සැකසීම්', logout: 'පිටවීම', totalUsers: 'සම්පූර්ණ පරිශීලකයින්',
      search: 'සොයන්න...', active: 'සක්‍රිය', inactive: 'අක්‍රිය', pending: 'බලා සිටිය',
    }
  },
  ta: {
    translation: {
      dashboard: 'டாஷ்போர்டு', users: 'பயனர்கள்', vehicles: 'வாகனங்கள்',
      services: 'சேவைகள்', serviceCenters: 'சேவை மையங்கள்',
      analytics: 'பகுப்பாய்வு', reports: 'அறிக்கைகள்', auditLogs: 'தணிக்கை பதிவுகள்',
      settings: 'அமைப்புகள்', logout: 'வெளியேறு', totalUsers: 'மொத்த பயனர்கள்',
      search: 'தேடுங்கள்...', active: 'செயல்பாட்டில்', inactive: 'செயலற்ற', pending: 'நிலுவையில்',
    }
  }
}

i18n.use(initReactI18next).init({
  resources, lng: 'en', fallbackLng: 'en',
  interpolation: { escapeValue: false }
})

export default i18n
