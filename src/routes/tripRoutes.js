import { Router } from 'express';
import {
  getTrips,
  getTripById,
  getTripBookings,
  createTrip,
  updateTrip,
  updateTripStatus,
  deleteTrip
} from '../controllers/tripController.js';

const router = Router();

router.get('/', getTrips);
router.get('/:id', getTripById);
router.get('/:id/bookings', getTripBookings);
router.post('/', createTrip);
router.put('/:id', updateTrip);
router.patch('/:id/status', updateTripStatus);
router.delete('/:id', deleteTrip);

export default router;
