import { fleetStats } from '../services/statsService.js';

export async function getFleetStats(req, res) {
  return res.json(await fleetStats());
}
