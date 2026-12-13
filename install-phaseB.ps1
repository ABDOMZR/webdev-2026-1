function W($path, $content) {
  $full = Join-Path (Get-Location).Path $path
  New-Item -ItemType Directory -Force -Path (Split-Path $full) | Out-Null
  [System.IO.File]::WriteAllText($full, $content + "`n", (New-Object System.Text.UTF8Encoding $false))
}

W 'src\utils\validation.js' @'
import { HttpError } from './errors.js';

const fail = (message) => {
  throw new HttpError(400, message);
};

export function requireFields(body, fields) {
  const missing = fields.filter(
    (f) => body[f] === undefined || body[f] === null || body[f] === ''
  );
  if (missing.length > 0) fail(`Champs obligatoires : ${missing.join(', ')}`);
}

export function positiveInt(value, field) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) fail(`${field} doit être un entier positif`);
  return n;
}

export function parseDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) fail('date doit être au format AAAA-MM-JJ');
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) fail('date invalide');
  return date;
}
'@

W 'src\middlewares\errorHandler.js' @'
export function notFound(req, res) {
  return res.status(404).json({ message: 'Route introuvable' });
}

export function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'JSON invalide' });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Valeur invalide pour ${err.path}` });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Données invalides',
      details: Object.values(err.errors).map((e) => e.message)
    });
  }
  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern ?? {}).join(', ');
    return res.status(409).json({ message: `Valeur déjà utilisée : ${fields}` });
  }
  if (err.status) {
    return res.status(err.status).json({ message: err.message });
  }
  console.error(err);
  return res.status(500).json({ message: 'Erreur serveur' });
}
'@

W 'src\config\database.js' @'
import mongoose from 'mongoose';

const MONGO_URI = process.env.MONGO_URI ?? 'mongodb://127.0.0.1:27017/fleetpool';

export async function connectDB() {
  await mongoose.connect(MONGO_URI);
  console.log('MongoDB connecté');
}
'@

W 'src\models\options.js' @'
export const schemaOptions = {
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (doc, ret) => {
      delete ret._id;
      return ret;
    }
  }
};
'@

W 'src\models\Vehicle.js' @'
import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

export const VEHICLE_STATUSES = ['AVAILABLE', 'IN_USE', 'MAINTENANCE'];

const vehicleSchema = new mongoose.Schema({
  plate: { type: String, required: true, unique: true, trim: true },
  model: { type: String, required: true, trim: true },
  seats: {
    type: Number,
    required: true,
    min: 1,
    validate: { validator: Number.isInteger, message: 'seats doit être un entier' }
  },
  mileage: { type: Number, default: 0, min: 0 },
  lastServiceKm: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: VEHICLE_STATUSES, default: 'AVAILABLE' }
}, schemaOptions);

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);
'@

W 'src\models\Driver.js' @'
import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

const driverSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  licenseValid: { type: Boolean, default: true }
}, schemaOptions);

export const Driver = mongoose.model('Driver', driverSchema);
'@

W 'src\models\Trip.js' @'
import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

export const TRIP_STATUSES = ['PLANNED', 'ONGOING', 'COMPLETED', 'CANCELLED'];

const tripSchema = new mongoose.Schema({
  vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
  driver: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', required: true },
  from: { type: String, required: true, trim: true },
  to: { type: String, required: true, trim: true },
  departure: { type: Date, required: true },
  pricePerSeat: { type: Number, default: 0, min: 0 },
  isPublic: { type: Boolean, default: true },
  status: { type: String, enum: TRIP_STATUSES, default: 'PLANNED' }
}, schemaOptions);

export const Trip = mongoose.model('Trip', tripSchema);
'@

W 'src\models\Booking.js' @'
import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

const bookingSchema = new mongoose.Schema({
  trip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true },
  passengerName: { type: String, required: true, trim: true },
  seats: {
    type: Number,
    required: true,
    min: 1,
    validate: { validator: Number.isInteger, message: 'seats doit être un entier' }
  },
  status: { type: String, enum: ['CONFIRMED', 'CANCELLED'], default: 'CONFIRMED' }
}, schemaOptions);

export const Booking = mongoose.model('Booking', bookingSchema);
'@

W 'src\services\vehicleService.js' @'
import { Vehicle } from '../models/Vehicle.js';
import { Trip } from '../models/Trip.js';
import { HttpError } from '../utils/errors.js';
import { requireFields } from '../utils/validation.js';

const SERVICE_INTERVAL_KM = 10000;
const FIELDS = ['plate', 'model', 'seats', 'mileage', 'lastServiceKm', 'status'];

export const isMaintenanceDue = ({ mileage, lastServiceKm }) =>
  mileage - lastServiceKm >= SERVICE_INTERVAL_KM;

const pickFields = (body) =>
  Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

export async function listVehicles({ status, minSeats } = {}) {
  const filter = {};
  if (status) filter.status = String(status).toUpperCase();
  if (minSeats) filter.seats = { $gte: Number(minSeats) };
  return await Vehicle.find(filter);
}

export async function getMaintenanceDue() {
  const all = await Vehicle.find();
  return all.filter(isMaintenanceDue);
}

export async function findVehicle(id) {
  const vehicle = await Vehicle.findById(id);
  if (!vehicle) throw new HttpError(404, 'Véhicule introuvable');
  return vehicle;
}

export async function addVehicle(body) {
  return await Vehicle.create(pickFields(body));
}

export async function replaceVehicle(id, body) {
  requireFields(body, FIELDS);
  const vehicle = await Vehicle.findByIdAndUpdate(id, pickFields(body), {
    new: true,
    runValidators: true
  });
  if (!vehicle) throw new HttpError(404, 'Véhicule introuvable');
  return vehicle;
}

export async function changeVehicleStatus(id, status) {
  if (!status) throw new HttpError(400, 'status obligatoire');
  const vehicle = await Vehicle.findByIdAndUpdate(id, { status }, {
    new: true,
    runValidators: true
  });
  if (!vehicle) throw new HttpError(404, 'Véhicule introuvable');
  return vehicle;
}

export async function removeVehicle(id) {
  const vehicle = await findVehicle(id);
  if (await Trip.exists({ vehicle: vehicle.id })) {
    throw new HttpError(409, 'Véhicule utilisé par des trajets');
  }
  await vehicle.deleteOne();
  return vehicle;
}
'@

W 'src\services\driverService.js' @'
import { Driver } from '../models/Driver.js';
import { Trip } from '../models/Trip.js';
import { HttpError } from '../utils/errors.js';
import { requireFields } from '../utils/validation.js';

const FIELDS = ['name', 'phone', 'licenseValid'];

const pickFields = (body) =>
  Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

export async function listDrivers({ licenseValid } = {}) {
  const filter = {};
  if (licenseValid !== undefined) {
    if (!['true', 'false'].includes(licenseValid)) {
      throw new HttpError(400, 'licenseValid doit valoir true ou false');
    }
    filter.licenseValid = licenseValid === 'true';
  }
  return await Driver.find(filter);
}

export async function findDriver(id) {
  const driver = await Driver.findById(id);
  if (!driver) throw new HttpError(404, 'Conducteur introuvable');
  return driver;
}

export async function addDriver(body) {
  return await Driver.create(pickFields(body));
}

export async function replaceDriver(id, body) {
  requireFields(body, FIELDS);
  const driver = await Driver.findByIdAndUpdate(id, pickFields(body), {
    new: true,
    runValidators: true
  });
  if (!driver) throw new HttpError(404, 'Conducteur introuvable');
  return driver;
}

export async function removeDriver(id) {
  const driver = await findDriver(id);
  if (await Trip.exists({ driver: driver.id })) {
    throw new HttpError(409, 'Conducteur utilisé par des trajets');
  }
  await driver.deleteOne();
  return driver;
}
'@

W 'src\services\tripService.js' @'
import { Trip } from '../models/Trip.js';
import { Vehicle } from '../models/Vehicle.js';
import { Driver } from '../models/Driver.js';
import { Booking } from '../models/Booking.js';
import { HttpError } from '../utils/errors.js';
import { requireFields, positiveInt, parseDay } from '../utils/validation.js';
import { isMaintenanceDue } from './vehicleService.js';

export const isSafe = (vehicle, driver) =>
  vehicle.status !== 'MAINTENANCE' && driver.licenseValid;

async function bookedSeatsByTrip(tripIds) {
  const confirmed = await Booking.find({ trip: { $in: tripIds }, status: 'CONFIRMED' });
  const totals = new Map();
  for (const booking of confirmed) {
    const key = String(booking.trip);
    totals.set(key, (totals.get(key) ?? 0) + booking.seats);
  }
  return totals;
}

function toDetails(trip, booked = 0) {
  return { ...trip.toJSON(), seatsLeft: trip.vehicle.seats - 1 - booked };
}

async function loadTrip(id) {
  const trip = await Trip.findById(id).populate('vehicle driver');
  if (!trip) throw new HttpError(404, 'Trajet introuvable');
  const totals = await bookedSeatsByTrip([trip.id]);
  return { trip, booked: totals.get(trip.id) ?? 0 };
}

function assertAssignable(vehicle, driver) {
  if (vehicle.status === 'MAINTENANCE' || isMaintenanceDue(vehicle)) {
    throw new HttpError(409, 'Véhicule en maintenance ou entretien dû');
  }
  if (!driver.licenseValid) {
    throw new HttpError(409, 'Permis du conducteur invalide');
  }
}

async function loadReferences({ vehicleId, driverId }) {
  const [vehicle, driver] = await Promise.all([
    Vehicle.findById(vehicleId),
    Driver.findById(driverId)
  ]);
  if (!vehicle) throw new HttpError(400, 'Véhicule introuvable');
  if (!driver) throw new HttpError(400, 'Conducteur introuvable');
  return { vehicle, driver };
}

export async function searchTrips({ from, to, date, seats } = {}) {
  const minSeats = seats ? positiveInt(seats, 'seats') : null;
  const now = new Date();
  const filter = { isPublic: true, status: 'PLANNED', departure: { $gt: now } };

  if (date) {
    const start = parseDay(date);
    filter.departure = { $gt: now, $gte: start, $lt: new Date(start.getTime() + 86400000) };
  }
  if (from) filter.from = String(from);
  if (to) filter.to = String(to);

  const found = await Trip.find(filter)
    .collation({ locale: 'fr', strength: 2 })
    .populate('vehicle driver')
    .sort({ departure: 1 });

  const totals = await bookedSeatsByTrip(found.map((t) => t.id));

  return found
    .filter((t) => t.vehicle && t.driver && isSafe(t.vehicle, t.driver))
    .map((t) => toDetails(t, totals.get(t.id) ?? 0))
    .filter((t) => !minSeats || t.seatsLeft >= minSeats);
}

export async function findTrip(id) {
  const { trip, booked } = await loadTrip(id);
  return toDetails(trip, booked);
}

export async function getTripInfo(id) {
  const { trip, booked } = await loadTrip(id);
  return {
    trip,
    vehicle: trip.vehicle,
    driver: trip.driver,
    seatsLeft: trip.vehicle.seats - 1 - booked
  };
}

export async function listTripBookings(id) {
  if (!(await Trip.exists({ _id: id }))) throw new HttpError(404, 'Trajet introuvable');
  return await Booking.find({ trip: id }).sort({ createdAt: 1 });
}

export async function addTrip(body) {
  requireFields(body, ['vehicleId', 'driverId', 'from', 'to', 'departure']);
  const { vehicle, driver } = await loadReferences(body);
  assertAssignable(vehicle, driver);

  const { from, to, departure, pricePerSeat, isPublic, status } = body;
  const trip = await Trip.create({
    vehicle: vehicle.id, driver: driver.id, from, to, departure, pricePerSeat, isPublic, status
  });
  return await findTrip(trip.id);
}

export async function replaceTrip(id, body) {
  requireFields(body, ['vehicleId', 'driverId', 'from', 'to', 'departure', 'status']);
  if (!(await Trip.exists({ _id: id }))) throw new HttpError(404, 'Trajet introuvable');
  const { vehicle, driver } = await loadReferences(body);
  assertAssignable(vehicle, driver);

  const { from, to, departure, pricePerSeat, isPublic, status } = body;
  await Trip.findByIdAndUpdate(
    id,
    { vehicle: vehicle.id, driver: driver.id, from, to, departure, pricePerSeat, isPublic, status },
    { runValidators: true }
  );
  return await findTrip(id);
}

export async function changeTripStatus(id, status) {
  if (!status) throw new HttpError(400, 'status obligatoire');
  const trip = await Trip.findByIdAndUpdate(id, { status }, { new: true, runValidators: true });
  if (!trip) throw new HttpError(404, 'Trajet introuvable');
  return await findTrip(id);
}

export async function removeTrip(id) {
  const trip = await Trip.findById(id);
  if (!trip) throw new HttpError(404, 'Trajet introuvable');
  await Booking.deleteMany({ trip: trip.id });
  await trip.deleteOne();
  return trip;
}
'@

W 'src\services\bookingService.js' @'
import { Booking } from '../models/Booking.js';
import { HttpError } from '../utils/errors.js';
import { requireFields, positiveInt } from '../utils/validation.js';
import { getTripInfo, isSafe } from './tripService.js';

export async function listBookings({ tripId } = {}) {
  const filter = {};
  if (tripId) filter.trip = tripId;
  return await Booking.find(filter).sort({ createdAt: 1 });
}

export async function findBooking(id) {
  const booking = await Booking.findById(id);
  if (!booking) throw new HttpError(404, 'Réservation introuvable');
  return booking;
}

export async function addBooking(body) {
  requireFields(body, ['tripId', 'passengerName', 'seats']);
  const seats = positiveInt(body.seats, 'seats');

  const { trip, vehicle, driver, seatsLeft } = await getTripInfo(body.tripId);
  if (!trip.isPublic || trip.status !== 'PLANNED' || !isSafe(vehicle, driver)) {
    throw new HttpError(409, 'Trajet non réservable');
  }
  if (seats > seatsLeft) {
    throw new HttpError(409, 'Pas assez de places');
  }

  return await Booking.create({ trip: trip.id, passengerName: body.passengerName, seats });
}

export async function cancelBooking(id) {
  const booking = await findBooking(id);
  if (booking.status === 'CANCELLED') {
    throw new HttpError(409, 'Réservation déjà annulée');
  }
  booking.status = 'CANCELLED';
  await booking.save();
  return booking;
}
'@

W 'src\services\statsService.js' @'
import { Vehicle } from '../models/Vehicle.js';

export const countByStatus = (list) =>
  list.reduce(
    (acc, v) => ({ ...acc, [v.status]: acc[v.status] + 1 }),
    { AVAILABLE: 0, IN_USE: 0, MAINTENANCE: 0 }
  );

export async function fleetStats() {
  return countByStatus(await Vehicle.find());
}
'@

W 'src\server.js' @'
import app from './app.js';
import { connectDB } from './config/database.js';

const PORT = process.env.PORT ?? 3000;

async function start() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`FleetPool API : http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Connexion MongoDB impossible :', error.message);
    process.exit(1);
  }
}

start();
'@

W 'src\seed.js' @'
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

console.log('Base fleetpool initialisée : 4 véhicules, 3 conducteurs, 5 trajets, 3 réservations');
await mongoose.disconnect();
'@

if (Test-Path src\data) { Remove-Item -Recurse -Force src\data }
Write-Host 'Phase B installée. Lance : npm run seed puis npm run dev'