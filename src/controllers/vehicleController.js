import {
  listVehicles,
  getMaintenanceDue,
  findVehicle,
  addVehicle,
  replaceVehicle,
  changeVehicleStatus,
  removeVehicle
} from '../services/vehicleService.js';

export async function getVehicles(req, res) {
  return res.json(await listVehicles(req.query));
}

export async function getMaintenanceDueVehicles(req, res) {
  return res.json(await getMaintenanceDue());
}

export async function getVehicleById(req, res) {
  return res.json(await findVehicle(req.params.id));
}

export async function createVehicle(req, res) {
  return res.status(201).json(await addVehicle(req.body ?? {}));
}

export async function updateVehicle(req, res) {
  return res.json(await replaceVehicle(req.params.id, req.body ?? {}));
}

export async function updateVehicleStatus(req, res) {
  const { status } = req.body ?? {};
  return res.json(await changeVehicleStatus(req.params.id, status));
}

export async function deleteVehicle(req, res) {
  const vehicle = await removeVehicle(req.params.id);
  return res.json({ message: 'VÃ©hicule supprimÃ©', vehicle });
}
