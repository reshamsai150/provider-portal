import express from 'express';
import path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { ROLES } from './config/constants.js';
import routes from './routes/index.js';
import Provider from './models/Provider.js';
import { protect } from './middleware/auth.js';
import { UPLOAD_ROOT } from './middleware/upload.js';
import { ApiError, asyncHandler } from './utils/ApiError.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.clientUrl.split(','), credentials: true }));
app.use(express.json({ limit: '1mb' }));
if (env.nodeEnv !== 'test') app.use(morgan('dev'));

// Profile photos are public avatars; verification documents require owner or admin auth.
app.use('/uploads/photos', express.static(path.join(UPLOAD_ROOT, 'photos')));
app.get(
  '/uploads/documents/:filename',
  protect,
  asyncHandler(async (req, res, next) => {
    const filename = path.basename(req.params.filename);
    if (req.user.role !== ROLES.ADMIN) {
      const owns = await Provider.exists({ user: req.user._id, 'documents.filename': filename });
      if (!owns) throw new ApiError(403, 'You do not have permission to view this document');
    }
    res.sendFile(path.join(UPLOAD_ROOT, 'documents', filename), (err) => {
      if (err) next(new ApiError(404, 'Document file not found'));
    });
  })
);

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

export default app;
