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
    throw new HttpError(409, 'Conducteur utilisÃ© par des trajets');
  }
  await driver.deleteOne();
  return driver;
}
