import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

const driverSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  licenseValid: { type: Boolean, default: true }
}, schemaOptions);

export const Driver = mongoose.model('Driver', driverSchema);
