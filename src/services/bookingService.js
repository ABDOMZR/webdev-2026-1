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
  if (!booking) throw new HttpError(404, 'RÃ©servation introuvable');
  return booking;
}

export async function addBooking(body) {
  requireFields(body, ['tripId', 'passengerName', 'seats']);
  const seats = positiveInt(body.seats, 'seats');

  const { trip, vehicle, driver, seatsLeft } = await getTripInfo(body.tripId);
  if (!trip.isPublic || trip.status !== 'PLANNED' || !isSafe(vehicle, driver)) {
    throw new HttpError(409, 'Trajet non rÃ©servable');
  }
  if (seats > seatsLeft) {
    throw new HttpError(409, 'Pas assez de places');
  }

  return await Booking.create({ trip: trip.id, passengerName: body.passengerName, seats });
}

export async function cancelBooking(id) {
  const booking = await findBooking(id);
  if (booking.status === 'CANCELLED') {
    throw new HttpError(409, 'RÃ©servation dÃ©jÃ  annulÃ©e');
  }
  booking.status = 'CANCELLED';
  await booking.save();
  return booking;
}
