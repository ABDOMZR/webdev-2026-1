import { Vehicle } from '../models/Vehicle.js';

export const countByStatus = (list) =>
  list.reduce(
    (acc, v) => ({ ...acc, [v.status]: acc[v.status] + 1 }),
    { AVAILABLE: 0, IN_USE: 0, MAINTENANCE: 0 }
  );

export async function fleetStats() {
  return countByStatus(await Vehicle.find());
}
