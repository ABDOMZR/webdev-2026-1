import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

export const TRIP_STATUSES = ['PLANNED', 'ONGOING', 'COMPLETED', 'CANCELLED'];

const tripSchema = new mongoose.Schema({
  vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
  driver: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', required: true },
  from: { type: String, required: true, trim: true },
  to: { type: String, required: true, trim: true },
  departure: { type: Date, required: true },
  pricePerSeat: { type: Number, default: 0, min: 0 },
  isPublic: { type: Boolean, default: true },
  status: { type: String, enum: TRIP_STATUSES, default: 'PLANNED' }
}, schemaOptions);

export const Trip = mongoose.model('Trip', tripSchema);
