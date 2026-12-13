import {
  listBookings,
  findBooking,
  addBooking,
  cancelBooking
} from '../services/bookingService.js';

export async function getBookings(req, res) {
  return res.json(await listBookings(req.query));
}

export async function getBookingById(req, res) {
  return res.json(await findBooking(req.params.id));
}

export async function createBooking(req, res) {
  return res.status(201).json(await addBooking(req.body ?? {}));
}

export async function cancelBookingById(req, res) {
  return res.json(await cancelBooking(req.params.id));
}
