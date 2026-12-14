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
  if (!vehicle) throw new HttpError(404, 'VÃ©hicule introuvable');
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
  if (!vehicle) throw new HttpError(404, 'VÃ©hicule introuvable');
  return vehicle;
}

export async function changeVehicleStatus(id, status) {
  if (!status) throw new HttpError(400, 'status obligatoire');
  const vehicle = await Vehicle.findByIdAndUpdate(id, { status }, {
    new: true,
    runValidators: true
  });
  if (!vehicle) throw new HttpError(404, 'VÃ©hicule introuvable');
  return vehicle;
}

export async function removeVehicle(id) {
  const vehicle = await findVehicle(id);
  if (await Trip.exists({ vehicle: vehicle.id })) {
    throw new HttpError(409, 'VÃ©hicule utilisÃ© par des trajets');
  }
  await vehicle.deleteOne();
  return vehicle;
}
