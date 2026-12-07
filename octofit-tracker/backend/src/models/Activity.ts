import { Schema, model } from 'mongoose';

const metricsSchema = new Schema({
  distanceKm: { type: Number, min: 0 },
  calories: { type: Number, min: 0 },
  repetitions: { type: Number, min: 0 },
}, { _id: false });

const activitySchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  team: { type: Schema.Types.ObjectId, ref: 'Team', required: true },
  type: { type: String, required: true, trim: true, lowercase: true, enum: ['run', 'running', 'walk', 'walking', 'cycle', 'cycling', 'strength', 'gym', 'yoga', 'stretch'] },
  minutes: { type: Number, required: true, min: 1 },
  points: { type: Number, required: true, min: 0 },
  occurredAt: { type: Date, required: true },
  metrics: { type: metricsSchema, default: undefined },
});

export const Activity = model('Activity', activitySchema);
