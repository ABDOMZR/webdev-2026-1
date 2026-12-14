import { Router } from 'express';
import {
  getBookings,
  getBookingById,
  createBooking,
  cancelBookingById
} from '../controllers/bookingController.js';

const router = Router();

router.get('/', getBookings);
router.get('/:id', getBookingById);
router.post('/', createBooking);
router.patch('/:id/cancel', cancelBookingById);

export default router;
