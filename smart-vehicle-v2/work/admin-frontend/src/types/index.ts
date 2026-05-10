export interface User {
  id: number
  name: string
  email: string
  phone: string
  role: 'owner' | 'garage_admin' | 'system_admin'
  status: 'approved' | 'pending' | 'rejected' | 'blocked'
  is_verified: number
  auth_provider: string
  vehicles?: number
  created_at: string
  approved_at?: string
}

export interface Vehicle {
  id: string
  plate: string
  make: string
  model: string
  year: number
  ownerId: string
  ownerName: string
  status: 'active' | 'inactive'
  lastService: string
  nextService: string
  serviceCount: number
  color: string
}

export interface Service {
  id: string
  vehicleId: string
  vehiclePlate: string
  ownerName: string
  centerId: string
  centerName: string
  type: string
  status: 'completed' | 'in-progress' | 'pending' | 'overdue'
  date: string
  cost: number
  notes?: string
}

export interface ServiceCenter {
  id: string
  name: string
  location: string
  phone: string
  email: string
  status: 'active' | 'inactive' | 'pending'
  servicesHandled: number
  rating: number
  joinedAt: string
  owner: string
}

export interface AuditLog {
  id: string
  adminId: string
  adminName: string
  action: string
  target: string
  targetId: string
  timestamp: string
  ipAddress: string
  details: string
}

export interface Alert {
  id: string
  type: 'critical' | 'warning' | 'info'
  title: string
  message: string
  timestamp: string
  read: boolean
}

export interface DashboardMetrics {
  totalUsers: number
  totalVehicles: number
  totalServiceRequests: number
  activeServiceCenters: number
  overdueServices: number
  userGrowth: number
  serviceGrowth: number
}

export interface ChartDataPoint {
  month: string
  services: number
  completed: number
  revenue: number
  users: number
}

export interface AuthState {
  isAuthenticated: boolean
  token: string | null
  user: { id: string; name: string; email: string; role: string } | null
  loading: boolean
}