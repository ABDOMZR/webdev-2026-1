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
    throw new HttpError(409, 'VÃ©hicule en maintenance ou entretien dÃ»');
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
  if (!vehicle) throw new HttpError(400, 'VÃ©hicule introuvable');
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
