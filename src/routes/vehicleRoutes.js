import { Router } from 'express';
import {
  getVehicles,
  getMaintenanceDueVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  updateVehicleStatus,
  deleteVehicle
} from '../controllers/vehicleController.js';

const router = Router();

router.get('/', getVehicles);
router.get('/maintenance-due', getMaintenanceDueVehicles);
router.get('/:id', getVehicleById);
router.post('/', createVehicle);
router.put('/:id', updateVehicle);
router.patch('/:id/status', updateVehicleStatus);
router.delete('/:id', deleteVehicle);

export default router;
