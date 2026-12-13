import { Router } from 'express';
import { getFleetStats } from '../controllers/statsController.js';

const router = Router();

router.get('/fleet', getFleetStats);

export default router;
