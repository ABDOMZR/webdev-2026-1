import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

export const VEHICLE_STATUSES = ['AVAILABLE', 'IN_USE', 'MAINTENANCE'];

const vehicleSchema = new mongoose.Schema({
  plate: { type: String, required: true, unique: true, trim: true },
  model: { type: String, required: true, trim: true },
  seats: {
    type: Number,
    required: true,
    min: 1,
    validate: { validator: Number.isInteger, message: 'seats doit Ãªtre un entier' }
  },
  mileage: { type: Number, default: 0, min: 0 },
  lastServiceKm: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: VEHICLE_STATUSES, default: 'AVAILABLE' }
}, schemaOptions);

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);
