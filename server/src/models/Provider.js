import mongoose from 'mongoose';
import { STATUS, CATEGORIES, DOCUMENT_TYPES } from '../config/constants.js';

const documentSchema = new mongoose.Schema({
  type: { type: String, enum: DOCUMENT_TYPES, required: true },
  url: { type: String, required: true },
  filename: { type: String, required: true },
  originalName: String,
  mimeType: String,
  uploadedAt: { type: Date, default: Date.now },
});

const providerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    status: { type: String, enum: Object.values(STATUS), default: STATUS.DRAFT, index: true },
    bio: { type: String, trim: true, maxlength: 600 },
    experienceYears: { type: Number, min: 0, max: 60, default: 0 },
    categories: [{ type: String, enum: CATEGORIES }],
    skills: [{ type: String, trim: true }],
    location: {
      address: { type: String, trim: true },
      city: { type: String, trim: true },
      state: { type: String, trim: true },
      pincode: { type: String, trim: true },
      serviceRadiusKm: { type: Number, min: 1, max: 100, default: 10 },
    },
    photo: { url: String, filename: String },
    documents: [documentSchema],
    remarks: { type: String, trim: true },
    submittedAt: Date,
    reviewedAt: Date,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

providerSchema.index({ 'location.city': 1 });
providerSchema.index({ categories: 1 });

export default mongoose.model('Provider', providerSchema);
