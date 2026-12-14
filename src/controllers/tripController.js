import {
  searchTrips,
  findTrip,
  listTripBookings,
  addTrip,
  replaceTrip,
  changeTripStatus,
  removeTrip
} from '../services/tripService.js';

export async function getTrips(req, res) {
  return res.json(await searchTrips(req.query));
}

export async function getTripById(req, res) {
  return res.json(await findTrip(req.params.id));
}

export async function getTripBookings(req, res) {
  return res.json(await listTripBookings(req.params.id));
}

export async function createTrip(req, res) {
  return res.status(201).json(await addTrip(req.body ?? {}));
}

export async function updateTrip(req, res) {
  return res.json(await replaceTrip(req.params.id, req.body ?? {}));
}

export async function updateTripStatus(req, res) {
  const { status } = req.body ?? {};
  return res.json(await changeTripStatus(req.params.id, status));
}

export async function deleteTrip(req, res) {
  const trip = await removeTrip(req.params.id);
  return res.json({ message: 'Trajet supprimÃ©', trip });
}
