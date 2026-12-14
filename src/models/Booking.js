import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

const bookingSchema = new mongoose.Schema({
  trip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true },
  passengerName: { type: String, required: true, trim: true },
  seats: {
    type: Number,
    required: true,
    min: 1,
    validate: { validator: Number.isInteger, message: 'seats doit Ãªtre un entier' }
  },
  status: { type: String, enum: ['CONFIRMED', 'CANCELLED'], default: 'CONFIRMED' }
}, schemaOptions);

export const Booking = mongoose.model('Booking', bookingSchema);
