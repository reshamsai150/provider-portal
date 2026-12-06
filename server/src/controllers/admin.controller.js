import { z } from 'zod';
import Provider from '../models/Provider.js';
import User from '../models/User.js';
import { ApiError, asyncHandler, escapeRegex } from '../utils/ApiError.js';
import { CATEGORIES, ROLES, STATUS } from '../config/constants.js';

export const listQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.enum(Object.values(STATUS)).optional(),
  category: z.enum(CATEGORIES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const reviewSchema = z
  .object({
    status: z.enum([STATUS.APPROVED, STATUS.REJECTED]),
    remarks: z.string().trim().max(500, 'Keep remarks under 500 characters').optional().default(''),
    expectedUpdatedAt: z.string().optional(),
  })
  .refine((v) => v.status !== STATUS.REJECTED || v.remarks.length >= 5, {
    path: ['remarks'],
    message: 'Add remarks (at least 5 characters) so the provider knows what to fix',
  });

export const listProviders = asyncHandler(async (req, res) => {
  const { search, status, category, page, limit } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (category) filter.categories = category;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    const users = await User.find({ role: ROLES.PROVIDER, $or: [{ name: rx }, { email: rx }, { phone: rx }] }).select('_id');
    filter.$or = [{ user: { $in: users.map((u) => u._id) } }, { 'location.city': rx }];
  }
  const [items, total] = await Promise.all([
    Provider.find(filter)
      .populate('user', 'name email phone')
      .sort({ submittedAt: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Provider.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

export const getProvider = asyncHandler(async (req, res) => {
  const provider = await Provider.findById(req.params.id)
    .populate('user', 'name email phone createdAt')
    .populate('reviewedBy', 'name');
  if (!provider) throw new ApiError(404, 'Provider not found');
  res.json({ provider });
});

export const reviewProvider = asyncHandler(async (req, res) => {
  const provider = await Provider.findById(req.params.id);
  if (!provider) throw new ApiError(404, 'Provider not found');
  if (req.body.expectedUpdatedAt && new Date(provider.updatedAt).getTime() !== new Date(req.body.expectedUpdatedAt).getTime()) {
    throw new ApiError(409, 'This application changed while you had it open. Reload before deciding.');
  }
  if (provider.status !== STATUS.SUBMITTED) {
    throw new ApiError(400, 'Only submitted applications can be reviewed');
  }
  provider.status = req.body.status;
  provider.remarks = req.body.remarks;
  provider.reviewedAt = new Date();
  provider.reviewedBy = req.user._id;
  await provider.save();
  await provider.populate([
    { path: 'user', select: 'name email phone createdAt' },
    { path: 'reviewedBy', select: 'name' },
  ]);
  res.json({ provider });
});

export const getStats = asyncHandler(async (_req, res) => {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [byStatus, topCategories, newThisWeek] = await Promise.all([
    Provider.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Provider.aggregate([
      { $match: { status: STATUS.APPROVED } },
      { $unwind: '$categories' },
      { $group: { _id: '$categories', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
    Provider.countDocuments({ createdAt: { $gte: weekAgo } }),
  ]);
  const counts = { draft: 0, submitted: 0, approved: 0, rejected: 0 };
  byStatus.forEach((s) => (counts[s._id] = s.count));
  res.json({
    total: Object.values(counts).reduce((a, b) => a + b, 0),
    ...counts,
    newThisWeek,
    topCategories: topCategories.map((c) => ({ category: c._id, count: c.count })),
  });
});
