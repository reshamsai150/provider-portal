import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadPhoto, uploadDocument } from '../middleware/upload.js';
import { ROLES, CATEGORIES, DOCUMENT_TYPES } from '../config/constants.js';
import * as auth from '../controllers/auth.controller.js';
import * as provider from '../controllers/provider.controller.js';
import * as admin from '../controllers/admin.controller.js';

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: true, legacyHeaders: false });

router.get('/health', (_req, res) => res.json({ ok: true }));
router.get('/meta', (_req, res) => res.json({ categories: CATEGORIES, documentTypes: DOCUMENT_TYPES }));

// Auth
router.post('/auth/register', authLimiter, validate(auth.registerSchema), auth.register);
router.post('/auth/login', authLimiter, validate(auth.loginSchema), auth.login);
router.get('/auth/me', protect, auth.me);

// Provider
const prov = Router();
prov.use(protect, authorize(ROLES.PROVIDER));
prov.get('/profile', provider.getMyProfile);
prov.put('/profile', validate(provider.profileSchema), provider.updateMyProfile);
prov.post('/photo', uploadPhoto, provider.uploadMyPhoto);
prov.post('/documents', uploadDocument, validate(provider.documentBodySchema), provider.addDocument);
prov.delete('/documents/:docId', provider.deleteDocument);
prov.post('/submit', provider.submitApplication);
router.use('/provider', prov);

// Admin
const adm = Router();
adm.use(protect, authorize(ROLES.ADMIN));
adm.get('/stats', admin.getStats);
adm.get('/providers', validate(admin.listQuerySchema, 'query'), admin.listProviders);
adm.get('/providers/:id', admin.getProvider);
adm.patch('/providers/:id/review', validate(admin.reviewSchema), admin.reviewProvider);
router.use('/admin', adm);

export default router;
