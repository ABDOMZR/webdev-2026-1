import mongoose from 'mongoose';
import { connectDB } from './config/database.js';
import { Vehicle } from './models/Vehicle.js';
import { Driver } from './models/Driver.js';
import { Trip } from './models/Trip.js';
import { Booking } from './models/Booking.js';

const inDays = (days, hour) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
};

await connectDB();

await Promise.all([Vehicle.deleteMany(), Driver.deleteMany(), Trip.deleteMany(), Booking.deleteMany()]);

const [v1, v2, v3, v4] = await Vehicle.create([
  { plate: '12345-A-6', model: 'Dacia Logan', seats: 5, mileage: 48200, lastServiceKm: 40000, status: 'AVAILABLE' },
  { plate: '23456-B-7', model: 'Renault Trafic', seats: 9, mileage: 91500, lastServiceKm: 80000, status: 'IN_USE' },
  { plate: '34567-A-1', model: 'Peugeot 208', seats: 5, mileage: 30100, lastServiceKm: 25000, status: 'AVAILABLE' },
  { plate: '45678-D-2', model: 'Hyundai H1', seats: 8, mileage: 120000, lastServiceKm: 108000, status: 'MAINTENANCE' }
]);

const [d1, d2, d3] = await Driver.create([
  { name: 'Youssef Amrani', phone: '0600000001', licenseValid: true },
  { name: 'Salma Idrissi', phone: '0600000002', licenseValid: true },
  { name: 'Karim Bennani', phone: '0600000003', licenseValid: false }
]);

const [t1, t2] = await Trip.create([
  { vehicle: v1, driver: d1, from: 'Casablanca', to: 'Rabat', departure: inDays(2, 8), pricePerSeat: 40 },
  { vehicle: v3, driver: d2, from: 'Casablanca', to: 'Marrakech', departure: inDays(3, 7), pricePerSeat: 90 },
  { vehicle: v2, driver: d1, from: 'Rabat', to: 'Casablanca', departure: inDays(2, 18), pricePerSeat: 40 },
  { vehicle: v4, driver: d2, from: 'Casablanca', to: 'Fes', departure: inDays(5, 8), pricePerSeat: 120 },
  { vehicle: v1, driver: d3, from: 'Casablanca', to: 'Rabat', departure: inDays(4, 9), pricePerSeat: 40 }
]);

await Booking.create([
  { trip: t1, passengerName: 'Hamza', seats: 2 },
  { trip: t1, passengerName: 'Nadia', seats: 1 },
  { trip: t2, passengerName: 'Omar', seats: 1, status: 'CANCELLED' }
]);

console.log('Base fleetpool initialisÃ©e : 4 vÃ©hicules, 3 conducteurs, 5 trajets, 3 rÃ©servations');
await mongoose.disconnect();
