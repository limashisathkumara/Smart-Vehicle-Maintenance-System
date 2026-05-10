import { addDays, subDays, format } from 'date-fns';

export const serviceRequests = [
  { id: 'SR001', customer: 'Amara Perera', vehicle: 'Toyota Prius 2020', plate: 'CAA-1234', serviceType: 'Oil Change', date: '2025-04-10', status: 'pending', phone: '+94 77 123 4567', mileage: 45200, notes: '' },
  { id: 'SR002', customer: 'Chaminda Silva', vehicle: 'Honda Fit 2018', plate: 'WP-5678', serviceType: 'Brake Service', date: '2025-04-10', status: 'inprogress', phone: '+94 71 234 5678', mileage: 78300, notes: 'Brake pads worn out' },
  { id: 'SR003', customer: 'Dilani Fernando', vehicle: 'Nissan X-Trail 2021', plate: 'NW-9012', serviceType: 'Full Service', date: '2025-04-09', status: 'completed', phone: '+94 76 345 6789', mileage: 32100, notes: 'Completed successfully' },
  { id: 'SR004', customer: 'Eshan Jayawardena', vehicle: 'Suzuki Alto 2019', plate: 'SP-3456', serviceType: 'AC Repair', date: '2025-04-09', status: 'scheduled', phone: '+94 78 456 7890', mileage: 61000, notes: '' },
  { id: 'SR005', customer: 'Fathima Rizwi', vehicle: 'Mitsubishi Outlander 2022', plate: 'SB-7890', serviceType: 'Tyre Rotation', date: '2025-04-08', status: 'completed', phone: '+94 75 567 8901', mileage: 18500, notes: '' },
  { id: 'SR006', customer: 'Gayan Bandara', vehicle: 'Toyota Aqua 2017', plate: 'CP-2345', serviceType: 'Battery Replacement', date: '2025-04-08', status: 'rejected', phone: '+94 70 678 9012', mileage: 95000, notes: 'Customer did not show' },
  { id: 'SR007', customer: 'Hasini Wickrama', vehicle: 'Honda Vezel 2020', plate: 'KE-6789', serviceType: 'Engine Diagnostics', date: '2025-04-07', status: 'completed', phone: '+94 72 789 0123', mileage: 42000, notes: '' },
  { id: 'SR008', customer: 'Isuru Madushanka', vehicle: 'Mazda Demio 2016', plate: 'MT-0123', serviceType: 'Wheel Alignment', date: '2025-04-11', status: 'pending', phone: '+94 77 890 1234', mileage: 112000, notes: '' },
];

export const customers = [
  { id: 'C001', name: 'Amara Perera', email: 'amara@email.com', phone: '+94 77 123 4567', vehicles: ['Toyota Prius 2020 (CAA-1234)'], totalServices: 5, lastService: '2025-04-10' },
  { id: 'C002', name: 'Chaminda Silva', email: 'chaminda@email.com', phone: '+94 71 234 5678', vehicles: ['Honda Fit 2018 (WP-5678)'], totalServices: 8, lastService: '2025-04-10' },
  { id: 'C003', name: 'Dilani Fernando', email: 'dilani@email.com', phone: '+94 76 345 6789', vehicles: ['Nissan X-Trail 2021 (NW-9012)'], totalServices: 3, lastService: '2025-04-09' },
  { id: 'C004', name: 'Eshan Jayawardena', email: 'eshan@email.com', phone: '+94 78 456 7890', vehicles: ['Suzuki Alto 2019 (SP-3456)'], totalServices: 6, lastService: '2025-04-09' },
  { id: 'C005', name: 'Fathima Rizwi', email: 'fathima@email.com', phone: '+94 75 567 8901', vehicles: ['Mitsubishi Outlander 2022 (SB-7890)'], totalServices: 2, lastService: '2025-04-08' },
  { id: 'C006', name: 'Gayan Bandara', email: 'gayan@email.com', phone: '+94 70 678 9012', vehicles: ['Toyota Aqua 2017 (CP-2345)'], totalServices: 12, lastService: '2025-04-08' },
];

export const serviceHistory = [
  { id: 'H001', vehicle: 'Toyota Prius 2020', plate: 'CAA-1234', customer: 'Amara Perera', serviceType: 'Oil Change', date: '2025-04-10', mileage: 45200, cost: 3500, nextService: '2025-07-10', nextMileage: 50200, technician: 'Ruwan K.', parts: ['Engine Oil 5W-30', 'Oil Filter'] },
  { id: 'H002', vehicle: 'Honda Fit 2018', plate: 'WP-5678', customer: 'Chaminda Silva', serviceType: 'Full Service', date: '2025-03-15', mileage: 77000, cost: 12500, nextService: '2025-06-15', nextMileage: 82000, technician: 'Pradeep S.', parts: ['Oil Filter', 'Air Filter', 'Spark Plugs', 'Engine Oil'] },
  { id: 'H003', vehicle: 'Nissan X-Trail 2021', plate: 'NW-9012', customer: 'Dilani Fernando', serviceType: 'Brake Service', date: '2025-02-20', mileage: 31000, cost: 8500, nextService: '2025-08-20', nextMileage: 51000, technician: 'Kasun M.', parts: ['Front Brake Pads', 'Brake Fluid'] },
  { id: 'H004', vehicle: 'Toyota Aqua 2017', plate: 'CP-2345', customer: 'Gayan Bandara', serviceType: 'AC Repair', date: '2025-01-10', mileage: 93000, cost: 15000, nextService: '2026-01-10', nextMileage: 103000, technician: 'Ruwan K.', parts: ['AC Compressor', 'Refrigerant'] },
];

export const weeklyData = [
  { day: 'Mon', services: 8, revenue: 45000 },
  { day: 'Tue', services: 12, revenue: 68000 },
  { day: 'Wed', services: 6, revenue: 32000 },
  { day: 'Thu', services: 15, revenue: 89000 },
  { day: 'Fri', services: 10, revenue: 56000 },
  { day: 'Sat', services: 18, revenue: 102000 },
  { day: 'Sun', services: 4, revenue: 22000 },
];

export const monthlyRevenue = [
  { month: 'Oct', revenue: 342000 },
  { month: 'Nov', revenue: 415000 },
  { month: 'Dec', revenue: 380000 },
  { month: 'Jan', revenue: 520000 },
  { month: 'Feb', revenue: 468000 },
  { month: 'Mar', revenue: 610000 },
  { month: 'Apr', revenue: 290000 },
];

export const serviceTypeData = [
  { name: 'Oil Change', value: 35, color: '#00c2ff' },
  { name: 'Full Service', value: 22, color: '#00e5a0' },
  { name: 'Brake Service', value: 18, color: '#ff6b35' },
  { name: 'AC Repair', value: 12, color: '#a78bfa' },
  { name: 'Diagnostics', value: 8, color: '#ffb700' },
  { name: 'Other', value: 5, color: '#8fa3c0' },
];

export const notifications = [
  { id: 1, type: 'new_request', message: 'New service request from Isuru Madushanka', time: '2 min ago', read: false, icon: 'bell' },
  { id: 2, type: 'urgent', message: 'Urgent: Honda Vezel engine warning light detected', time: '15 min ago', read: false, icon: 'alert' },
  { id: 3, type: 'completed', message: 'Service SR003 marked as completed', time: '1 hr ago', read: true, icon: 'check' },
  { id: 4, type: 'appointment', message: "Tomorrow's appointment: 6 vehicles scheduled", time: '3 hrs ago', read: true, icon: 'calendar' },
];

export const appointments = [
  { id: 'A001', time: '08:00', customer: 'Amara Perera', vehicle: 'Toyota Prius', service: 'Oil Change', bay: 1, duration: 60 },
  { id: 'A002', time: '09:30', customer: 'Chaminda Silva', vehicle: 'Honda Fit', service: 'Brake Service', bay: 2, duration: 120 },
  { id: 'A003', time: '10:00', customer: 'Isuru Madushanka', vehicle: 'Mazda Demio', service: 'Wheel Alignment', bay: 3, duration: 90 },
  { id: 'A004', time: '13:00', customer: 'Eshan Jayawardena', vehicle: 'Suzuki Alto', service: 'AC Repair', bay: 1, duration: 180 },
  { id: 'A005', time: '14:30', customer: 'Dilani Fernando', vehicle: 'Nissan X-Trail', service: 'Full Service', bay: 2, duration: 240 },
];

export const servicePricing = [
  { service: 'Oil Change', price: 3500, duration: '1 hr' },
  { service: 'Full Service', price: 12500, duration: '4 hrs' },
  { service: 'Brake Service', price: 8500, duration: '2 hrs' },
  { service: 'AC Repair', price: 15000, duration: '3 hrs' },
  { service: 'Tyre Rotation', price: 2000, duration: '45 min' },
  { service: 'Battery Replacement', price: 25000, duration: '30 min' },
  { service: 'Engine Diagnostics', price: 5000, duration: '1.5 hrs' },
  { service: 'Wheel Alignment', price: 4500, duration: '1.5 hrs' },
];
