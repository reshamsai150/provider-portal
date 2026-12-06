import fs from 'fs/promises';
import path from 'path';
import { z } from 'zod';
import Provider from '../models/Provider.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { UPLOAD_ROOT } from '../middleware/upload.js';
import { CATEGORIES, DOCUMENT_TYPES, REQUIRED_DOCUMENT_TYPES, STATUS } from '../config/constants.js';

export const profileSchema = z
  .object({
    bio: z.string().trim().max(600, 'Keep your bio under 600 characters'),
    experienceYears: z.coerce.number().min(0, 'Cannot be negative').max(60, 'Enter a realistic number'),
    categories: z.array(z.enum(CATEGORIES)).max(5, 'Choose up to 5 categories'),
    skills: z.array(z.string().trim().min(1).max(40)).max(15, 'Add up to 15 skills'),
    location: z.object({
      address: z.string().trim().max(200),
      city: z.string().trim().max(60),
      state: z.string().trim().max(60),
      pincode: z.string().trim().refine((v) => v === '' || /^\d{6}$/.test(v), 'Enter a 6-digit pincode'),
      serviceRadiusKm: z.coerce.number().min(1, 'Minimum 1 km').max(100, 'Maximum 100 km'),
    }),
  })
  .partial();

export const documentBodySchema = z.object({
  type: z.enum(DOCUMENT_TYPES, { errorMap: () => ({ message: 'Choose a document type' }) }),
});

const removeFile = async (folder, filename) => {
  if (!filename) return;
  await fs.unlink(path.join(UPLOAD_ROOT, folder, filename)).catch(() => {});
};

const getOwn = async (userId) => {
  const provider = await Provider.findOne({ user: userId });
  if (!provider) throw new ApiError(404, 'Provider profile not found');
  return provider;
};

const assertEditable = (p) => {
  if (p.status === STATUS.APPROVED) throw new ApiError(403, 'Approved profiles can no longer be edited');
};

const markEdited = (p) => {
  if (p.status === STATUS.SUBMITTED) p.status = STATUS.DRAFT;
};

const missingItems = (p) => {
  const missing = [];
  if (!p.photo?.url) missing.push('profile photo');
  if (!p.categories.length) missing.push('at least one service category');
  if (!p.skills.length) missing.push('at least one skill');
  if (!p.location?.city || !p.location?.pincode) missing.push('service city and pincode');
  for (const t of REQUIRED_DOCUMENT_TYPES) {
    if (!p.documents.some((d) => d.type === t)) missing.push('ID proof document');
  }
  return missing;
};

export const getMyProfile = asyncHandler(async (req, res) => {
  const p = await getOwn(req.user._id);
  res.json({ provider: p, missing: missingItems(p) });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const p = await getOwn(req.user._id);
  assertEditable(p);
  const { location, ...rest } = req.body;
  Object.assign(p, rest);
  if (location) p.location = { ...p.location?.toObject?.(), ...location };
  markEdited(p);
  await p.save();
  res.json({ provider: p, missing: missingItems(p) });
});

export const uploadMyPhoto = asyncHandler(async (req, res) => {
  const p = await getOwn(req.user._id);
  if (!req.file) throw new ApiError(400, 'Choose an image to upload');
  try { assertEditable(p); } catch (e) { await removeFile('photos', req.file.filename); throw e; }
  await removeFile('photos', p.photo?.filename);
  p.photo = { url: `/uploads/photos/${req.file.filename}`, filename: req.file.filename };
  markEdited(p);
  await p.save();
  res.json({ provider: p, missing: missingItems(p) });
});

export const addDocument = asyncHandler(async (req, res) => {
  const p = await getOwn(req.user._id);
  if (!req.file) throw new ApiError(400, 'Choose a file to upload');
  try {
    assertEditable(p);
    if (p.documents.length >= 8) throw new ApiError(400, 'You can upload up to 8 documents');
  } catch (e) { await removeFile('documents', req.file.filename); throw e; }
  p.documents.push({
    type: req.body.type,
    url: `/uploads/documents/${req.file.filename}`,
    filename: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
  });
  markEdited(p);
  await p.save();
  res.status(201).json({ provider: p, missing: missingItems(p) });
});

export const deleteDocument = asyncHandler(async (req, res) => {
  const p = await getOwn(req.user._id);
  assertEditable(p);
  const doc = p.documents.id(req.params.docId);
  if (!doc) throw new ApiError(404, 'Document not found');
  await removeFile('documents', doc.filename);
  doc.deleteOne();
  markEdited(p);
  await p.save();
  res.json({ provider: p, missing: missingItems(p) });
});

export const submitApplication = asyncHandler(async (req, res) => {
  const p = await getOwn(req.user._id);
  if (p.status === STATUS.APPROVED) throw new ApiError(400, 'Your application is already approved');
  if (p.status === STATUS.SUBMITTED) throw new ApiError(400, 'Your application is already under review');
  const missing = missingItems(p);
  if (missing.length) throw new ApiError(400, `Before submitting, add: ${[...new Set(missing)].join(', ')}`);
  p.status = STATUS.SUBMITTED;
  p.submittedAt = new Date();
  await p.save();
  res.json({ provider: p, missing: [] });
});
