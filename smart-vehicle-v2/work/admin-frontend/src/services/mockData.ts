import type { User, Vehicle, Service, ServiceCenter, AuditLog, Alert, DashboardMetrics, ChartDataPoint } from '../types'

export const mockMetrics: DashboardMetrics = {
  totalUsers: 14821, totalVehicles: 9347, totalServiceRequests: 3682,
  activeServiceCenters: 248, overdueServices: 412,
  userGrowth: 8.2, serviceGrowth: 12.4,
}

export const mockChartData: ChartDataPoint[] = [
  { month: 'Jan', services: 280, completed: 260, revenue: 42000, users: 12100 },
  { month: 'Feb', services: 310, completed: 290, revenue: 46500, users: 12450 },
  { month: 'Mar', services: 290, completed: 270, revenue: 43500, users: 12800 },
  { month: 'Apr', services: 420, completed: 395, revenue: 63000, users: 13100 },
  { month: 'May', services: 480, completed: 450, revenue: 72000, users: 13450 },
  { month: 'Jun', services: 520, completed: 490, revenue: 78000, users: 13720 },
  { month: 'Jul', services: 490, completed: 460, revenue: 73500, users: 13980 },
  { month: 'Aug', services: 610, completed: 580, revenue: 91500, users: 14200 },
  { month: 'Sep', services: 580, completed: 540, revenue: 87000, users: 14450 },
  { month: 'Oct', services: 640, completed: 600, revenue: 96000, users: 14600 },
  { month: 'Nov', services: 720, completed: 680, revenue: 108000, users: 14710 },
  { month: 'Dec', services: 810, completed: 760, revenue: 121500, users: 14821 },
]

export const mockUsers: User[] = Array.from({ length: 50 }, (_, i) => ({
  id: `U${1000 + i}`,
  name: ['Amal Perera','Nimal Silva','Kamal Fernando','Sunil Jayawardena','Ravi Kumar','Priya Nair','Dilshan Gunasekara','Chamari Wijesinghe','Kasun Rajapaksha','Saman Bandara'][i % 10],
  email: `user${1000 + i}@example.com`,
  phone: `+94 7${Math.floor(Math.random() * 9)}${Math.floor(1000000 + Math.random() * 9000000)}`,
  status: (['active','active','active','inactive','pending'] as const)[i % 5],
  vehicles: Math.floor(1 + Math.random() * 3),
  joinedAt: new Date(2023, i % 12, (i % 28) + 1).toISOString(),
  lastActive: new Date(2024, 11, 20 - (i % 30)).toISOString(),
}))

export const mockVehicles: Vehicle[] = Array.from({ length: 40 }, (_, i) => ({
  id: `V${2000 + i}`,
  plate: `${['CAA','CBB','CAB','CBD'][i % 4]}-${1000 + i * 37}`,
  make: ['Toyota','Honda','Nissan','Suzuki','Hyundai','Mitsubishi','Ford','BMW'][i % 8],
  model: ['Corolla','Civic','Sunny','Alto','i20','Outlander','Focus','3 Series'][i % 8],
  year: 2018 + (i % 6),
  ownerId: `U${1000 + i}`,
  ownerName: ['Amal Perera','Nimal Silva','Kamal Fernando','Sunil Jayawardena','Ravi Kumar'][i % 5],
  status: i % 7 === 0 ? 'inactive' : 'active',
  lastService: new Date(2024, 10 - (i % 5), (i % 28) + 1).toISOString(),
  nextService: new Date(2025, 2 + (i % 4), (i % 28) + 1).toISOString(),
  serviceCount: Math.floor(2 + Math.random() * 15),
  color: ['White','Silver','Black','Blue','Red','Gray'][i % 6],
}))

export const mockServices: Service[] = Array.from({ length: 60 }, (_, i) => ({
  id: `S${3000 + i}`,
  vehicleId: `V${2000 + (i % 40)}`,
  vehiclePlate: `CAA-${1000 + (i % 40) * 37}`,
  ownerName: ['Amal Perera','Nimal Silva','Kamal Fernando','Sunil Jayawardena','Ravi Kumar'][i % 5],
  centerId: `SC${100 + (i % 8)}`,
  centerName: ['AutoCare Pro','SpeedFix Garage','QuickLube Hub','City Motors','Express Auto','Premier Service','MegaFix Center','AutoElite'][i % 8],
  type: ['Oil Change','Tyre Rotation','Brake Service','Engine Tune','AC Service','Battery Replacement','Wheel Alignment','Transmission'][i % 8],
  status: (['completed','completed','in-progress','pending','overdue'] as const)[i % 5],
  date: new Date(2024, 11, 30 - (i % 30)).toISOString(),
  cost: Math.round((2000 + Math.random() * 18000) / 100) * 100,
  notes: i % 3 === 0 ? 'Regular maintenance completed' : undefined,
}))

export const mockServiceCenters: ServiceCenter[] = [
  { id: 'SC100', name: 'AutoCare Pro', location: 'Colombo 03', phone: '+94 11 234 5678', email: 'autocare@example.com', status: 'pending', servicesHandled: 342, rating: 4.7, joinedAt: '2024-12-01', owner: 'Malik Fernando' },
  { id: 'SC101', name: 'SpeedFix Garage', location: 'Kandy', phone: '+94 81 234 5678', email: 'speedfix@example.com', status: 'active', servicesHandled: 789, rating: 4.5, joinedAt: '2023-06-15', owner: 'Pradeep Senaratne' },
  { id: 'SC102', name: 'QuickLube Hub', location: 'Galle', phone: '+94 91 234 5678', email: 'quicklube@example.com', status: 'pending', servicesHandled: 156, rating: 4.2, joinedAt: '2024-11-20', owner: 'Sunitha Ranasinghe' },
  { id: 'SC103', name: 'City Motors', location: 'Negombo', phone: '+94 31 234 5678', email: 'citymotors@example.com', status: 'inactive', servicesHandled: 234, rating: 3.9, joinedAt: '2023-03-10', owner: 'Dinesh Wijeratne' },
  { id: 'SC104', name: 'Express Auto', location: 'Colombo 07', phone: '+94 11 345 6789', email: 'express@example.com', status: 'active', servicesHandled: 1203, rating: 4.8, joinedAt: '2022-09-01', owner: 'Amara Dissanayake' },
  { id: 'SC105', name: 'Premier Service', location: 'Moratuwa', phone: '+94 11 456 7890', email: 'premier@example.com', status: 'active', servicesHandled: 567, rating: 4.6, joinedAt: '2023-01-15', owner: 'Roshan Perera' },
  { id: 'SC106', name: 'MegaFix Center', location: 'Kelaniya', phone: '+94 11 567 8901', email: 'megafix@example.com', status: 'active', servicesHandled: 890, rating: 4.4, joinedAt: '2022-07-22', owner: 'Thilani Jayasuriya' },
  { id: 'SC107', name: 'AutoElite', location: 'Colombo 05', phone: '+94 11 678 9012', email: 'autoelite@example.com', status: 'active', servicesHandled: 445, rating: 4.9, joinedAt: '2023-11-08', owner: 'Harsha Senanayake' },
]

export const mockAuditLogs: AuditLog[] = Array.from({ length: 30 }, (_, i) => ({
  id: `LOG${5000 + i}`,
  adminId: 'ADM001',
  adminName: 'Super Admin',
  action: ['User Deactivated','Service Center Approved','User Activated','Service Center Rejected','Settings Updated','Report Generated','User Details Viewed','Password Reset'][i % 8],
  target: ['User','Service Center','User','Service Center','System','Report','User','User'][i % 8],
  targetId: `${['U','SC','U','SC','SYS','RPT','U','U'][i % 8]}${1000 + i}`,
  timestamp: new Date(2024, 11, 30 - Math.floor(i / 3), 14 - (i % 8), i * 2 % 60).toISOString(),
  ipAddress: `192.168.1.${10 + i}`,
  details: ['Account status changed to inactive','Application reviewed and approved','Account restored','Application does not meet requirements','Oil change interval updated to 5000km','Monthly summary exported as PDF','Profile information accessed','Temporary password issued'][i % 8],
}))

export const mockAlerts: Alert[] = [
  { id: 'A1', type: 'critical', title: '412 Overdue Services', message: 'Services past their scheduled date require immediate attention', timestamp: new Date(Date.now() - 120000).toISOString(), read: false },
  { id: 'A2', type: 'warning', title: '3 Centers Pending Approval', message: 'New service center applications awaiting review', timestamp: new Date(Date.now() - 1080000).toISOString(), read: false },
  { id: 'A3', type: 'warning', title: '248 Inactive Users (30d+)', message: 'Users who have not logged in for over 30 days', timestamp: new Date(Date.now() - 3600000).toISOString(), read: false },
  { id: 'A4', type: 'info', title: 'User Growth Stable', message: '+8.2% growth compared to last week', timestamp: new Date(Date.now() - 10800000).toISOString(), read: true },
  { id: 'A5', type: 'info', title: 'System Performance Normal', message: 'API response time averaging 124ms', timestamp: new Date(Date.now() - 18000000).toISOString(), read: true },
]

export const serviceTypeData = [
  { name: 'Oil Change', value: 34, color: '#2563eb' },
  { name: 'Tyre Service', value: 22, color: '#7c3aed' },
  { name: 'Brake Work', value: 18, color: '#059669' },
  { name: 'Engine Tune', value: 12, color: '#d97706' },
  { name: 'Other', value: 14, color: '#6b7280' },
]
