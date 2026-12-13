import {
  listDrivers,
  findDriver,
  addDriver,
  replaceDriver,
  removeDriver
} from '../services/driverService.js';

export async function getDrivers(req, res) {
  return res.json(await listDrivers(req.query));
}

export async function getDriverById(req, res) {
  return res.json(await findDriver(req.params.id));
}

export async function createDriver(req, res) {
  return res.status(201).json(await addDriver(req.body ?? {}));
}

export async function updateDriver(req, res) {
  return res.json(await replaceDriver(req.params.id, req.body ?? {}));
}

export async function deleteDriver(req, res) {
  const driver = await removeDriver(req.params.id);
  return res.json({ message: 'Conducteur supprimÃ©', driver });
}
